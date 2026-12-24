// Karetní duel, odměny za hru proti botům (docs/sovicka/85-karetni-duel.md, oddíl 85.35): kolik XP, denní strop, každá hra jen jednou,
// pás v okně výsledku, čísla před hrou, vypnutý duel nic nezapíše. Hru a okna v prohlížeči hlídá tests/e2e-duel-odmeny.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../duel-katalog.js');
const Nest = require('../nest.js');
const Odmeny = require('../duel-odmeny.js');
const Ui = require('../duel-odmeny-ui.js');
const Duel = require('../duel-ui.js');
const BonusSync = require('../bonus-sync.js');
const Vyber = require('../duel-vyber-ui.js');

const [VCERA, DNES, ZITRA] = ['2026-12-21', '2026-12-22', '2026-12-23'];
const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const game = (id, foe, result, day = DNES) => Odmeny.dueOf({ id, foe, result, why: 'hero', day });
const ago = (n, day = DNES) => Nest.addDays(day, -n);
const kid = (extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(12), hatched: ago(5), gn: 3, grown: [], boost: [], done: {}, sick: {}, cured: {}, name: 'Malá', nameAt: 1, pet: '', w: 'nest', at: 1, ...extra });
const nestOf = (c) => Nest.settle(Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 100 } }, dev: {}, sits: {}, me: 'testzarizeni1' }), DNES).state;

test('kolik XP: výhra podle soupeře, remíza polovina, prohra u všech 10', () => {
    const table = { easy: [20, 10, 10], medium: [50, 25, 10], hard: [100, 50, 10] };
    for (const id of K.BOT_IDS) assert.deepEqual(['win', 'draw', 'loss'].map(r => Odmeny.xpFor(id, r)), table[K.BOTS[id].level], id);
    assert.equal(Odmeny.DAILY_CAP, 150);
});

test('odměna vznikne jen za dohranou hru se známým soupeřem', () => {
    assert.deepEqual(game('a|brumla', 'brumla', 'loss'), { id: 'a|brumla', foe: 'brumla', result: 'loss', day: DNES });
    for (const wrong of [{ why: 'concede' }, { id: '' }, { id: 5 }, { foe: 'nikdo' }, { result: '' }, { day: 'dnes' }]) {
        assert.equal(Odmeny.dueOf({ id: 'a', foe: 'brumla', result: 'win', why: 'cap', day: DNES, ...wrong }), null, JSON.stringify(wrong));
    }
});

test('strop uprostřed odměny: hra dostane zbytek, další nulu, Odvaha a výhry běží dál', () => {
    let state = null;
    const seen = [];
    for (const [id, foe, result] of [['1', 'super', 'win'], ['2', 'lstivka', 'loss'], ['3', 'mrakota', 'win'], ['4', 'super', 'win'], ['5', 'oriska', 'loss']]) {
        const paid = Odmeny.pay(state, game(id, foe, result), DNES);
        state = paid.state;
        seen.push([paid.prize.had, paid.prize.xp, paid.prize.now]);
    }
    assert.deepEqual(seen, [[0, 100, 100], [100, 10, 110], [110, 40, 150], [150, 0, 150], [150, 0, 150]]);
    assert.deepEqual(state, { day: DNES, xp: 150, paid: ['1', '2', '3', '4', '5'], wins: { mrakota: 1, super: 2 } });
});

test('druhé vyplacení téže hry nic nedá, ani po změně dne', () => {
    const { state } = Odmeny.pay(null, game('x', 'super', 'win'), DNES);
    assert.equal(Odmeny.pay(state, game('x', 'super', 'win'), DNES), null);
    assert.equal(Odmeny.pay(state, game('x', 'super', 'win'), ZITRA), null);
    let many = state;
    for (let i = 0; i < 60; i++) many = Odmeny.pay(many, game(`h${i}`, 'oriska', 'loss'), DNES).state;
    assert.equal(many.paid.length, Odmeny.PAID_MAX, 'seznam nenaroste');
});

