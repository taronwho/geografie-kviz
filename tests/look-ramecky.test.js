// Testy okna Rámeček profilu a rámečků za cíle ve hře (look-ramecky.js, look-ramecky-okno-ui.js, look.js DUEL_FRAMES a GOAL_FRAMES,
// docs/sovicka/100-ramecky-profilu.md). Spuštění: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const Look = require('../look.js');
const Core = require('../quiz-core.js');
const Nest = require('../nest.js');
const Ramecky = require('../look-ramecky.js');
const Okno = require('../look-ramecky-okno-ui.js');
const Rewards = require('../rewards.js');

const find = (id) => Look.find('frames', id);
const esc = (text) => String(text).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const ctxOf = (over = {}) => ({ level: 1, badges: {}, gifts: null, diplomas: {}, ...over });

test('skupiny okna: každý rámeček právě v jedné, na stránku se vejde dvanáct, jen Sezóny mají dvě strany', () => {
    const ids = Ramecky.GROUPS.flatMap(group => group.ids || []);
    assert.equal(new Set(ids).size, ids.length, 'žádný dvakrát');
    assert.deepEqual([...ids].sort(), Look.FRAMES.map(item => item.id).filter(id => id !== 'zadny').sort(), 'žádný nechybí');
    assert.deepEqual(Ramecky.GROUPS.map(group => group.title), ['Moje', 'Úrovně', 'Ligy', 'Sezóny', 'Výkony', 'Hry']);
    for (const group of Ramecky.GROUPS.slice(1)) assert.equal(Ramecky.pagesOf(Ramecky.itemsOf(group.id, ctxOf())), group.id === 'sezony' ? 2 : 1, group.id);
    // Úrovně jdou podle úrovně, na konci prestiž
    const levels = Ramecky.itemsOf('urovne', ctxOf()).map(item => item.level || 999);
    assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
    for (const id of ['bronz', 'duel-mistr', 'sezona-03-b', 'sberatel', 'poklad']) assert.ok(Ramecky.GROUPS.find(group => group.id === Ramecky.groupOf(id)).ids.includes(id));
});

test('Moje: bez rámečku a jen získané, v pořadí skupin; počty u záložek', () => {
    const ctx = ctxOf({ level: 16, badges: { vitez: '2026-11-01' }, gifts: { frames: ['hnizdo', 'sezona-11'] } });
    assert.deepEqual(Ramecky.itemsOf('moje', ctx).map(item => item.id), ['zadny', 'bronz', 'stribro', 'sezona-11', 'vavrin', 'hnizdo']);
    assert.deepEqual(Ramecky.countOf('moje', ctx), { have: 5, all: 5 });
    assert.deepEqual(Ramecky.countOf('urovne', ctx), { have: 2, all: 10 });
    assert.deepEqual(Ramecky.countOf('hry', ctx), { have: 1, all: 12 });
    const seasons = Ramecky.itemsOf('sezony', ctx);
    assert.equal(Ramecky.pageOf(seasons, 'sezona-11'), 1);
    assert.equal(Ramecky.pageOf(seasons, 'neni'), 0);
});

