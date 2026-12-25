// Karetní duel a odměny do Hnízda dohromady (docs/sovicka/114-odmeny-za-duel.md): pořadí zápisů, hra přerušená uprostřed vyplácení, hry
// proti lidem potvrzené později nebo nad počet se stejným soupeřem, hry čekající na Hnízdo účtu, texty a odhalení milníků.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Pack = require('../nest-pack.js');
const Odmeny = require('../duel-odmeny.js');
const OdmenyUi = require('../duel-odmeny-ui.js');
const HnizdoUi = require('../duel-hnizdo-ui.js');
const NestDuelUi = require('../nest-duel-odmeny-ui.js');
const DuelUi = require('../duel-ui.js');

const DNES = '2027-02-03'; // středa
const VCERA = '2027-02-02';
const ms = (day, hour = 12) => Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00Z`);
const copy = (value) => JSON.parse(JSON.stringify(value));
const adult = { grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Tvor', nameAt: 1, pet: '', at: 1000, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: '2026-04-01', hatched: '2026-04-08', w: 'forest', adult: '2026-07-01', col: 'puvodni' };
const nestState = (extra = {}) => Nest.parse({ v: Nest.VERSION, seed: 'zkouska', start: '2026-04-01', offer: { n: 0, next: '' }, c: { p: adult }, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'telefon', play: { d: '', n: 0 }, ...extra });

// Telefon jako v aplikaci: zařízení (disk), ovladač Hnízda a vyplácení duelu. unsure = neví se, jestli účet Hnízdo má
const phone = (disk = {}, { day = DNES, hour = 12 } = {}) => {
    const box = Object.assign(disk, { nest: 'nest' in disk ? disk.nest : nestState(), xp: disk.xp || null, wait: disk.wait || [], total: disk.total || 0 });
    const app = { day, now: ms(day, hour), unsure: false, crash: '', log: [] };
    const ui = NestDuelUi.create({
        load: () => Nest.parse(copy(box.nest)), save: (state) => { box.nest = copy(state); app.log.push('hnízdo'); }, Nest, Pack, img: (src) => `<img src="${src}">`, eggImg: () => '<b>vejce</b>',
        packNews: (state, key) => { const v = Nest.packView(state, key); return { title: v.title, from: v.from, egg: v.egg }; }, superNews: () => ({ text: 'Super vejce je v Tajemném hnízdě.' }), render: () => {}, isHome: () => false, idle: () => true, view: () => null,
        today: () => app.day, now: () => app.now, offerChip: () => false
    });
    const odmeny = Odmeny.create({
        open: true, today: () => app.day, now: () => app.now, nestState: () => (box.nest ? Nest.parse(copy(box.nest)) : null), nestDay: () => app.day, read: () => box.xp,
        write: (v) => { if (app.crash === 'stav') throw new Error('pád'); box.xp = v; app.log.push('stav'); }, courage: () => app.log.push('odvaha'), award: (xp) => { box.total += xp; app.log.push(`xp ${xp}`); }, answer: () => {},
        waiting: (...value) => { if (value.length) box.wait = copy(value[0]); return Odmeny.waitOf(box.wait); },
        nest: (due, level) => { if (!Nest.started(Nest.parse(copy(box.nest))) && app.unsure) return { wait: true }; const on = due.at ? new Date(due.at).toISOString().slice(0, 10) : due.day; return ui.reward({ id: due.id, level, result: due.result, at: due.at }, on < app.day ? on : ''); }
    });
    return { app, box, odmeny, ui, feathers: () => Nest.balance(Nest.parse(copy(box.nest))).feathers };
};
const win = (p, id, more = {}) => p.odmeny.due({ id, foe: 'super', result: 'win', why: 'hero', ...more });

test('vyplacení: Hnízdo první, pak zápis, že je vyplaceno, Odvaha a XP. Pád uprostřed nic nezdvojí ani neztratí', () => {
    const p = phone();
    const prize = p.odmeny.settle(win(p, 'a'));
    assert.deepEqual(p.app.log, ['hnízdo', 'stav', 'odvaha', 'xp 100']);
    assert.deepEqual([prize.xp, prize.nest.f, prize.nest.items.reduce((sum, x) => sum + x.n, 0), prize.nest.goals], [100, 24, 4, []]);
    for (const x of prize.nest.items) assert.deepEqual([x.name, x.art], [Nest.ITEMS[x.id].name, Nest.itemArt(x.id)]);
    assert.equal(p.odmeny.settle(win(p, 'a')), null);
    assert.equal(p.feathers(), 24);
    // Hnízdo se zapsalo, zbytek ne: příště přijdou XP a do Hnízda nic navíc
    const disk = {};
    const broken = phone(disk);
    broken.app.crash = 'stav';
    const due = win(broken, 'b');
    assert.throws(() => broken.odmeny.settle(due));
    assert.deepEqual([broken.feathers(), disk.total], [24, 0]);
    const again = phone(disk);
    const late = again.odmeny.settle(due);
    assert.deepEqual([again.feathers(), disk.total, late.nest.f], [24, 100, 0]);
    assert.equal(OdmenyUi.lateText(late), 'Vyhraný duel ti dal 100 XP.', 'o Hnízdě mlčí, nic nepřišlo');
});

test('síla soupeře: roboti a zvířata podle obtížnosti, člověk jako těžký. Vzdaná hra nic', () => {
    assert.deepEqual(['oriska', 'lstivka', 'mrakota', 'mudrlatko', 'mudrlant', 'super', Odmeny.HUMAN].map(Odmeny.levelOf), ['easy', 'medium', 'hard', 'easy', 'medium', 'hard', 'hard']);
    for (const [foe, f] of [['oriska', 8], ['lstivka', 16], ['super', 24], [Odmeny.HUMAN, 24]]) {
        const p = phone();
        assert.equal(p.odmeny.nestView().offers[Odmeny.levelOf(foe)].f, f);
        assert.equal(p.odmeny.settle(win(p, 'a', { foe })).nest.f, f, foe);
    }
    const p = phone();
    assert.equal(p.odmeny.settle(p.odmeny.due({ id: 'v', foe: 'super', result: 'loss', why: 'concede' })), null);
    assert.equal(p.feathers(), 0);
});

test('hra z minulého dne: odměna do Hnízda patří do dne, kdy hra skončila, a dnešní zůstane celá', () => {
    const disk = {};
    const evening = phone(disk, { day: VCERA, hour: 20 });
    const due = win(evening, 'a');
    const p = phone(disk);
    assert.equal(p.odmeny.settle(due).nest.f, 24);
    assert.ok(Object.keys(disk.nest.g).some(key => key.startsWith(`${VCERA}|duel|`)));
    assert.deepEqual(Object.keys(disk.nest.dv), [VCERA]);
    assert.equal(p.odmeny.nestView().offers.hard.f, 24, 'dnešní první výhra je pořád první');
    // Zápis ze starší verze bez času se řídí dnem
    const old = phone({});
    assert.equal(old.odmeny.settle({ id: 'x', foe: 'super', result: 'win', day: VCERA }).nest.f, 24);
    assert.deepEqual(Object.keys(old.box.nest.dv), [VCERA]);
});

const claims = (p, answer = {}) => {
    const late = [];
    let owed = {};
    const api = Odmeny.createClaims({ odmeny: p.odmeny, read: () => owed, write: (v) => { owed = copy(v); }, late: (prize) => late.push(prize), rpc: async (id) => ({ vysledek: 'win', pocita: true, xp: 100, claimed_now: true, liga: { nad_limit: false }, ...(answer[id] || {}) }) });
    return { api, late, tick: () => new Promise(go => setImmediate(go)) };
};
test('proti lidem: potvrzená hra dá odměnu jednou, nad tři hry se stejným soupeřem jen XP', async () => {
    const p = phone();
    const c = claims(p, { h2: { liga: { nad_limit: true } } });
    await c.api.claim('h1', 'win');
    assert.equal(c.api.reward('h1', 'win').nest.f, 24);
    await c.api.claim('h2', 'win');
    const over = c.api.reward('h2', 'win');
    assert.deepEqual([over.xp, over.nest], [50, { limit: true }]);
    assert.equal(p.feathers(), 24);
    assert.equal(Nest.duelView(Nest.parse(copy(p.box.nest)), DNES).wins, 1, 'nepočítá se ani do výher za týden');
    assert.match(HnizdoUi.rowHtml(over.nest), /data-duel-nest="limit">Do Hnízda se počítají nejvýš 3 hry se stejným soupeřem za 7 dní\.</);
    // Stejná hra na druhém telefonu se stejným Hnízdem: číslo je stejné, nic navíc
    const second = phone({ nest: copy(p.box.nest) });
    const c2 = claims(second);
    await c2.api.claim('h1', 'win');
    assert.equal(c2.api.reward('h1', 'win').nest.f, 0);
    assert.equal(second.feathers(), 24);
});

test('proti lidem: hra potvrzená až později patří do dne, kdy podle serveru skončila', async () => {
    const p = phone();
    const c = claims(p);
    c.api.payLate([{ hra: 'h1', vysledek: 'win', pocita: true, xp: 100, kdy: `${VCERA}T18:30:00+00:00` }, { hra: 'h2', vysledek: 'loss', pocita: true, xp: 10, kdy: `${DNES}T08:00:00+00:00` }]);
    await c.tick();
    await c.tick();
    assert.equal(c.late.length, 2);
    assert.equal(p.feathers(), 27);
    assert.deepEqual(Object.keys(p.box.nest.g).filter(key => key.includes('|duel|')).map(key => key.slice(0, 10)).sort(), [VCERA, VCERA, DNES].sort());
});

test('nové zařízení: odměna počká, dokud se neví, jestli účet Hnízdo má, a přijde do svého dne', () => {
    const disk = { nest: Nest.emptyState('novy') };
    const p = phone(disk, { day: VCERA });
    p.app.unsure = true;
    const prize = p.odmeny.settle(win(p, 'a'));
    assert.deepEqual([prize.xp, prize.nest], [100, { waits: true }]);
    assert.match(HnizdoUi.rowHtml(prize.nest), /data-duel-nest="waits">Odměna do Hnízda dorazí, až se Hnízdo načte z účtu\.</);
    assert.equal(HnizdoUi.speech(prize.nest), ' Odměna do Hnízda dorazí, až se Hnízdo načte z účtu.');
    assert.deepEqual([HnizdoUi.sum([prize.nest]), OdmenyUi.lateText(prize)], [null, 'Vyhraný duel ti dal 100 XP.']);
    p.odmeny.settle(win(p, 'b'));
    assert.deepEqual(disk.wait.map(x => x.id), ['a', 'b']);
    assert.deepEqual(p.odmeny.nestLate(), [], 'pořád se neví');
    assert.equal(disk.wait.length, 2);
    // Druhý den se Hnízdo stáhlo
    disk.nest = nestState();
    const next = phone(disk);
    const got = HnizdoUi.sum(next.odmeny.nestLate());
    assert.deepEqual([got.f, disk.wait.length], [24 + 19, 0]);
    assert.deepEqual(Object.keys(disk.nest.dv), [VCERA]);
    assert.equal(HnizdoUi.lateText(got, { lead: 'Z duelů máš do Hnízda' }), 'Z duelů máš do Hnízda 43 peříček a 5 věcí.');
    assert.deepEqual(next.odmeny.nestLate(), []);
    // Účet Hnízdo nemá: seznam se vyprázdní bez odměny
    const none = phone({ nest: Nest.emptyState('novy'), wait: [{ id: 'a', foe: 'super', result: 'win', day: DNES }] });
    assert.deepEqual([none.odmeny.nestLate(), none.box.wait], [[], []]);
    // Seznam patří účtu: uložení jiného účtu ho nevidí
    const save = { v: DuelUi.SAVE_V, uid: 'jana', nest: [{ id: 'a', foe: 'super', result: 'win', day: DNES, at: 5 }, { id: 'x', foe: 'nikdo', result: 'win', day: DNES }] };
    assert.deepEqual(DuelUi.parseSave(save, 'jana').nest, [{ id: 'a', foe: 'super', result: 'win', day: DNES, at: 5 }]);
    assert.equal(DuelUi.parseSave(save, 'petr').nest, undefined);
});

test('bez Hnízda a v zavřeném duelu: před hrou nic, po hře jedna věta', () => {
    const p = phone({ nest: Nest.emptyState('novy') });
    assert.equal(p.odmeny.nestView(), null);
    const prize = p.odmeny.settle(win(p, 'a'));
    assert.deepEqual([prize.nest, p.odmeny.nestOffer('super')], [{ none: true, later: false }, null]);
    assert.match(HnizdoUi.rowHtml(prize.nest), />Výhry nosí i věci do Hnízda\. První vejce ti do něj přinese Mudrlant na záložce Dnes\.</);
    assert.match(HnizdoUi.rowHtml({ none: true, later: true }), /čeká na záložce Hrát\.</);
    assert.equal(OdmenyUi.lateText(prize), 'Vyhraný duel ti dal 100 XP.');
    const closed = Odmeny.create({ open: false, today: () => DNES, nestState: () => nestState(), nest: () => assert.fail('nic se nevolá') });
    assert.equal(closed.nestView(), null);
    assert.equal(closed.settle(closed.due({ id: 'a', foe: 'super', result: 'win', why: 'hero' })).nest, undefined);
    assert.equal(HnizdoUi.weekHtml(null) + HnizdoUi.badge(null) + HnizdoUi.moreLine(null) + HnizdoUi.winMark(null) + HnizdoUi.rowHtml(null) + HnizdoUi.speech(null), '');
});

test('milníky: obrázek, nadpis a za co jsou, vejce ani balíček neprozradí obsah', () => {
    const days = (from, n, last = 5) => Object.fromEntries(Array.from({ length: n }, (_, i) => [Nest.addDays(from, i), Array.from({ length: i === n - 1 ? last : 5 }, (_, k) => `w${from.slice(5, 7)}${i}${k}`)]));
    const p = phone({ nest: nestState({ dv: { ...days('2027-01-04', 11), '2027-02-01': ['a1', 'a2', 'a3', 'a4', 'a5'], '2027-02-02': ['b1'] }, g: { 'duel-tyden|2027-02-01': { d: '2027-02-01', i: { vitaminy: 1 } } } }) });
    // Sedmá výhra týdne: balíček jen s kartami
    const week = p.odmeny.settle(win(p, 'a')).nest.goals.filter(goal => goal.id === 'balicek').at(-1);
    assert.equal(week.title, 'Olivový balíček');
    assert.equal(week.text, 'Za 7 výher v duelu za týden. Otevřeš ho v Hnízdě a karty přibudou do Sbírky. Vejce z něj není.');
    assert.match(week.art, /hn-pack-tint-duel\b/);
    // Dvacátá výhra měsíce: vzácné vejce ve skladu, nebo čeká na místo. Jméno tvora v odhalení není
    const month = (extra = {}) => phone({ nest: nestState({ dv: days('2027-01-04', 4, 4), ...extra }) }, { day: '2027-01-20' });
    const egg = (p) => p.odmeny.settle(win(p, 'q')).nest.goals.find(goal => goal.id === 'vejce');
    const got = egg(month());
    assert.match(got.text, /^Za 20 výher v duelu za měsíc\. /);
    assert.doesNotMatch(HnizdoUi.revealHtml(got), new RegExp(Object.values(Nest.SPECIES).map(sp => sp.name).join('|'), 'i'));
    assert.doesNotMatch(HnizdoUi.revealHtml(got), /style=|…|\.\.\./);
    const store = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`s${i}`, { ...adult, gn: 0, name: '', nameAt: 0, sp: '', got: '2027-01-19', hatched: '', adult: '', w: 'sklad', st: '2027-01-19', eg: { s: 'ovalne-hladke', c: 'modra' } }]));
    const waits = egg(month({ c: { p: adult, ...store } }));
    assert.deepEqual([waits.waits, waits.title], [true, 'Vzácné vejce']);
    assert.match(waits.text, /Sklad je plný, vejce počká, až v něm bude místo\.$/);
    assert.equal(HnizdoUi.goalsText([waits]), Nest.duelWaitText);
});

test('texty před hrou a ukazatel výher', () => {
    const p = phone({ nest: nestState({ dv: { '2027-02-01': ['a1', 'a2', 'a3', 'a4'] }, g: { 'duel-tyden|2027-02-01': { d: '2027-02-01', i: { vitaminy: 1 } } } }) });
    const plain = (html) => html.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const view = p.odmeny.nestView();
    assert.equal(HnizdoUi.moreLine(view), 'Výhra dá i 2 kusy na stavbu a 2 věci do Hnízda.');
    assert.equal(plain(HnizdoUi.weekHtml(view)), 'Výhry tento týden 4 ze 7 Další odměna: balíček karet');
    assert.match(HnizdoUi.badge(view.offers.easy), /aria-label="výhra 8 peříček do Hnízda"/);
    assert.equal(plain(OdmenyUi.winLine(100, view.offers.hard)), 'výhra 100 XP 24');
    assert.equal(plain(OdmenyUi.winLine(100)), 'výhra 100 XP');
    assert.equal(plain(OdmenyUi.todayHtml(p.odmeny, 100, view)), 'Výhra dá 100 XP a 24 peříček, prohra 10 XP. Výhra dá i 2 kusy na stavbu a 2 věci do Hnízda. Výhry tento týden 4 ze 7 Další odměna: balíček karet');
    // Proti lidem po dnešním stropu XP: co dá výhra do Hnízda, je vidět dál
    const noXp = { ...p.odmeny, left: () => 0 };
    assert.equal(plain(OdmenyUi.todayHtml(noXp, 0, view)), 'Dnes už máš 150 XP z duelů. Další XP získáš zítra. Výhra dá 24 peříček, 2 kusy na stavbu a 2 věci do Hnízda. Výhry tento týden 4 ze 7 Další odměna: balíček karet');
    assert.equal(plain(OdmenyUi.todayHtml(p.odmeny, null, view)), 'Prohra dá 10 XP. Dnes můžeš získat ještě 150 XP. Výhra dá i 2 kusy na stavbu a 2 věci do Hnízda. Výhry tento týden 4 ze 7 Další odměna: balíček karet');
    assert.equal(plain(OdmenyUi.todayHtml(noXp, null, view)), 'Dnes už máš 150 XP z duelů. Další XP získáš zítra. Výhra dá i 2 kusy na stavbu a 2 věci do Hnízda. Výhry tento týden 4 ze 7 Další odměna: balíček karet');
    assert.match(plain(HnizdoUi.goalsHtml(view, OdmenyUi.dayText(p.odmeny))), /Posilovač máš 3 výhry za týden Balíček karet 4 ze 7 7 výher za týden Vzácné vejce 4 z 20 20 výher za měsíc Balíček s vejcem 4 ze 75 75 výher za čtvrtletí Výhra dá do Hnízda peříčka podle soupeře, 2 kusy na stavbu a 2 věci\. Počítá se nejvýš 5 her za den, dnes ještě 5\. Prohra dá 10 XP\. Dnes můžeš získat ještě 150 XP\. Zavřít$/);
    for (let i = 0; i < 5; i++) p.odmeny.settle(win(p, `g${i}`, { foe: 'oriska' }));
    const done = p.odmeny.nestView();
    assert.deepEqual([done.left, done.offers.easy, HnizdoUi.moreLine(done)], [0, null, 'Dnešní odměny do Hnízda už máš všechny.']);
    const sixth = p.odmeny.settle(win(p, 'g6', { foe: 'oriska' }));
    assert.equal(plain(HnizdoUi.rowHtml(sixth.nest, p.odmeny.nestView())), 'Dnešní odměny do Hnízda už máš všechny.');
    // Třetí prohra dne: výhry odměnu ještě mají
    const q = phone();
    const loss = [1, 2, 3].map(i => q.odmeny.settle(q.odmeny.due({ id: `l${i}`, foe: 'oriska', result: 'loss', why: 'hero' })));
    assert.deepEqual(loss.map(x => x.nest.f), [3, 3, 0]);
    assert.equal(plain(HnizdoUi.rowHtml(loss[2].nest, q.odmeny.nestView())), 'Do Hnízda už dnes něco dá jen výhra nebo remíza.');
});

test('odhalení: jde jedno po druhém, čeká na volné místo a při odchodu ho řekne zpráva', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: ms(DNES) });
    const log = [];
    let ready = 0;
    let shown = false;
    const reveal = HnizdoUi.createReveal({ show: (html) => { shown = true; log.push(/data-duel-milnik="(\w+)"/.exec(html)[1]); }, hide: () => { shown = false; log.push('zavřeno'); }, shown: () => shown, ready: () => ready, sound: () => {}, toast: (text) => log.push(text) });
    const goal = (id, title) => ({ id, title, text: '', art: '' });
    reveal.hold();
    assert.equal(reveal.busy(), true, 'oslavy aplikace počkají');
    reveal.plan([goal('posilovac', 'Vitamíny'), goal('balicek', 'Olivový balíček')], 1000);
    t.mock.timers.tick(1000);
    assert.deepEqual(log, [], 'přes jiné okno nepřijde');
    ready = 1;
    t.mock.timers.tick(500);
    assert.deepEqual(log, ['posilovac']);
    assert.equal(reveal.next(), true);
    assert.equal(reveal.next(), true);
    assert.deepEqual(log, ['posilovac', 'balicek', 'zavřeno']);
    assert.deepEqual([reveal.next(), reveal.busy()], [false, false]);
    log.length = 0;
    reveal.plan([goal('posilovac', 'Vitamíny'), goal('balicek', 'Olivový balíček')], 1000);
    reveal.flush();
    t.mock.timers.tick(5000);
    assert.deepEqual(log, ['Za výhry v duelu máš navíc: Vitamíny a Olivový balíček.']);
    ready = -1;
    reveal.plan([goal('velky', 'Korálový balíček')], 10);
    t.mock.timers.tick(10);
    assert.equal(log.at(-1), 'Za výhry v duelu máš navíc: Korálový balíček.');
    reveal.hold();
    t.mock.timers.tick(7000);
    assert.equal(reveal.busy(), false, 'hra bez okna výsledku oslavy nezablokuje');
});