test('změna dne: nový den má nový strop, včerejší hra vyplacená dnes se počítá do včerejška', () => {
    const full = { day: VCERA, xp: 150, paid: [], wins: {} };
    assert.equal(Odmeny.pay(full, game('a', 'super', 'win'), DNES).prize.xp, 100, 'nový den');
    const late = Odmeny.pay({ ...full, xp: 120 }, game('b', 'super', 'win', VCERA), DNES);
    assert.deepEqual([late.prize.xp, late.state.day, late.state.xp], [30, VCERA, 150], 'zbytek včerejšího stropu');
    assert.equal(Odmeny.pay(late.state, game('c', 'super', 'win'), DNES).prize.xp, 100, 'dnešek zůstal celý');
    // Mezitím se dnes už hrálo (druhé zařízení přes účet): pozdější den se nikdy nepřepíše dřívějším
    const other = Odmeny.pay({ day: DNES, xp: 100, paid: [], wins: {} }, game('d', 'super', 'win', VCERA), DNES);
    assert.deepEqual([other.prize.xp, other.state.day, other.state.xp], [50, DNES, 150]);
    // Hodiny vrácené zpět: hra z „budoucna“ se počítá do dneška
    assert.equal(Odmeny.pay(null, game('e', 'super', 'win', ZITRA), DNES).state.day, DNES);
});

test('poškozený uložený stav nic nerozbije a nedá víc než strop', () => {
    for (const raw of [null, 5, [], { day: 'x', xp: 50 }, { day: DNES, xp: -5 }, { day: DNES, xp: 'moc' }, { paid: 'a', wins: [] }]) assert.equal(Odmeny.pay(raw, game('a', 'super', 'win'), DNES).prize.xp, 100, JSON.stringify(raw));
    assert.equal(Odmeny.pay({ day: DNES, xp: 9999 }, game('a', 'super', 'win'), DNES).prize.xp, 0);
    assert.deepEqual(Odmeny.parse({ day: DNES, xp: 20, paid: ['a', 3, ''], wins: { super: 2, nikdo: 9, oriska: 0 } }), { day: DNES, xp: 20, paid: ['a'], wins: { super: 2 } });
});

// Napojení s falešnou aplikací: co a v jakém pořadí se zapsalo
const fake = (extra = {}) => {
    const log = [];
    const box = { saved: null, day: DNES, nest: nestOf({ mala: kid() }) };
    const odmeny = Odmeny.create({
        open: true, today: () => box.day, nestState: () => box.nest, read: () => box.saved, write: (v) => { box.saved = v; log.push('stav'); },
        courage: () => { box.nest = Nest.note(box.nest, 'duel', { today: box.day }).state; log.push('odvaha'); },
        award: (xp) => log.push(`xp ${xp}`), answer: (data, ok) => log.push(`odpověď ${data.id} ${ok}`), ...extra
    });
    return { odmeny, box, log };
};

test('vyplacení: nejdřív zápis, že je vyplaceno, pak Odvaha a XP, podruhé nic', () => {
    const { odmeny, box, log } = fake();
    const due = odmeny.due({ id: 'a', foe: 'super', result: 'win', why: 'hero' });
    assert.equal(odmeny.winXp('super'), 100);
    const prize = odmeny.settle(due);
    assert.deepEqual(log, ['stav', 'odvaha', 'xp 100']);
    assert.deepEqual([prize.xp, prize.now, prize.trial, prize.spark.trait, prize.spark.name], [100, 100, false, 'o', 'Malá']);
    assert.equal(odmeny.settle(due), null);
    assert.equal(log.length, 3, 'podruhé se nezapsalo nic');
    assert.equal(odmeny.winXp('super'), 50, 'před stropem jen zbytek');
    odmeny.settle(odmeny.due({ id: 'b', foe: 'super', result: 'win', why: 'cap' }));
    assert.equal(odmeny.left(), 0);
    log.length = 0;
    assert.equal(odmeny.settle(odmeny.due({ id: 'c', foe: 'super', result: 'win', why: 'cap' })).xp, 0);
    assert.deepEqual(log, ['stav', 'odvaha', 'xp 0'], 'po stropu dál Odvaha i den hraní');
    box.day = ZITRA;
    assert.equal(odmeny.left(), 150);
    odmeny.answer({ id: 'Q1' }, false);
    assert.equal(log.at(-1), 'odpověď Q1 false');
});

test('vzdaná hra: žádná odměna, žádná Odvaha', () => {
    const { odmeny, log } = fake();
    assert.equal(odmeny.settle(odmeny.due({ id: 'a', foe: 'super', result: 'loss', why: 'concede' })), null);
    assert.deepEqual(log, []);
});