test('počítadla cílů z uložených dat: Hnízdo, výhry proti botům i lidem, Čisté dny a různí bossové', () => {
    assert.deepEqual(Ramecky.countsOf(), { dospely: 0, druhy: 0, legendy: 0, duely: 0, super: 0, ciste: 0, bossove: 0 });
    const counts = Ramecky.countsOf({
        nest: Nest.parse(null), Nest, duelWins: { sova: 4, super: 2, liska: 'x', robot: -3 }, peopleWins: 5, cleanDays: 8,
        badges: { 'boss-drak': '2026-11-01', 'boss-hydra': '2026-11-08', bosobijec: '2026-11-01', vitez: 'x' }, bossIds: ['drak', 'kraken']
    });
    assert.deepEqual(counts, { dospely: 0, druhy: 0, legendy: 0, duely: 11, super: 2, ciste: 8, bossove: 3 });
    assert.deepEqual(Ramecky.goalProgress(find('karetni-vejir'), counts), { have: 10, need: 10 });
    assert.deepEqual(Ramecky.goalProgress(find('karetni-koruna'), counts), { have: 11, need: 100 });
    assert.equal(Ramecky.goalProgress(find('bronz'), counts), null);
    // Hnízdo: falešný modul s albem a dospělými (skutečný stav staví tests/nest*.js)
    const nest = { c: { a: { adult: true }, b: { adult: false } } };
    const Fake = { album: () => ({ list: [{ sp: 'sova', seen: true }, { sp: 'krtnik', seen: true }, { sp: 'vydra', seen: false }] }), isAdult: (c) => c.adult, isLegendSp: (sp) => sp === 'krtnik' };
    const nestCounts = Ramecky.countsOf({ nest, Nest: Fake });
    assert.deepEqual([nestCounts.dospely, nestCounts.druhy, nestCounts.legendy], [1, 2, 1]);
    for (const key of ['album', 'isAdult', 'isLegendSp']) assert.equal(typeof Nest[key], 'function', `Nest.${key}`);
    // Každý cíl má počítadlo
    for (const item of Look.GOAL_FRAMES.filter(entry => entry.goal)) assert.ok(item.goal in counts, item.id);
    const album = Nest.album(Nest.parse(null));
    assert.ok(album.list.length >= 20 && 'seen' in album.list[0] && 'sp' in album.list[0], 'album Hnízda má druhy na Plný les');
});

test('cíle: splněný dá rámeček mezi dary jednou a navždy, úroveň ani odznak ho neodemknou', () => {
    const counts = { dospely: 1, druhy: 19, legendy: 0, duely: 100, super: 0, ciste: 7, bossove: 9 };
    const due = Ramecky.dueGoals(null, counts).map(item => item.id);
    assert.deepEqual(due, ['hnizdo', 'karetni-vejir', 'karetni-koruna', 'bublinky']);
    assert.deepEqual(Ramecky.dueGoals({ frames: ['hnizdo', 'bublinky', 'ruze'] }, counts).map(item => item.id), ['karetni-vejir', 'karetni-koruna']);
    const state = { gifts: { frames: ['ruze'], colors: ['x'] }, jine: 1 };
    const next = Ramecky.withFrames(state, [find('hnizdo'), find('hnizdo')]);
    assert.deepEqual(next, { gifts: { frames: ['ruze', 'hnizdo'], colors: ['x'] }, jine: 1 });
    assert.deepEqual(state.gifts.frames, ['ruze'], 'původní stav se nemění');
    const badges = Object.fromEntries(Core.BADGES.map(badge => [badge.id, '2026-11-01']));
    for (const item of Look.GOAL_FRAMES) {
        assert.equal(Look.isUnlocked(item, ctxOf({ level: 100, badges })), false, item.id);
        assert.equal(Look.isUnlocked(item, ctxOf({ gifts: { frames: [item.id] } })), true, item.id);
    }
    assert.ok(!Ramecky.dueGoals(null, { ...counts, druhy: 99, legendy: 9, super: 9, ciste: 99, bossove: 99 }).some(item => item.id === 'poklad'), 'Poklad je jen z truhly');
});

test('rámečky ligy Karetního duelu: odemkne je vrchol skončené sezóny, i vyšší liga; bez údaje ze serveru ne', () => {
    const open = (best) => Look.DUEL_FRAMES.filter(item => Look.isUnlocked(item, ctxOf({ duelLeagueBest: best }))).map(item => item.id);
    assert.deepEqual(open(null), []);
    assert.deepEqual(open('platina'), ['duel-stribro', 'duel-zlato', 'duel-platina']);
    assert.equal(open('mistr').length, 5);
    assert.deepEqual(open('nesmysl'), []);
    // Rámečky ligy výzev na lize duelu nezávisí
    assert.equal(Look.isUnlocked(find('liga-zlato'), ctxOf({ duelLeagueBest: 'mistr', leagueBest: null })), false);
});

