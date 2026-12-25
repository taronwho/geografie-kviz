// Odměna za duel a za Dobývání, kterou do Hnízda zrovna zapsat nejde (docs/sovicka/114-odmeny-za-duel.md): nové zařízení, kde synchronizace
// selhala nebo trvá, jiný účet v druhé kartě prohlížeče, zkouška vývojáře a chyba při zápisu. Odměna nikdy nepropadne, nepřijde do cizího
// Hnízda a zapíše se právě jednou. Běží tu skutečný kód z app.js (nestAccount, nestDuel, nestConquest) nad skutečným nest-ucty.js,
// nest-usazeni.js, ovladačem Hnízda i vyplácením her.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Pack = require('../nest-pack.js');
const Core = require('../quiz-core.js');
const Ucty = require('../nest-ucty.js');
const Usazeni = require('../nest-usazeni.js');
const Odmeny = require('../duel-odmeny.js');
const Nacteni = require('../duel-nacteni.js');
const Dobyvani = require('../conquest-odmena.js');
const NestDuelUi = require('../nest-duel-odmeny-ui.js');
const NestDobyvaniUi = require('../nest-dobyvani-odmeny-ui.js');

const DAY = '2027-02-03';
const ms = (day, hour = 12) => Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00Z`);
const adult = { grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Tvor', nameAt: 1, pet: '', at: 1000, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: '2026-04-01', hatched: '2026-04-08', w: 'forest', adult: '2026-07-01', col: 'puvodni' };
const nestOf = (seed) => Nest.parse({ v: Nest.VERSION, seed, start: '2026-04-01', offer: { n: 0, next: '' }, c: { p: adult }, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: `z${seed}`, play: { d: '', n: 0 } });

const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const cut = (from, to) => { const a = app.indexOf(from); const b = app.indexOf(to, a); assert.ok(a >= 0 && b > a, `v app.js chybí ${from}`); return app.slice(a, b); };
const SOURCE = [cut('const nestAccount = () =>', '// Datum Hnízda:'), cut('const nestUnsure = () =>', 'const nestGate = '), cut('const nestLater = () =>', '// Balíček karet do Hnízda'), cut('const duelHolder = () =>', '// Uložení duelu podle účtu')].join('\n');

// Karta prohlížeče s aplikací nad diskem, který může sdílet s jinou kartou. user = kdo je přihlášený ('' = nikdo)
const tabOf = (disk, user = '') => {
    const read = (key) => (disk[key] === undefined ? null : JSON.parse(disk[key]));
    const write = (key, value) => { if (value === null) delete disk[key]; else disk[key] = JSON.stringify(value); return true; };
    const t = { read, write, day: DAY, now: ms(DAY), online: true, dev: false, die: '', user: '', last: '' }; // last = čí postup v telefonu leží (postup-ucty.js owner)
    const timers = [];
    const later = (fn, wait) => timers.push([t.now + wait, fn]);
    t.go = (wait) => { t.now += wait; for (const timer of timers.splice(0)) if (timer[0] <= t.now) timer[1](); else timers.push(timer); };
    const ucty = Ucty.create({ read, write, uid: () => (read('mudrlant.auth') || { user: {} }).user.id || '', frozen: () => t.dev, today: () => t.day });
    const deps = {
        load: () => Nest.parse(read(Nest.KEY)), Nest, today: () => t.day, now: () => t.now, offerChip: () => false, render: () => {}, isHome: () => false, idle: () => true, view: () => null,
        save: (state) => { if (t.die === 'zapis') throw new Error('chyba při zápisu'); write(Nest.KEY, state); if (t.die === 'po-zapisu') throw new Error('chyba při kreslení'); }
    };
    const duel = NestDuelUi.create({ ...deps, Pack, img: () => '', eggImg: () => '', packNews: () => ({}), superNews: () => ({}) });
    const env = {
        Nest, navigator: { get onLine() { return t.online; } }, window: { MudrlantCore: Core, MudrlantNestUcty: Ucty }, readJson: read, nestUcty: ucty, nestFor: '', BonusSync: {}, Social: { getBonusProgress: true }, Auth: { isConfigured: () => true },
        postup: { owner: () => t.last }, devActive: () => t.dev, signedUser: () => (t.user ? { id: t.user } : null), authReady: true, nestClock: { skew: () => 0 }, getDayKey: () => t.day,
        nestCtl: { duelReward: duel.reward, conquestReward: NestDobyvaniUi.create(deps).reward }
    };
    const fns = new Function('env', `with (env) { ${SOURCE}\nreturn { nestAccount, nestUnsure, nestDuel, nestConquest, duelHolder }; }`)(env);
    env.nestGate = Usazeni.create({ account: fns.nestAccount, day: () => t.day, online: () => t.online, now: () => t.now, later });
    Object.assign(t, fns, { env, ucty, gate: env.nestGate });
    // Přihlášení (uložená relace je společná všem kartám) a přepnutí Hnízda jako nestSwitch v app.js
    t.login = (id) => { write('mudrlant.auth', id ? { user: { id } } : null); t.user = id; if (id) t.last = id; t.see(); };
    t.see = () => { ucty.use(); env.nestFor = ucty.owner(); };
    // Uložení duelu a kniha Dobývání podle účtu
    const list = (key) => (...value) => { const all = read(key) || {}; if (value.length) write(key, { ...all, [t.user]: value[0] }); return all[t.user] || []; };
    t.duel = Odmeny.create({ open: true, today: () => t.day, now: () => t.now, nestDay: () => t.day, nestState: deps.load, read: () => read('xp'), write: (value) => write('xp', value), courage() {}, award() {}, answer() {}, nest: t.nestDuel, waiting: list('duel') });
    t.play = (id) => t.duel.settle(t.duel.due({ id, foe: 'super', result: 'win', why: 'hero' }));
    const server = { claim: async (id) => ({ key: `dobyvani|${id}`, place: 1, players: 3, score: 5, eligible: true, reward: true, xp: 150, xp_share: 100, claimed_now: true }), ack: async () => true, ended: async () => t.now };
    t.conquest = Dobyvani.createPayer({ read: () => read('kniha'), write: (book) => write('kniha', book), userId: () => t.user, ...server, nest: t.nestConquest });
    t.conquer = async (id) => { const { nest } = (await t.conquest.settle(id, () => {})).reward; return nest.why ? { why: nest.why } : nest; };
    // Hnízdo z účtu dorazilo (null = účet žádné nemá)
    t.synced = (nest) => { if (nest) write(Nest.KEY, nest); ucty.merged(t.user, nest ? { hnizdo: nest } : {}, true); t.gate.done(t.user); };
    t.feathers = () => Nest.balance(deps.load()).feathers;
    // Uložení duelu a kdo ho vidí
    t.saves = Nacteni.createSaves({ read, write, uid: () => fns.duelHolder() });
    if (user) t.login(user); else t.see();
    return t;
};
const rewards = (state, word) => Object.keys(state.g).filter(key => key.includes(`|${word}|`) && !key.endsWith('|prvni'));

test('nové zařízení: odměna čeká, dokud se účet nezeptal, i když synchronizace selže, trvá dlouho nebo není síť', async () => {
    for (const online of [true, false]) for (const wait of [1000, 7000, 3600000]) {
        const t = tabOf({}, 'jana');
        t.online = online;
        const name = `${online ? 'se sítí' : 'bez sítě'} po ${wait / 1000} s`;
        t.gate.waiting();
        t.go(wait);
        if (online && wait > 6000) assert.equal(t.nestUnsure(), null, 'hláška na Dnes už to vzdala');
        assert.deepEqual([t.play('hra1').nest, await t.conquer('dob1')], [{ waits: true }, { why: 'ceka' }], name);
        // Pořád nic: další otevření duelu a Dobývání odměnu nezahodí
        assert.deepEqual([t.duel.nestLate(), t.conquest.late()], [[], null], name);
        // Druhý den se Hnízdo stáhlo: všechno přijde do dne, kdy se hrálo, a jen jednou
        t.day = Nest.addDays(DAY, 1);
        t.now = ms(t.day);
        t.synced(nestOf('jana'));
        const late = t.duel.nestLate();
        assert.deepEqual([late.map(x => x.f), t.conquest.late().f, t.feathers()], [[24], 24, 48], name);
        const state = Nest.parse(t.read(Nest.KEY));
        assert.ok([...rewards(state, 'duel'), ...rewards(state, 'dobyvani')].every(key => key.startsWith(DAY)), name);
        assert.deepEqual([t.duel.nestLate(), t.conquest.late(), t.nestDuel({ id: 'hra1', result: 'win', day: DAY, at: ms(DAY) }, 'hard').f, t.feathers()], [[], null, 0, 48], name);
    }
});

test('nové zařízení: účet Hnízdo nemá, čekající hry se vyřídí bez odměny a další už neslibují', async () => {
    const t = tabOf({}, 'jana');
    t.play('hra1');
    await t.conquer('dob1');
    t.synced(null);
    assert.deepEqual([t.duel.nestLate(), t.read('duel').jana, t.conquest.late()], [[], [], null]);
    assert.deepEqual([t.play('hra2').nest, await t.conquer('dob2')], [{ none: true, later: false }, { why: 'bez' }]);
});

test('chyba při zápisu do Hnízda: odměna počká, příště přijde a po chybě až za zápisem se nepřidá podruhé', async () => {
    for (const die of ['zapis', 'po-zapisu']) {
        const t = tabOf({ [Nest.KEY]: JSON.stringify(nestOf('jana')) }, 'jana');
        t.die = die;
        assert.deepEqual([t.play('hra1').nest, await t.conquer('dob1')], [{ waits: true }, { why: 'ceka' }], die);
        assert.equal(t.feathers(), die === 'zapis' ? 0 : 48, die);
        t.die = '';
        t.duel.nestLate();
        t.conquest.late();
        assert.equal(t.feathers(), 48, die);
        assert.deepEqual([t.duel.nestLate(), t.conquest.late(), t.feathers()], [[], null, 48], die);
    }
    // Ovladač Hnízda chybí: totéž
    const t = tabOf({ [Nest.KEY]: JSON.stringify(nestOf('jana')) }, 'jana');
    const { nestCtl } = t.env;
    t.env.nestCtl = null;
    assert.deepEqual([t.play('hra1').nest, await t.conquer('dob1')], [{ waits: true }, { why: 'ceka' }]);
    t.env.nestCtl = nestCtl;
    assert.deepEqual([t.duel.nestLate().length, t.conquest.late().f, t.feathers()], [1, 24, 48]);
});

test('dvě karty prohlížeče s různými účty: odměna nejde do cizího Hnízda a počká na svoje', async () => {
    const disk = { [Nest.KEY]: JSON.stringify(nestOf('jana')) };
    const jana = tabOf(disk, 'jana');
    jana.synced(nestOf('jana'));
    // V druhé kartě se přihlásil Petr, první karta o tom ještě neví
    const petr = tabOf(disk);
    petr.login('petr');
    petr.synced(nestOf('petr'));
    assert.deepEqual([jana.play('hra1').nest, await jana.conquer('dob1'), petr.feathers()], [{ waits: true }, { why: 'ceka' }, 0]);
    // Petrovi se nic nevyplatí, ani když hraje sám
    assert.deepEqual([petr.duel.nestLate(), petr.conquest.late()], [[], null]);
    assert.equal(petr.play('hra2').nest.f, 24);
    assert.deepEqual([petr.feathers(), Nest.parse(petr.read(Nest.KEY)).seed], [24, 'petr']);
    // Jana se vrátí
    jana.login('jana');
    assert.deepEqual([jana.feathers(), jana.duel.nestLate().length, jana.conquest.late().f, jana.feathers()], [0, 1, 24, 48]);
    assert.deepEqual([jana.duel.nestLate(), jana.conquest.late()], [[], null]);
    petr.login('petr');
    assert.equal(petr.feathers(), 24);
});

test('hra bez účtu: odměna přijde hned, i po odhlášení, a do Hnízda účtu z druhé karty ne', () => {
    const disk = { [Nest.KEY]: JSON.stringify(nestOf('host')) };
    const host = tabOf(disk);
    assert.equal(host.play('hra1').nest.f, 24);
    // Odhlášení nechá Hnízdo poslednímu účtu a hraje se v něm dál
    host.login('jana');
    host.synced(Nest.parse(host.read(Nest.KEY)));
    host.login('');
    assert.equal(host.play('hra2').nest.f, 19);
    // V druhé kartě se přihlásil Petr
    const petr = tabOf(disk);
    petr.login('petr');
    petr.synced(nestOf('petr'));
    assert.deepEqual([host.play('hra3').nest, petr.feathers()], [{ waits: true }, 0]);
});

test('po odhlášení patří duel i odměna do Hnízda poslednímu účtu, další přihlášený z nich nedostane nic', () => {
    // Jana v telefonu Hnízdo ještě nemá stažené (nové zařízení bez sítě) a odhlásí se
    const t = tabOf({}, 'jana');
    const save = (extra) => ({ v: 1, uid: t.duelHolder(), prep: null, game: null, last: null, tips: {}, hero: '', ...extra });
    t.saves.write(save({ game: { foe: 'oriska' } }));
    t.login('');
    assert.equal(t.duelHolder(), 'jana');
    assert.equal(t.saves.read().game.foe, 'oriska', 'rozehraná hra po odhlášení nezmizí');
    const due = t.duel.due({ id: 'hra1', foe: 'super', result: 'win', why: 'hero' });
    t.saves.write(save({ due }));
    assert.deepEqual(t.duel.settle(due).nest, { waits: true }, 'neví se, jestli Hnízdo má, takže odměna počká');
    t.saves.write(save({ due, nest: [due] })); // aplikace se zavřela dřív, než vyplacenou odměnu smazala
    t.login('petr');
    t.synced(nestOf('petr'));
    assert.deepEqual([t.saves.read(), t.feathers()], [null, 0]);
    t.login('jana');
    t.synced(nestOf('jana'));
    const { due: again, nest } = t.saves.read();
    assert.deepEqual([again.id, nest.length], ['hra1', 1]);
    assert.deepEqual([t.duel.settle(again), t.feathers()], [null, 0], 'XP podruhé ne');
    const pay = () => [t.nestDuel(nest[0], 'hard').f, t.feathers()];
    assert.deepEqual([pay(), pay()], [[24, 24], [0, 24]], 'a do Hnízda jednou');
});

test('po odhlášení: účet, o kterém se ví, že Hnízdo nemá, nic neslibuje', () => {
    const t = tabOf({}, 'jana');
    t.synced(null);
    t.login('');
    assert.deepEqual(t.play('hra1').nest, { none: true, later: false });
});

test('zkouška vývojáře: odměna počká na skutečné Hnízdo', async () => {
    const t = tabOf({ [Nest.KEY]: JSON.stringify(nestOf('jana')) }, 'jana');
    t.dev = true;
    assert.deepEqual([t.play('hra1').nest, await t.conquer('dob1'), t.feathers()], [{ waits: true }, { why: 'ceka' }, 0]);
    t.dev = false;
    assert.deepEqual([t.duel.nestLate().length, t.conquest.late().f, t.feathers()], [1, 24, 48]);
});