test('zavřený duel: jen náhled, nic se nečte, nezapíše ani nepřičte', () => {
    const no = () => assert.fail('v zavřeném duelu se nic nevolá');
    const nest = nestOf({ mala: kid() });
    const before = JSON.stringify(nest);
    for (const deps of [{ open: false }, { open: undefined }, { open: 1 }]) {
        const { odmeny } = fake({ ...deps, nestState: () => nest, read: no, write: no, courage: no, award: no, answer: no });
        const prize = odmeny.settle(odmeny.due({ id: 'a', foe: 'super', result: 'win', why: 'hero' }));
        assert.deepEqual([prize.trial, prize.xp, prize.now, prize.spark.trait], [true, 100, 100, 'o'], 'náhled počítá, jako by šlo o první hru dne');
        odmeny.answer({ id: 'Q1' }, true);
        assert.deepEqual([odmeny.left(), odmeny.winXp('brumla')], [150, 50]);
    }
    assert.equal(JSON.stringify(nest), before, 'stav Hnízda se náhledem nezmění');
});

test('Odvaha: dohraný duel má 10 bodů, jako dvě Bleskovky, a přebije Kvíz dne s Dnešními otázkami', () => {
    const note = (s, kind, n = 1, ctx = {}) => { for (let i = 0; i < n; i++) s = Nest.note(s, kind, { today: DNES, ...ctx }).state; return s; };
    const start = nestOf({ mala: kid({ sb: { p: 10, m: 90, o: 10, h: 10 } }) });
    const day = note(start, 'answer', 18, { topic: 'biologie', correct: true, calm: true });
    const letter = (s) => Nest.todaySpark(s, s.c.mala, 'mala', DNES).replace('p', '');
    assert.equal(letter(day), 'm');
    assert.equal(letter(note(day, 'odvaha')), 'm', 'jedna Bleskovka nestačí');
    assert.equal(letter(note(day, 'duel')), 'o', 'jeden duel ano');
    assert.deepEqual(note(start, 'duel'), note(start, 'odvaha', 2), 'přesně dvě odvážné hry');
});

test('komu dnes roste vlastnost: jen mladý tvor doma, přednost má Odvaha', () => {
    assert.equal(Odmeny.sparkOf(nestOf({}), DNES), null);
    const egg = nestOf({ v: kid({ hatched: undefined, gn: 0 }) });
    assert.equal(Odmeny.sparkOf(Nest.note(egg, 'duel', { today: DNES }).state, DNES), null, 'vejce');
    const adult = nestOf({ a: kid({ got: ago(90), hatched: ago(83), gn: 70, adult: ago(13), w: 'forest', col: 'puvodni' }) });
    assert.equal(Odmeny.sparkOf(Nest.note(adult, 'duel', { today: DNES }).state, DNES), null, 'dospělý v lese');
    const young = Nest.note(nestOf({ mala: kid() }), 'duel', { today: DNES }).state;
    assert.deepEqual(Odmeny.sparkOf(young, DNES), { id: 'mala', name: 'Malá', trait: 'o', grown: false });
});