test('truhla a Sezóna: Poklad je mezi vzácnými dárky, rámečky za cíle a ligu duelu truhla nikdy nedá', () => {
    const state = Rewards.empty();
    const rare = Rewards.rareCandidates(state).map(entry => entry.item.id);
    assert.ok(rare.includes('poklad') && rare.includes('ruze') && rare.includes('duha-mracky'));
    const offered = [...Rewards.candidates(state, { level: 1, badges: {} }), ...Rewards.rareCandidates(state)].filter(entry => entry.category === 'frames').map(entry => entry.item.id);
    for (const item of [...Look.DUEL_FRAMES, ...Look.GOAL_FRAMES]) if (item.id !== 'poklad') assert.ok(!offered.includes(item.id), item.id);
});

const view = (over) => ({ tab: 'moje', page: 0, picked: 'zadny', ...over });
const info = (counts = {}) => ({ esc, primary: 'btn', counts, avatar: (item) => `<b data-avatar="${item.id}"></b>`, badge: (id) => ({ title: Core.BADGE_BY_ID[id].title, text: Core.BADGE_BY_ID[id].text, goal: Core.BADGE_BY_ID[id].goal, value: 12 }) });
const look = (over) => ({ ...ctxOf(over), prefs: { frame: (over && over.frame) || 'zadny' } });