test('pás v okně výsledku: XP, dnešní součet, tvor, plný strop a náhled vývojáře', () => {
    const { odmeny, box } = fake();
    const prize = odmeny.settle(odmeny.due({ id: 'a', foe: 'super', result: 'win', why: 'hero' }));
    const html = Ui.prizeHtml(prize, box.nest);
    assert.equal(plain(html), '100 XP za výhru dnes 100 ze 150 XP Odvaha poroste až dokončíš péči');
    assert.equal(plain(Ui.prizeHtml({ ...prize, spark: { ...prize.spark, grown: true } }, box.nest)), '100 XP za výhru dnes 100 ze 150 XP Odvaha roste Malá');
    const loss = Ui.prizeHtml({ result: 'loss', xp: 10, had: 100, now: 110, cap: 150, trial: false, spark: null }, box.nest);
    assert.equal(plain(loss), '10 XP za dohrání dnes 110 ze 150 XP', 'bez mladého tvora doma jen XP');
    const full = Ui.prizeHtml({ result: 'win', xp: 0, had: 150, now: 150, cap: 150, trial: false, spark: null }, box.nest);
    assert.equal(plain(full), 'Dnes už máš 150 XP z duelů Další XP získáš zítra');
    assert.doesNotMatch(full, /data-prize-bar/);
    assert.match(plain(Ui.prizeHtml({ ...prize, trial: true }, box.nest)), /^Zkouška, nic se nepřičte 100 XP/);
    assert.equal(Ui.prizeHtml(null, box.nest), '', 'vzdaná hra pás nemá');
    assert.equal(Ui.speech(prize), ' 100 XP za výhru.');
    assert.equal(Ui.speech(null), '');
    for (const h of [html, loss, full]) assert.doesNotMatch(h, / style="|undefined|NaN|null|…|\.\.\./);
});

test('před hrou a po návratu: kolik dá výhra, kolik dnes zbývá, věta o pozdě vyplacené odměně', () => {
    const at = (left, open = true) => ({ open, left: () => left });
    assert.equal(plain(Ui.todayHtml(at(150))), 'Prohra dá 10 XP. Dnes můžeš získat ještě 150 XP.');
    assert.equal(plain(Ui.todayHtml(at(5))), 'Prohra dá 5 XP. Dnes můžeš získat ještě 5 XP.');
    assert.equal(plain(Ui.todayHtml(at(0))), 'Dnes už máš 150 XP z duelů. Další XP získáš zítra.');
    assert.equal(plain(Ui.todayHtml(at(150, false))), 'Zkouška, nic se nepřičte. Prohra dá 10 XP. Dnes můžeš získat ještě 150 XP.');
    assert.equal(plain(Ui.badge(50)), 'výhra 50 XP');
    assert.equal(Ui.badge(0) + Ui.winLine(0), '', 'po stropu bez čísla');
    assert.equal(Ui.lateText({ result: 'win', xp: 50, trial: false }), 'Vyhraný duel ti dal 50 XP.');
    assert.equal(Ui.lateText({ result: 'loss', xp: 0, trial: false }), 'Dnes už máš 150 XP z duelů.');
    assert.equal(Ui.lateText(null) + Ui.lateText({ result: 'win', xp: 50, trial: true }), '');
});

test('uložená hra: nevyplacená odměna přežije jen platná a jen stejnému účtu', () => {
    const due = { id: 'a|super', foe: 'super', result: 'win', day: VCERA };
    const raw = { v: Duel.SAVE_V, uid: 'u1', prep: null, game: null, due };
    assert.deepEqual(Duel.parseSave(raw, 'u1').due, due);
    assert.ok(!Duel.parseSave(raw, 'u2').due, 'jiný účet');
    assert.ok(!Duel.parseSave({ ...raw, due: { ...due, foe: 'nikdo' } }, 'u1').due);
    assert.ok(!('due' in Duel.parseSave({ ...raw, due: undefined }, 'u1')));
});

test('účet: dnešní XP z duelů mají obě zařízení společné, výhry se sečtou jednou, zavřený duel do účtu nic nepřidá', () => {
    const device = () => { let n = 0; return () => `zarizeni${++n}`; };
    const run = (state, remote, meta, id) => BonusSync.sync({ local: { duel: BonusSync.duelState(state) }, remote, meta, user: 'u', now: 1000, newDevice: () => id, today: DNES });
    const a = run({ day: DNES, xp: 110, paid: ['1'], wins: { super: 1 } }, null, null, 'telefon1');
    assert.deepEqual(a.doc.duel, { day: DNES, xp: 110 });
    const b = run({ day: DNES, xp: 20, paid: ['2'], wins: { oriska: 1 } }, a.doc, null, 'telefon2');
    assert.deepEqual(b.local.duel, { day: DNES, xp: 110, paid: ['2'], wins: { oriska: 1, super: 1 } });
    const again = run(b.local.duel, b.doc, b.meta, 'x');
    assert.deepEqual([again.local.duel.wins, again.upload], [{ oriska: 1, super: 1 }, false], 'podruhé se nic nepřičte');
    const next = run({ day: ZITRA, xp: 10, paid: [], wins: {} }, b.doc, null, 'telefon3');
    assert.deepEqual(next.doc.duel, { day: ZITRA, xp: 10 }, 'pozdější den vyhrává');
    // Zavřený duel: část v dokumentu není, cizí z novější verze aplikace zůstane
    assert.ok(!('duel' in BonusSync.sync({ local: { duel: null }, remote: null, user: 'u', newDevice: () => 'telefon1', today: DNES }).doc));
    assert.ok(!('duel' in BonusSync.sync({ local: { duel: BonusSync.duelState(null) }, remote: null, user: 'u', newDevice: () => 'telefon1', today: DNES }).doc), 'prázdný stav se nezapisuje');
    assert.deepEqual(BonusSync.sync({ local: { duel: null }, remote: a.doc, user: 'u', newDevice: () => 'telefon2', today: DNES }).doc.duel, a.doc.duel);
    assert.deepEqual(BonusSync.duelState({ day: DNES, xp: 5, paid: [1, 'a'], wins: { super: 'x', oriska: 2 } }), { day: DNES, xp: 5, paid: ['a'], wins: { oriska: 2 } });
    assert.deepEqual(BonusSync.duelState(null), Odmeny.parse(null), 'prázdný stav je v obou modulech stejný');
});

// Dvě zařízení jednoho účtu v jeden den (85.39). XP se s účtem slučují jako větší z obou čísel (syncProgress v app.js), dnešní strop
// a výhry přes BonusSync. Skutečné funkce, jen server je objekt v paměti
const twoDevices = () => {
    const server = { xp: 1000, doc: null };
    const device = (name) => {
        const d = { xp: 1000, duel: null, meta: null };
        d.syncXp = () => { d.xp = server.xp = Math.max(d.xp, server.xp); };
        d.syncCap = () => {
            const out = BonusSync.sync({ local: { duel: BonusSync.duelState(d.duel) }, remote: server.doc, meta: d.meta, user: 'u', now: 1000, newDevice: () => `zarizeni${name}`, today: DNES });
            d.duel = out.local.duel; d.meta = out.meta;
            if (out.upload) server.doc = JSON.parse(JSON.stringify(out.doc));
        };
        d.sync = () => { d.syncXp(); d.syncCap(); };
        d.play = (id, foe = 'bystrozor') => { const paid = Odmeny.pay(d.duel, { id, foe, result: 'win', day: DNES }, DNES); d.duel = paid.state; d.xp += paid.prize.xp; };
        return d;
    };
    return { server, a: device('a1'), b: device('b1') };
};
test('dvě zařízení: strop 150 XP platí dohromady a XP se nikdy nepřičtou dvakrát', () => {
    // Střídavě s připojením
    const on = twoDevices();
    for (let i = 0; i < 3; i++) for (const d of [on.a, on.b]) { d.sync(); d.play(`${i}`); d.sync(); }
    assert.equal(on.server.xp, 1000 + Odmeny.DAILY_CAP);
    // Obě celý den bez sítě: nesečtou se, v účtu zůstane větší číslo (stejně jako XP z ostatních her)
    const off = twoDevices();
    for (const d of [off.a, off.b]) { d.play('1'); d.play('2'); }
    for (const d of [off.a, off.b, off.a]) d.sync();
    assert.deepEqual([off.server.xp, off.a.xp, off.b.xp], [1150, 1150, 1150]);
    assert.deepEqual([off.a.duel.xp, off.a.duel.wins, off.b.duel.wins], [Odmeny.DAILY_CAP, { bystrozor: 4 }, { bystrozor: 4 }], 'výhry se sečtou, strop zůstane');
    // Známá mezera: XP jdou do účtu hned, strop nejvýš jednou za 20 s. Kdo dohraje na obou zařízeních v té chvíli, dostane nejvýš dvojnásobek
    const race = twoDevices();
    race.a.play('1'); race.a.play('2'); race.a.syncXp(); race.b.syncXp(); race.b.play('3'); race.b.play('4');
    for (const d of [race.b, race.a, race.b]) d.sync();
    assert.equal(race.server.xp, 1000 + 2 * Odmeny.DAILY_CAP);
});

test('proti lidem: odměna přijde jednou, i když se odpověď serveru ztratí nebo hráč aplikaci zavře', async () => {
    // Server potvrdí každou hru jen jednou. phone = telefon, který si pamatuje jen to, co je v zařízení (disk)
    const server = { claimed: new Set(), lose: 0, status: 0 };
    const disk = { duel: null, owed: {}, xp: 0 };
    const tick = () => new Promise(go => setImmediate(go));
    const phone = (day = DNES, store = disk) => {
        const late = [];
        const odmeny = Odmeny.create({ open: true, today: () => day, nestState: () => null, read: () => store.duel, write: (v) => { store.duel = v; }, courage: () => {}, award: (xp) => { store.xp += xp; } });
        const claims = Odmeny.createClaims({
            odmeny, read: () => store.owed, write: (v) => { store.owed = JSON.parse(JSON.stringify(v)); }, late: (prize) => late.push(Ui.lateText(prize)),
            rpc: async (id) => {
                if (server.status) throw Object.assign(new Error('chyba'), { kod: 'server', status: server.status });
                const fresh = !server.claimed.has(id);
                server.claimed.add(id);
                if (server.lose) { server.lose -= 1; throw Object.assign(new Error('síť'), { kod: 'server', status: 0 }); }
                return { vysledek: 'win', pocita: true, xp: 100, claimed_now: fresh };
            }
        });
        return { claims, late };
    };
    // Obyčejný konec hry: odměna v okně výsledku, zápis zmizí a podruhé nic
    let p = phone();
    assert.equal((await p.claims.claim('h1', 'win')).claimed_now, true);
    assert.equal(p.claims.reward('h1', 'win').xp, 100);
    p.claims.payLate([]);
    await tick();
    assert.deepEqual([disk.xp, disk.owed, p.late], [100, {}, []]);
    // Odpověď se ztratila: server hru potvrdil a do seznamu odměn ji už nedá. Telefon ji vyplatí podle svého zápisu
    disk.duel = null; disk.xp = 0;
    server.lose = 1;
    p = phone();
    await assert.rejects(p.claims.claim('h2', 'win'));
    assert.deepEqual(Object.keys(disk.owed), ['h2']);
    p.claims.payLate([]);
    await tick();
    assert.deepEqual([disk.xp, disk.owed, p.late], [100, {}, ['Vyhraný duel ti dal 100 XP.']]);
    p.claims.payLate([]);
    await tick();
    assert.equal(disk.xp, 100);
    // Aplikace zavřená během poslední animace: server odpověděl, okno výsledku už nebylo. Příště se vyplatí jednou
    disk.duel = null; disk.xp = 0;
    await phone().claims.claim('h3', 'win');
    p = phone(ZITRA);
    p.claims.payLate([]);
    p.claims.payLate([]);
    await tick();
    assert.deepEqual([disk.xp, disk.owed, p.late], [100, {}, ['Vyhraný duel ti dal 100 XP.']]);
    assert.equal(disk.duel.day, DNES, 'počítá se do dne, kdy hra skončila');
    // Hra, u které telefon konec neviděl vůbec: řekne o ní server. Bez odměny (nepočítá se) se nic neukládá
    disk.duel = null; disk.xp = 0;
    p = phone();
    p.claims.payLate([{ hra: 'h4', vysledek: 'loss', pocita: true, xp: 10 }, { hra: 'h5', vysledek: 'win', pocita: false, xp: 0 }]);
    await tick();
    assert.deepEqual([disk.xp, server.claimed.has('h5')], [10, false]);
    // Potvrzení kvůli lize bez XP nic nezapíše, hru jiného účtu telefon zapomene
    await p.claims.claim('h6', '');
    assert.deepEqual(disk.owed, {});
    server.status = 403;
    await assert.rejects(p.claims.claim('h7', 'win'));
    await tick();
    assert.deepEqual(disk.owed, {});
    // Bez sítě zápis čeká
    server.status = 500;
    await assert.rejects(p.claims.claim('h8', 'win'));
    await tick();
    assert.deepEqual(Object.keys(Odmeny.owedOf(disk.owed)), ['h8']);
    assert.deepEqual(Odmeny.owedOf({ a: { id: 'b', foe: 'clovek', result: 'win', day: DNES }, c: null, d: { id: 'd', foe: 'x', result: 'win', day: DNES } }), {});
});

test('odměna z minulého dne nad strop neříká, že je plný dnešek', () => {
    const full = { day: VCERA, xp: Odmeny.DAILY_CAP, paid: [], wins: {} };
    const { prize } = Odmeny.pay(full, game('stará', 'bystrozor', 'win', VCERA), DNES);
    assert.deepEqual([prize.xp, prize.past], [0, true]);
    assert.equal(Ui.lateText({ ...prize, trial: false }), 'Za duel z minulého dne už XP nejsou, za jeden den jde z duelů získat nejvýš 150 XP.');
    assert.equal(Odmeny.pay({ ...full, day: DNES }, game('dnešní', 'bystrozor', 'win'), DNES).prize.past, undefined);
});