test('okno: náhled s obrázkem hráče, za co rámeček je, kolik chybí a tlačítko podle stavu', () => {
    const locked = Okno.bodyHtml(view({ tab: 'hry', picked: 'karetni-vejir' }), look(), info({ duely: 4 }));
    assert.match(locked, /data-avatar="karetni-vejir"/);
    assert.match(locked, /10 výher v Karetním duelu\./);
    assert.match(locked, /4 \/ 10, zbývá 6/);
    assert.match(locked, /data-frame-use disabled[^>]*>[\s\S]*Zatím zamčený/);
    assert.match(locked, /data-frame="karetni-vejir" aria-pressed="true" aria-label="Karetní vějíř \(zamčený\)"/);
    assert.equal((locked.match(/data-frame="/g) || []).length, 12);
    const level = Okno.bodyHtml(view({ tab: 'urovne', picked: 'zlato' }), look({ level: 20 }), info());
    assert.match(level, /Úroveň 25\./);
    assert.match(level, /20 \/ 25, zbývá 5/);
    const badge = Okno.bodyHtml(view({ tab: 'vykony', picked: 'plamen' }), look(), info());
    assert.match(badge, new RegExp(`Odznak ${Core.BADGE_BY_ID.mesic.title}\\.`));
    assert.match(badge, /data-frame-left/);
    const mine = Okno.bodyHtml(view({ picked: 'bronz' }), look({ level: 5, frame: 'zadny' }), info());
    assert.match(mine, /data-frame-use\s+class="btn/);
    assert.match(mine, /Použít/);
    assert.ok(!/data-frame-left/.test(mine), 'získaný rámeček postup neukazuje');
    const worn = Okno.bodyHtml(view({ picked: 'bronz' }), look({ level: 5, frame: 'bronz' }), info());
    assert.match(worn, /data-frame-use disabled[^>]*>[\s\S]*Nasazený/);
    assert.ok(!/data-frame-page/.test(worn), 'jedna strana nemá šipky');
    assert.match(Okno.bodyHtml(view({ tab: 'sezony', page: 1, picked: 'zadny' }), look(), info()), /2\/2/);
    for (const html of [locked, level, badge, mine, worn]) { assert.ok(!/style=/.test(html), 'bez inline stylů (CSP)'); assert.ok(!/undefined|…/.test(html)); }
});

// Ovladač nad falešnou aplikací: úložiště v paměti
const appOf = (saved = {}, over = {}) => {
    const store = { ...saved };
    const log = { celebrated: [], synced: 0, shown: [], back: 0, changed: 0 };
    const app = {
        store, log, user: 'u1', badges: {}, rewards: { gifts: { frames: [] } }, prefs: { frame: 'zadny' }, ...over
    };
    app.ctl = Okno.create({
        escapeHtml: esc, primary: 'btn', Nest, lookContext: () => ({ ...ctxOf({ level: 6, gifts: app.rewards.gifts }), prefs: app.prefs, storage: null }), applyProgress: () => {},
        showDialog: (title, html, options) => { log.shown.push({ title, html, options }); return { querySelector: () => null }; }, back: () => { log.back += 1; }, changed: () => { log.changed += 1; },
        avatar: () => '', badge: () => null, readJson: (key) => (store[key] ? JSON.parse(store[key]) : null), writeJson: (key, value) => { store[key] = JSON.stringify(value); }, raw: (key) => store[key] || '',
        keys: { nest: 'nest', duel: 'duel', cisty: 'cisty', boss: 'boss' }, userId: () => app.user, cleanDays: () => (store.cisty ? JSON.parse(store.cisty) : 0), bossIds: () => [], badges: () => app.badges,
        loadRewards: () => app.rewards, saveRewards: (state) => { app.rewards = state; }, syncRewards: () => { log.synced += 1; }, celebrate: (items) => log.celebrated.push(items.map(item => item.id)), off: () => Boolean(app.dev)
    });
    return app;
};

test('ovladač: splněný cíl i zpětně zapíše, jednou oslaví a pošle do účtu; zkouška postupu nic nezapisuje', () => {
    const app = appOf({ duel: JSON.stringify({ wins: { sova: 9, super: 1 } }), cisty: '7' });
    assert.deepEqual(app.ctl.check().map(item => item.id), ['karetni-vejir', 'srdce-robota', 'bublinky']);
    assert.deepEqual(app.log.celebrated, [['karetni-vejir', 'srdce-robota', 'bublinky']]);
    assert.equal(app.log.synced, 1);
    assert.deepEqual(app.rewards.gifts.frames, ['karetni-vejir', 'srdce-robota', 'bublinky']);
    assert.deepEqual(app.ctl.check(), []);
    app.store.cisty = '30';
    assert.deepEqual(app.ctl.check().map(item => item.id), ['zlate-koste']);
    const dev = appOf({ cisty: '30' }, { dev: true });
    assert.deepEqual(dev.ctl.check(), []);
    assert.deepEqual(dev.rewards.gifts.frames, []);
});

test('ovladač: liga duelu ze serveru platí i bez připojení a jen pro stejný účet; první zápis je tichý, další liga se oslaví', () => {
    const app = appOf();
    assert.equal(app.ctl.duelBest(), null);
    app.ctl.noteDuel({ wins: 6, best: 'stribro' });
    assert.equal(app.ctl.duelBest(), 'stribro');
    assert.deepEqual(app.log.celebrated, [], 'nové zařízení starou ligu neoslavuje');
    app.ctl.noteDuel({ wins: 10, best: 'platina' });
    assert.deepEqual(app.log.celebrated, [['duel-platina', 'duel-zlato'], ['karetni-vejir']], 'nejvyšší liga první, výhry nad lidmi se počítají do cílů');
    assert.equal(Look.duelLeagueBest(), 'platina');
    app.ctl.noteDuel({ wins: 10, best: 'platina' });
    assert.equal(app.log.celebrated.length, 2);
    app.user = 'u2';
    assert.equal(app.ctl.duelBest(), null, 'jiný účet v témže zařízení');
    Look.setDuelLeagueBest(null);
});

test('ovladač: okno otevře Moje s nasazeným rámečkem, přepíná skupiny a strany a Použít nasadí a vrátí se do Nastavení', () => {
    const app = appOf();
    app.ctl.open();
    const last = () => app.log.shown[app.log.shown.length - 1];
    const click = (selector, dataset) => last().options.onClick({ target: { closest: (wanted) => (wanted === selector ? { dataset } : null) } });
    assert.equal(last().title, 'Rámeček profilu');
    assert.match(last().html, /data-frame-tab="moje" aria-selected="true"/);
    click('[data-frame-tab]', { frameTab: 'sezony' });
    click('[data-frame-page]', { framePage: '1' });
    assert.match(last().html, /data-frame="sezona-12"/);
    click('[data-frame-tab]', { frameTab: 'urovne' });
    click('[data-frame]', { frame: 'bronz' });
    assert.match(last().html, /data-frame-preview="bronz"/);
    click('[data-frame]', { frame: 'zlato' });
    click('[data-frame-use]', {});
    assert.deepEqual([app.log.changed, app.log.back], [0, 0], 'zamčený nejde nasadit');
});
