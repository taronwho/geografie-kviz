// Postup podle účtu (postup-ucty.js, oddíl 113): výměna účtů bez ztráty. Pád po každém zápisu, plné úložiště, dvě karty, jeden účet beze
// změny, přechod ze starší verze a zpět, smazání účtu a náhodná zkouška, která po každém kroku porovná každý účet s tím, co má mít
const test = require('node:test');
const assert = require('node:assert/strict');
const Klice = require('../postup-klice.js');
const Ucty = require('../postup-ucty.js');

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', C = '33333333-3333-4333-8333-333333333333';
const { SWAP, OWNER, BUNDLE } = Klice;

// Úložiště prohlížeče. limit = kolik znaků se vejde, dieAt = po kolika zápisech se aplikace zavře (další zápisy už se nestanou),
// between(n) = co se stane před n-tou operací (jiná karta)
class Box {
    constructor(init = {}) { this.map = new Map(Object.entries(init)); this.writes = 0; this.ops = 0; this.limit = Infinity; this.dieAt = Infinity; this.between = null; }
    get length() { return this.map.size; }
    key(i) { return [...this.map.keys()][i] ?? null; }
    step() { this.ops++; if (this.between) { const run = this.between; this.between = null; if (run(this.ops) !== true) this.between = run; } }
    getItem(key) { this.step(); return this.map.has(key) ? this.map.get(key) : null; }
    setItem(key, value) {
        this.step();
        if (this.writes >= this.dieAt) return;
        const size = [...this.map].reduce((sum, [k, v]) => sum + (k === key ? 0 : k.length + v.length), key.length + String(value).length);
        if (size > this.limit) throw new Error('QuotaExceededError');
        this.writes++;
        this.map.set(key, String(value));
    }
    removeItem(key) { this.step(); if (this.writes >= this.dieAt) return; this.writes++; this.map.delete(key); }
    clone() { return new Box(Object.fromEntries(this.map)); }
    dump() { return Object.fromEntries([...this.map].sort(([a], [b]) => (a < b ? -1 : 1))); }
}
const auth = (box, id) => (id ? box.map.set('mudrlant.auth', JSON.stringify({ user: { id } })) : box.map.delete('mudrlant.auth'));
const authOf = (box) => { const raw = box.map.get('mudrlant.auth'); return raw ? JSON.parse(raw).user.id : ''; };
const tabOf = (box, more = {}) => { const tab = Ucty.create({ storage: () => box, uid: () => authOf(box), reload: () => { tab.reloads = (tab.reloads || 0) + 1; }, ...more }); return tab; };
const open = (box, more) => { const tab = tabOf(box, more); tab.start(); return tab; };
// Postup hráče: každý střídaný klíč, i s hodnotou, kterou by JSON nevrátil stejně, a s chybějícím klíčem
const life = (who, n = 1) => {
    const out = {};
    SWAP.forEach((key, i) => { if ((i + n) % 9 !== 0) out[key] = JSON.stringify({ who, key, n, pad: 'x'.repeat((i * 7 + n * 13) % 60) }); });
    out['mudrlant.progress'] = JSON.stringify({ xp: 100 * n, badges: { [who]: '2026-12-01' }, counters: { answered: 10 * n } });
    out['mudrlant.settings'] = `{ "tier": "all",  "who": "${who}" }`;
    out['mudrlant.stats'] = JSON.stringify({ daily: { zemepis: { [`2026-12-0${n}`]: 1 } }, who });
    out['mudrlant.bonussync'] = JSON.stringify({ v: 1, user: who, device: 'abcdefgh' });
    return out;
};
const plain = (values) => { const out = { ...values }; if (out['mudrlant.progress']) { const { u, ...rest } = JSON.parse(out['mudrlant.progress']); out['mudrlant.progress'] = JSON.stringify(rest); } return out; };
// Co má účet id v telefonu právě teď (na řadě v klíčích, jinak v balíčku)
const has = (box, id) => {
    const tab = open(box.clone(), { uid: () => '' });
    if (tab.owner() === id) return plain(Object.fromEntries(SWAP.map(key => [key, tab.read(key)]).filter(([, raw]) => raw !== null)));
    const bundle = tab.bundleOf(id);
    return bundle ? plain(Object.fromEntries(SWAP.map(key => [key, Ucty.unpack(bundle, key)]).filter(([, raw]) => raw !== null))) : null;
};
const sorted = (values) => values && Object.fromEntries(Object.entries(values).sort(([a], [b]) => (a < b ? -1 : 1)));
const same = (box, id, values, label) => assert.deepEqual(sorted(has(box, id)), sorted(plain(values)), label);
const phoneOf = (id, values, more = {}) => { const box = new Box({ ...values, 'mudrlant.sound': '1', ...more }); auth(box, id); return box; };
// Telefon, kde A i B mají svoje a na řadě je A
const both = () => {
    const box = phoneOf(A, life(A, 1));
    open(box); auth(box, B); open(box);
    for (const key of SWAP) box.map.delete(key);
    for (const [key, raw] of Object.entries(life(B, 2))) box.map.set(key, raw);
    open(box); auth(box, A); open(box);
    same(box, A, life(A, 1)); same(box, B, life(B, 2));
    return box;
};

test('Telefon s jedním účtem: po aktualizaci přibude jen záznam majitele, nic jiného se nezmění', () => {
    for (const more of [{}, { 'mudrlant.hnizdoUcet': JSON.stringify({ v: 1, uid: A, met: [A], one: [A] }), 'mudrlant.bets': JSON.stringify({ users: { [A]: { won: 5 } } }) }]) {
        const box = phoneOf(A, life(A), more);
        const before = box.dump();
        for (let i = 0; i < 3; i++) {
            const tab = open(box);
            assert.equal(tab.owner(), A);
            assert.equal(tab.check(), false);
            assert.equal(tab.reloads, undefined);
        }
        const { [OWNER]: owner, ...after } = box.dump();
        assert.deepEqual(after, before);
        assert.equal(JSON.parse(owner).uid, A);
        // Odhlášení, hraní dál a návrat téhož účtu
        const tab = open(box);
        auth(box, ''); assert.equal(tab.check(), false);
        const out = open(box);
        assert.equal(out.owner(), A);
        out.write('mudrlant.week', '{"x":1}');
        auth(box, A);
        assert.equal(out.check(), false);
        same(box, A, { ...life(A), 'mudrlant.week': '{"x":1}' });
        assert.deepEqual(tab.sign({ xp: 1 }), { xp: 1 }, 'podpis se přidává, jen když je účtů víc');
    }
});
test('Hraní bez účtu: první přihlášení si všechno vezme bez načítání, i offline a hned v téže kartě', () => {
    const box = phoneOf('', life('host'));
    box.map.delete('mudrlant.bonussync');
    const values = Object.fromEntries(SWAP.filter(key => box.map.has(key)).map(key => [key, box.map.get(key)]));
    const tab = open(box);
    assert.equal(box.map.has(OWNER), false, 'bez účtu se nic nezapisuje');
    assert.equal(tab.owner(), '');
    assert.equal(tab.mine(A), false, 'dokud si ho přihlášený nevezme (check), nic se neposílá');
    auth(box, A);
    assert.equal(tab.check(), false);
    assert.equal(tab.owner(), A);
    same(box, A, values);
    assert.equal(tab.mine(A), true);
    assert.equal(tab.mine(B), false);
});
test('A → B → A: B začne od nuly, A má po návratu všechno znak po znaku, jen klíče postupu', () => {
    const box = phoneOf(A, life(A));
    const tab = open(box);
    auth(box, B);
    assert.equal(tab.mine(B), false, 'než se aplikace načte znovu, nic se pod B neodešle');
    assert.equal(tab.check(), true);
    assert.equal(tab.check(), true);
    assert.equal(tab.reloads, 1);
    const next = open(box);
    assert.equal(next.owner(), B);
    assert.equal(next.mine(B), true);
    const { u, ...progress } = JSON.parse(next.read('mudrlant.progress'));
    assert.deepEqual(progress, { xp: 0, badges: {}, counters: {}, fresh: true });
    assert.equal(u, B);
    assert.equal(next.read('mudrlant.settings'), null);
    assert.equal(box.map.get('mudrlant.sound'), '1');
    next.write('mudrlant.week', '{"b":1}');
    auth(box, '');
    assert.equal(open(box).owner(), B, 'odhlášení nic nemění');
    auth(box, A);
    open(box);
    same(box, A, life(A));
    assert.equal(JSON.parse(has(box, B)['mudrlant.week']).b, 1);
    assert.deepEqual(open(box).bundles(), [B], 'účet na řadě balíček nemá');
});

test('Pád po každém zápisu: ať po něm přijde kdokoli, oba mají svoje', () => {
    const total = (() => { const box = both(); auth(box, B); box.writes = 0; open(box); return box.writes; })();
    assert.ok(total > 30, `zápisů ${total}`);
    for (let at = 0; at <= total; at++) for (const then of [A, B, '']) {
        const box = both();
        auth(box, B);
        box.writes = 0; box.dieAt = at;
        open(box);
        box.dieAt = Infinity;
        auth(box, then);
        const tab = open(box);
        const label = `pád po ${at}, potom ${then.slice(0, 1) || 'nikdo'}`;
        if (then) assert.equal(tab.owner(), then, label);
        same(box, A, life(A, 1), label); same(box, B, life(B, 2), label);
        for (const id of [A, B]) { auth(box, id); assert.equal(open(box).owner(), id, label); same(box, A, life(A, 1), label); same(box, B, life(B, 2), label); }
    }
});
test('Pád při prvním příchodu nového účtu a při přechodu ze starší verze', () => {
    const old = () => phoneOf(B, life(A), { 'mudrlant.hnizdoUcet': JSON.stringify({ v: 1, uid: A, met: [A, C], one: [] }), 'mudrlant.conquestPaid': JSON.stringify({ [C]: ['g1'] }) });
    const total = (() => { const box = old(); open(box); return box.writes; })();
    for (let at = 0; at <= total; at++) {
        const box = old();
        box.dieAt = at; open(box); box.dieAt = Infinity;
        const tab = open(box);
        assert.equal(tab.owner(), B, `pád po ${at}`);
        same(box, A, life(A), `pád po ${at}`);
        assert.equal(JSON.parse(has(box, B)['mudrlant.progress']).xp, 0);
        assert.equal(JSON.parse(has(box, C)['mudrlant.stats']).who, A, 'známý účet dostal kopii');
    }
});
test('Plné úložiště: výměna se nestane, na řadě zůstane předchozí účet a nic nezmizí. Po uvolnění místa se povede', () => {
    const size = (box) => [...box.map].reduce((sum, [k, v]) => sum + k.length + v.length, 0);
    const start = both();
    let failed = 0;
    for (let room = 0; room < 9000; room += 37) {
        const box = both();
        auth(box, B);
        box.limit = size(box) + room;
        const tab = open(box);
        if (tab.stuck()) {
            failed++;
            assert.equal(tab.owner(), A, `místo ${room}`);
            assert.equal(tab.mine(B), false);
            assert.equal(tab.check(), false, 'nezacyklí se');
            for (const [key, raw] of Object.entries(life(A, 1))) assert.equal(plain({ [key]: tab.read(key) })[key], plain({ [key]: raw })[key]);
        } else assert.equal(tab.owner(), B, `místo ${room}`);
        same(box, A, life(A, 1), `místo ${room}`); same(box, B, life(B, 2), `místo ${room}`);
        box.limit = Infinity;
        assert.equal(open(box).owner(), B);
        same(box, A, life(A, 1), `místo ${room}`); same(box, B, life(B, 2), `místo ${room}`);
    }
    assert.ok(failed > 20, `nevešlo se ${failed}×`);
    assert.ok(start);
});
test('Plné úložiště: mezipaměť, která se stáhne znovu, uvolní místo', () => {
    const box = both();
    box.map.set('mudrlant.answerStats.topic.zemepis', 'x'.repeat(20000));
    box.map.set('mudrlant.wiki', 'x'.repeat(20000));
    box.limit = [...box.map].reduce((sum, [k, v]) => sum + k.length + v.length, 0) + 10;
    auth(box, B);
    const tab = open(box);
    assert.equal(tab.stuck(), false);
    assert.equal(tab.owner(), B);
    same(box, A, life(A, 1)); same(box, B, life(B, 2));
});

test('Skoro plné úložiště, záznam majitele se nevejde: postup A se pod účtem B neodešle, A posílá dál', () => {
    const base = () => phoneOf(A, life(A));
    const sizeOf = (box) => [...box.map].reduce((sum, [key, raw]) => sum + key.length + raw.length, 0);
    let missing = 0;
    for (const early of [true, false]) for (let free = 0; free <= 2400; free += 40) {
        const box = base(), label = `volno ${free}, B se přihlásil ${early ? 'před startem' : 'za běhu'}`;
        box.limit = sizeOf(box) + free;
        let tab = open(box);
        assert.deepEqual([tab.mine(A), tab.mine(B), tab.stuck(), tab.owner()], [true, false, false, A], label);
        if (!box.map.has(OWNER)) missing++;
        auth(box, B);
        if (early || tab.check()) tab = open(box);
        assert.equal(tab.mine(B), tab.owner() === B && !tab.stuck(), label);
        if (tab.owner() === B) same(box, A, life(A), label); else assert.deepEqual([tab.stuck(), tab.check(), has(box, A)['mudrlant.stats']], [true, false, life(A)['mudrlant.stats']], label);
    }
    assert.ok(missing > 10, 'zkouška pokrývá i stav bez záznamu');
});
test('Majitele nejde určit (hrálo se bez účtu a záznam se nevejde): neposílá se nic, prázdný telefon a zakázané úložiště běží dál', () => {
    const guest = life('host');
    delete guest['mudrlant.bonussync'];
    const box = phoneOf('', guest);
    const running = open(box);
    box.limit = [...box.map].reduce((sum, [key, raw]) => sum + key.length + raw.length, 0) + 100;
    for (const id of [A, B]) {
        auth(box, id);
        assert.equal(running.check(), false);
        assert.deepEqual([running.mine(id), open(box).mine(id), open(box).stuck(), box.map.has(OWNER)], [false, false, true, false]);
        assert.deepEqual(Object.keys(guest).filter(key => box.map.get(key) !== guest[key]), []);
    }
    box.limit = Infinity;
    const later = open(box);
    assert.deepEqual([later.mine(B), later.stuck(), later.owner()], [true, false, B]);
    const empty = new Box({ 'mudrlant.sound': '1' });
    auth(empty, A); empty.limit = 0;
    assert.deepEqual([open(empty).mine(A), open(empty).stuck()], [true, false]);
    const denied = Ucty.create({ storage: () => { throw new Error('SecurityError'); }, uid: () => A });
    denied.start();
    assert.deepEqual([denied.mine(A), denied.stuck()], [true, false]);
});
test('Ztracený záznam majitele: pozná se podle podpisu postupu a nic se nesmíchá ani nesečte', () => {
    for (const id of [A, B]) {
        const box = both();
        for (const raw of [null, '{bad', '{}', '{"v":1,"uid":""}']) {
            const torn = box.clone();
            if (raw === null) torn.map.delete(OWNER); else torn.map.set(OWNER, raw);
            auth(torn, id);
            assert.equal(tabOf(torn).mine(B), false, raw);
            assert.equal(open(torn).owner(), id, raw);
            same(torn, A, life(A, 1)); same(torn, B, life(B, 2));
        }
    }
    // V telefonu i v balíčku leží postup téhož účtu, přerušeno po každém zápisu
    const lost = () => { const box = both(); box.map.set(`${BUNDLE}${A}.0`, JSON.stringify({ v: 1, keys: SWAP, data: { 'mudrlant.progress': { xp: 70, badges: { x: '2026-01-01' }, counters: { answered: 12 }, u: A } }, raw: {} })); box.map.delete(OWNER); auth(box, B); return box; };
    const total = (() => { const box = lost(); box.writes = 0; open(box); return box.writes; })();
    for (let at = 0; at <= total; at++) {
        const box = lost();
        assert.deepEqual([tabOf(box).mine(A), tabOf(box).mine(B)], [false, false]);
        box.writes = 0; box.dieAt = at || Infinity; open(box); box.dieAt = Infinity;
        assert.equal(open(box).owner(), B);
        same(box, B, life(B, 2), `po ${at}`);
        assert.deepEqual(JSON.parse(has(box, A)['mudrlant.progress']), { xp: 100, badges: { x: '2026-01-01', [A]: '2026-12-01' }, counters: { answered: 12, lastDay: '' } }, `po ${at}`);
    }
});
test('Nečitelný balíček účtu: host se přihlásí, aplikace se spustí a jeho postup zůstane', () => {
    for (const raw of ['null', '1', '"x"', '[]', '{"v":1,"keys":["mudr', '']) {
        const box = phoneOf('', { 'mudrlant.progress': JSON.stringify({ xp: 30, badges: {}, counters: { answered: 2 } }) }, { [`${BUNDLE}${B}.3`]: raw });
        auth(box, B);
        for (let i = 0; i < 2; i++) { const tab = open(box); assert.deepEqual([tab.owner(), tab.mine(B), JSON.parse(tab.read('mudrlant.progress')).xp], [B, true, 30], raw); }
    }
});
test('Chyba při přípravě postupu: nic se neodešle, nesmaže ani nevystřídá, příště se to zkusí znovu', () => {
    const box = both();
    auth(box, B);
    const before = box.dump();
    const tab = tabOf(box, { settle: () => { throw new Error('poškozená data'); } });
    assert.throws(() => tab.start(), /poškozená data/);
    tab.halt();
    assert.deepEqual([tab.halted(), tab.mine(A), tab.mine(B), tab.check(), tab.owner()], [true, false, false, false, A]);
    assert.deepEqual(box.dump(), before);
    // Co hráč mezitím nahraje, zůstane v telefonu tomu, čí postup ukazuje
    assert.equal(tab.write('mudrlant.progress', JSON.stringify(tab.sign({ xp: 150, badges: {}, counters: {} }))), true);
    assert.equal(open(box).owner(), B);
    same(box, B, life(B, 2));
    assert.equal(JSON.parse(has(box, A)['mudrlant.progress']).xp, 150);
});
test('Dvě karty: stará karta píše i čte dál postup svého účtu a načte se znovu', () => {
    const box = both();
    const stale = open(box);
    auth(box, B);
    const fresh = open(box);
    assert.equal(fresh.owner(), B);
    assert.equal(stale.mine(A), false); assert.equal(stale.mine(B), false);
    assert.equal(stale.read('mudrlant.settings'), life(A, 1)['mudrlant.settings']);
    assert.equal(stale.write('mudrlant.progress', JSON.stringify(stale.sign({ xp: 777, badges: {}, counters: {} }))), true);
    assert.equal(stale.write('mudrlant.prestige', null), true);
    assert.equal(stale.write('mudrlant.settings', '{ "tier":"mezery" }'), true);
    stale.write('mudrlant.sound', '0');
    assert.equal(box.map.get('mudrlant.sound'), '0', 'klíč telefonu píše rovnou');
    same(box, B, life(B, 2));
    assert.equal(stale.check(), true);
    const { 'mudrlant.prestige': gone, ...rest } = life(A, 1);
    same(box, A, { ...rest, 'mudrlant.progress': '{"xp":777,"badges":{},"counters":{}}', 'mudrlant.settings': '{ "tier":"mezery" }' });
    // Účet se mezitím vrátil na řadu: stará karta zase píše rovnou, ale načte se znovu
    const late = open(box);
    auth(box, A); open(box); auth(box, B); open(box);
    late.write('mudrlant.week', '{"z":1}');
    assert.equal(box.map.get('mudrlant.week'), '{"z":1}');
    assert.equal(late.check(), false);
});
test('Dvě karty střídají ve stejnou chvíli, druhá vpadne před kteroukoli operaci první', () => {
    const total = (() => { const box = both(); auth(box, B); box.ops = 0; open(box); return box.ops; })();
    // (přihlášení mají karty společné, takže obě střídají na stejný účet)
    for (let at = 1; at <= total; at++) {
        const box = both();
        auth(box, B);
        box.ops = 0;
        box.between = (n) => { if (n < at) return false; const other = tabOf(box); other.start(); return true; };
        open(box);
        const label = `před operací ${at}`;
        same(box, A, life(A, 1), label); same(box, B, life(B, 2), label);
        open(box);
        same(box, A, life(A, 1), label); same(box, B, life(B, 2), label);
    }
});
test('Smazaný účet v jiné kartě: stará karta už nic nezapíše', () => {
    const box = phoneOf(A, life(A));
    const [one, two] = [open(box), open(box)];
    two.wipe(A); auth(box, '');
    assert.equal(one.write('mudrlant.progress', '{"xp":5}'), false);
    assert.equal(one.read('mudrlant.progress'), null);
    assert.equal(two.write('mudrlant.progress', '{"xp":5}'), false);
    assert.equal(one.check(), true);
    assert.equal(box.map.has('mudrlant.progress'), false);
});

test('Přechod: kdo byl na telefonu naposledy, má všechno, další známý účet kopii', () => {
    const more = { 'mudrlant.hnizdoUcet': JSON.stringify({ v: 1, uid: A, met: [B, A], one: [] }), 'mudrlant.bonusUcty': JSON.stringify({ [C]: { d: 'x' }, [B]: { d: 'y' }, to: C }) };
    const box = phoneOf(A, life(A, 3), more);
    const tab = open(box);
    assert.deepEqual(tab.bundles().sort(), [B, C]);
    same(box, A, life(A, 3));
    // Co A nahraje po přechodu, už v kopii není
    tab.write('mudrlant.stats', '{"daily":{"film":{"2026-12-24":1}}}');
    auth(box, B);
    const next = open(box);
    assert.equal(JSON.parse(next.read('mudrlant.stats')).who, A);
    assert.deepEqual(JSON.parse(next.read('mudrlant.progress')), { xp: 0, badges: {}, counters: { answered: 30 }, fresh: true, u: B });
    assert.equal(next.read('mudrlant.bonussync'), null);
    // Přihlášený je při přechodu někdo jiný, než kdo hrál naposledy
    const other = phoneOf(B, life(A, 3), more);
    assert.equal(open(other).owner(), B);
    same(other, A, life(A, 3));
    // Kopie se nevejde: A to nepozná, B a C začnou tím, co mají na serveru, ani později nedostanou nic, co nahrál A sám
    const full = phoneOf(A, life(A, 3), more);
    full.limit = [...full.map].reduce((sum, [k, v]) => sum + k.length + v.length, 0) + 1600;
    const small = open(full);
    assert.deepEqual([small.owner(), small.bundles(), small.stuck()], [A, [], false]);
    same(full, A, life(A, 3));
    full.limit = Infinity;
    assert.deepEqual(open(full).bundles(), []);
    for (const id of [B, C]) { auth(full, id); const now = open(full); assert.deepEqual([now.owner(), now.read('mudrlant.stats'), JSON.parse(now.read('mudrlant.progress')).fresh], [id, null, true]); }
    same(full, A, life(A, 3));
});
test('Přechod: každý, kdo se tu kdy přihlásil, dostane kopii z okamžiku oddělení, ať se vrátí kdykoli. Kdo tu nebyl, začíná od nuly', () => {
    const traces = [{ tourXpClaim: { [B]: 1 } }, { conquestPaid: { [B]: [] } }, { bets: { users: { [B]: {} } } }, { duelUcty: { [B]: {} } }, { reports: [{ user: B }] }, { pendingSnapshots: { s: { owner: B } } },
        { boss: { who: A, claims: { [B]: 'w' } } }, { boss: { weeks: { w: { attempts: [{ owner: 'host' }, { owner: B }] } } } }, { chain: { attempt: { owner: B } } }, { openChallenges: [{ code: 'X', owner: B }] },
        { nickAsked: [B] }, { avatarAsked: [A, B] }, { giftSeen: { [B]: ['d1'] } }, { pushOffer: { [B]: { n: 1 }, host: 1 } }, { hnizdoUcet: { uid: A, met: [A, B] } }, { profileSnapshot: { id: B } }];
    const real = Date.now, DAY = 86400000;
    try {
        for (const trace of traces) {
            const seed = Object.fromEntries(Object.entries(trace).map(([name, value]) => [`mudrlant.${name}`, JSON.stringify(value)]));
            const life3 = { ...life(A, 3), ...Object.fromEntries(Object.entries(seed).filter(([key]) => SWAP.includes(key))) };
            const start = () => { const box = phoneOf(A, life3, seed); assert.deepEqual(open(box).bundles(), [B], JSON.stringify(trace)); return box; };
            Date.now = real;
            const at = has(start(), B);
            // Datum v telefonu při aktualizaci (i špatné, rok 2020 a 2030) a den, kdy se B vrátí, na kopii nic nemění
            for (const shift of [0, -2200, 1200]) for (const days of [1, 30, 61]) {
                Date.now = () => real() + shift * DAY;
                const box = start();
                const tab = open(box);
                Date.now = () => real() + days * DAY;
                tab.write('mudrlant.stats', '{"who":"jen A"}');
                tab.write('mudrlant.modes', '{"blitzBest":99}');
                auth(box, B);
                const back = open(box);
                assert.deepEqual([back.owner(), back.stuck()], [B, false]);
                same(box, B, at, `${JSON.stringify(trace)} posun ${shift}, za ${days} dní`);
                // C začíná od nuly
                auth(box, C);
                assert.equal(open(box).read('mudrlant.stats'), null);
                assert.equal(JSON.parse(has(box, A)['mudrlant.stats']).who, 'jen A');
            }
        }
    } finally { Date.now = real; }
});
test('Kopie zůstane z okamžiku oddělení, i když mezitím hraje nový účet nebo se první smaže', () => {
    const D = '44444444-4444-4444-8444-444444444444';
    const box = phoneOf(A, life(A, 3), { 'mudrlant.nickAsked': JSON.stringify([A, B, C]) });
    open(box);
    auth(box, D);
    open(box).write('mudrlant.stats', '{"who":"d"}');
    auth(box, B);
    assert.equal(JSON.parse(open(box).read('mudrlant.stats')).who, A);
    auth(box, A); open(box).wipe(A);
    auth(box, D); assert.equal(JSON.parse(open(box).read('mudrlant.stats')).who, 'd');
    auth(box, C); assert.equal(JSON.parse(open(box).read('mudrlant.stats')).who, A);
});
test('Mnoho účtů na telefonu: kopie nezaplní úložiště, přednost mají účty se stopou po hře, při nedostatku místa jdou pryč od konce a vlastní hraní nikdy', () => {
    const size = (box) => [...box.map].reduce((sum, [key, raw]) => sum + key.length + raw.length, 0);
    const id = (i) => `${String(i).padStart(8, '0')}-1111-4111-8111-111111111111`;
    const big = { ...life(A), 'mudrlant.stats': JSON.stringify({ who: A, daily: { zemepis: { x: 'y'.repeat(150000) } } }) };
    const full = (box) => Array.from({ length: 19 }, (_, i) => i).filter(i => (has(box, id(i)) || {})['mudrlant.stats']);
    // Účty 0 až 2 tu hrály, 3 až 18 se jen přihlásily, naposledy 18
    const phone = (limit) => { const box = phoneOf(A, big, { 'mudrlant.conquestPaid': JSON.stringify({ [id(0)]: ['g'], [id(1)]: ['g'], [id(2)]: ['g'] }), 'mudrlant.nickAsked': JSON.stringify([A, ...Array.from({ length: 19 }, (_, i) => id(i))]), 'mudrlant.wiki': 'w'.repeat(50000) }); box.limit = limit; return box; };
    const all = phone(Infinity);
    assert.equal(open(all).bundles().length, 19);
    assert.equal(full(all).length, 19);
    assert.equal(all.map.has('mudrlant.wiki'), true);
    const box = phone(1100000);
    const tab = open(box);
    assert.deepEqual(full(box), [0, 1, 2, 17, 18], 'nejdřív účty se stopou, pak naposledy viděné');
    assert.equal(tab.bundles().length, 19, 'ostatní začnou tím, co mají na serveru');
    assert.ok(box.limit - size(box) >= 100000);
    assert.deepEqual(['mudrlant.misto', 'mudrlant.wiki'].map(key => box.map.has(key)), [false, false], 'mezipaměť šla pryč dřív než kopie');
    // Účet 0 má vlastní hraní
    auth(box, id(0));
    const own = open(box);
    assert.equal(own.write('mudrlant.stats', JSON.stringify({ who: 'nula', x: 'z'.repeat(90000) })), true);
    auth(box, A);
    const again = open(box);
    assert.deepEqual([again.owner(), again.stuck()], [A, false]);
    const left = [];
    for (let n = 200000; n <= 950000; n += 50000) { assert.equal(again.write('mudrlant.stats', JSON.stringify({ who: A, x: 'w'.repeat(n) })), true, `zápis ${n}`); if (String(left[left.length - 1]) !== String(full(box))) left.push(full(box)); }
    assert.deepEqual(left, [[0, 1, 2, 17, 18], [0, 1, 2, 18], [0, 1, 2], [0, 1], [0]].filter(step => left.some(row => String(row) === String(step))), 'mažou se od poslední založené');
    assert.deepEqual(left[left.length - 1], [0], 'vlastní hraní zůstalo');
    assert.equal(again.write('mudrlant.stats', JSON.stringify({ x: 'w'.repeat(1050000) })), false, 'víc se nevejde, i tak zůstalo');
    assert.equal(JSON.parse(has(box, id(0))['mudrlant.stats']).who, 'nula');
    // Účet bez kopie začne tím, co má na serveru. Co mezitím nahrál A sám, nedostane
    again.write('mudrlant.stats', big['mudrlant.stats']);
    auth(box, id(5));
    const five = open(box);
    assert.deepEqual([five.owner(), five.read('mudrlant.stats'), JSON.parse(five.read('mudrlant.progress')).fresh], [id(5), null, true]);
});
test('Návrat na starší verzi aplikace a zpět: nikomu nic neubude, kdo hrál ve starší, má i dny z ní', () => {
    const box = both();
    // Starší verze: hraje A i B do stejných klíčů, majitele nezná a podpis z postupu zahodí
    box.map.set('mudrlant.progress', JSON.stringify({ xp: 150, badges: { [A]: '2026-12-01', nova: '2026-12-24' }, counters: { answered: 40 } }));
    box.map.set('mudrlant.stats', JSON.stringify({ daily: { zemepis: { '2026-12-01': 1, '2026-12-24': 1 } } }));
    box.map.set('mudrlant.bonusUcty', JSON.stringify({ [B]: { d: 'x' } }));
    const tab = open(box);
    assert.equal(JSON.parse(tab.read('mudrlant.progress')).xp, 150);
    const b = has(box, B);
    assert.deepEqual(Object.keys(JSON.parse(b['mudrlant.stats']).daily.zemepis).sort(), ['2026-12-01', '2026-12-02', '2026-12-24']);
    assert.equal(JSON.parse(b['mudrlant.progress']).xp, 200, 'XP A do B nepřejde');
    assert.equal(JSON.parse(b['mudrlant.progress']).counters.answered, 40);
    assert.equal(JSON.parse(b['mudrlant.settings']).who, B);
    // Podruhé už nic (postup má zase podpis)
    const once = box.dump();
    open(box);
    assert.deepEqual(box.dump(), once);
});
test('Klíč, který se začne střídat až později, a klíč, který zná jen novější verze', () => {
    const box = both();
    const nameB = (from) => [...from.map.keys()].find(key => key.startsWith(BUNDLE + B));
    const bundle = JSON.parse(box.map.get(nameB(box)));
    bundle.keys = bundle.keys.filter(key => key !== 'mudrlant.gold'); delete bundle.data['mudrlant.gold'];
    box.map.set(nameB(box), JSON.stringify(bundle));
    box.map.set('mudrlant.gold', '{"shards":3}');
    open(box);
    assert.equal(has(box, B)['mudrlant.gold'], '{"shards":3}', 'druhý účet dostal kopii');
    // Novější verze střídala i klíč, který tahle nezná: neztratí ho ani nesmíchá
    const next = both();
    const rec = JSON.parse(next.map.get(OWNER)), parked = JSON.parse(next.map.get(nameB(next)));
    rec.keys.push('mudrlant.budouci'); parked.keys.push('mudrlant.budouci'); parked.data['mudrlant.budouci'] = { b: 1 };
    next.map.set(OWNER, JSON.stringify(rec)); next.map.set(nameB(next), JSON.stringify(parked)); next.map.set('mudrlant.budouci', '{"a":1}');
    auth(next, B); open(next);
    assert.equal(next.map.get('mudrlant.budouci'), '{"b":1}');
    auth(next, A); open(next);
    assert.equal(next.map.get('mudrlant.budouci'), '{"a":1}');
});

test('Aktualizace, po které se střídá víc klíčů, i uprostřed přerušené výměny: majitel má všechno, druhý kopii bez dneška', () => {
    const today = () => '2026-12-24';
    const LATE = ['mystery', 'weekendQuiz', 'vahy', 'hadej-co', 'hadej-kde', 'archiv', 'bossOdpovedi', 'cistyDen', 'answerStats.queue', 'review', 'mistakes', 'pulnoc', 'nestLearn', 'leagueSeasons', 'conquest', 'conquestFinale', 'conquestAsked', 'conquestInvitesSeen', 'conquestKicked'].map(name => `mudrlant.${name}`);
    assert.deepEqual(LATE.filter(key => !SWAP.includes(key)), []);
    const early = (values) => Object.fromEntries(Object.entries(values).filter(([key]) => !LATE.includes(key)));
    const shared = {
        'mudrlant.mystery': JSON.stringify({ v: 1, days: { '2026-12-23': { tips: [1], synced: 1 }, '2026-12-24': { tips: [1, 2], synced: 1 } }, rounds: {} }),
        'mudrlant.vahy': '{ "games": 9, "daily": { "2026-12-24": { "dev": 1 } } }', 'mudrlant.review': '[{"topic":"film","q":"Q1"}]', 'mudrlant.cistyDen': JSON.stringify({ u: B, days: { '2026-12-24': {} } }), 'mudrlant.conquestKicked': '["g|1"]'
    };
    // Telefon ve starší verzi (společné klíče nemá v seznamu), výměna A → B přerušená po stop zápisech
    const older = (stop) => {
        const box = both();
        auth(box, B); box.writes = 0; box.dieAt = stop; if (stop) open(box); box.dieAt = Infinity; if (!stop) auth(box, A);
        for (const [key, raw] of [...box.map]) if (key === OWNER || key.startsWith(BUNDLE)) {
            const value = JSON.parse(raw);
            value.keys = value.keys.filter(name => !LATE.includes(name));
            for (const name of LATE) for (const part of ['data', 'raw']) if (value[part]) delete value[part][name];
            box.map.set(key, JSON.stringify(value));
        }
        for (const key of LATE) box.map.delete(key);
        for (const [key, raw] of Object.entries(shared)) box.map.set(key, raw);
        return box;
    };
    const total = (() => { const box = both(); auth(box, B); box.writes = 0; open(box); return box.writes; })();
    for (let stop = 0; stop < total; stop += stop < 4 || stop > total - 6 ? 1 : 9) {
        const last = (() => { const box = older(stop); box.writes = 0; open(box, { today }); return box.writes; })();
        for (let at = 0; at <= last; at++) {
            const box = older(stop), label = `starší verze ${stop}, nová ${at}`;
            // Po dokončené výměně patří společné klíče tomu, kdo přišel na řadu
            const [owner, other] = JSON.parse(box.map.get(OWNER)).uid === A ? [A, B] : [B, A];
            box.writes = 0; box.dieAt = at || Infinity; open(box, { today }); box.dieAt = Infinity;
            open(box, { today });
            same(box, owner, { ...early(life(owner, owner === A ? 1 : 2)), ...shared }, label);
            const copy = has(box, other);
            assert.deepEqual(sorted(early(copy)), sorted(early(plain(life(other, other === A ? 1 : 2)))), label);
            assert.deepEqual(JSON.parse(copy['mudrlant.mystery']).days, { '2026-12-23': { tips: [1], synced: 1 } }, label);
            assert.deepEqual([JSON.parse(copy['mudrlant.vahy']).games, JSON.parse(copy['mudrlant.vahy']).daily, copy['mudrlant.review'], 'mudrlant.cistyDen' in copy], [9, {}, shared['mudrlant.review'], other === B], label);
        }
    }
});

test('Kopie založená dávkou 2 dostane po aktualizaci i nové klíče, zůstane kopií a při nedostatku místa se vyprázdní', () => {
    const later = ['mudrlant.mistakes', 'mudrlant.review', 'mudrlant.pulnoc'];
    const box = phoneOf(A, life(A, 3), { 'mudrlant.conquestPaid': JSON.stringify({ [B]: ['g'] }) });
    open(box);
    const name = [...box.map.keys()].find(key => key.startsWith(`${BUNDLE}${B}`));
    // Stav, jaký po sobě nechala verze, která tyhle klíče ještě nestřídala
    const old = JSON.parse(box.map.get(name));
    old.keys = old.keys.filter(key => !later.includes(key));
    for (const key of later) { delete old.data[key]; delete old.raw[key]; }
    box.map.set(name, JSON.stringify(old));
    box.map.set(OWNER, JSON.stringify({ ...JSON.parse(box.map.get(OWNER)), keys: old.keys }));
    const tab = open(box);
    assert.ok(box.map.get(name).startsWith('{"v":1,"copy":1,'));
    const now = has(box, B);
    for (const key of later) assert.deepEqual(JSON.parse(now[key]), JSON.parse(box.map.get(key)), key);
    box.limit = [...box.map].reduce((sum, [key, raw]) => sum + key.length + raw.length, 0) + 10;
    assert.equal(tab.write('mudrlant.stats', JSON.stringify({ who: A, x: 'x'.repeat(300) })), true);
    assert.equal(box.map.get(name).startsWith('{"v":1,"copy"'), false);
    // Pak začne tím, co má na serveru, i v nových klíčích
    box.limit = Infinity;
    auth(box, B);
    const back = open(box);
    assert.deepEqual(['mudrlant.stats', ...later].map(key => back.read(key)), [null, null, null, null]);
});
test('Zkouška vývojáře: dokud běží, nic se nestřídá', () => {
    const box = both();
    let on = true;
    auth(box, B);
    const tab = open(box, { frozen: () => on });
    assert.equal(tab.owner(), A); assert.equal(tab.check(), false); assert.equal(tab.mine(B), true);
    on = false;
    assert.equal(tab.check(), true);
    open(box);
    same(box, A, life(A, 1));
});
test('Vlastní oddělení (počítadla) se srovnají na majitele dřív, než se postup odloží. Když to nejde, nestřídá se', () => {
    const box = both();
    auth(box, B);
    const asked = [];
    open(box, { settle: (id) => { asked.push([id, [...box.map.keys()].some(key => key.startsWith(BUNDLE + A))]); return true; } });
    assert.deepEqual(asked, [[A, false], [B, true]]);
    const no = both();
    auth(no, B);
    const tab = open(no, { settle: () => false });
    assert.equal(tab.stuck(), true); assert.equal(tab.owner(), A);
    same(no, A, life(A, 1)); same(no, B, life(B, 2));
});

test('Smazání účtu: ostatní zůstanou celí, i když se přeruší. Host se pak k účtu přidá právě jednou', () => {
    const more = {
        'mudrlant.hnizdo': '{"a":1}', 'mudrlant.hnizdoUcet': JSON.stringify({ v: 1, uid: A, met: [A, B], one: [A] }), 'mudrlant.hnizdoUcty': JSON.stringify({ [B]: { b: 1 } }),
        'mudrlant.ochranaUcty': JSON.stringify({ [A]: { f: 1 }, [B]: { f: 2 } }), 'mudrlant.bonusUcty': JSON.stringify({ [B]: { d: 1 }, to: A }), 'mudrlant.duel': JSON.stringify({ uid: A }), 'mudrlant.duelUcty': JSON.stringify({ [B]: { uid: B } }),
        'mudrlant.conquestPaid': JSON.stringify({ [A]: [1], [B]: [2] }), 'mudrlant.quizAccount': JSON.stringify({ userId: A }), 'mudrlant.duelLiga': JSON.stringify({ u: B }), 'mudrlant.mapGap': '{"m":1}', 'geoQuizStats': '1'
    };
    const ready = () => { const box = both(); for (const [key, raw] of Object.entries(more)) box.map.set(key, raw); return box; };
    const total = (() => { const box = ready(); box.writes = 0; open(box).wipe(A); return box.writes; })();
    for (let at = 0; at <= total; at++) {
        const box = ready();
        const tab = open(box);
        box.writes = 0; box.dieAt = at || Infinity;
        auth(box, '');
        tab.wipe(A);
        box.dieAt = Infinity;
        if (at) open(box);
        const now = box.dump(), label = `přerušeno po ${at}`;
        for (const key of SWAP) assert.equal(key in now, false, `${label}: ${key}`);
        assert.equal(Object.keys(now).some(key => key.startsWith(BUNDLE + A)), false, label);
        assert.deepEqual([JSON.parse(now[OWNER]).uid, JSON.parse(now[OWNER]).c], ['', []], `${label}: záznam bez majitele, společný postup už je rozdělený`);
        for (const key of ['mudrlant.hnizdo', 'mudrlant.duel', 'mudrlant.quizAccount', 'geoQuizStats']) assert.equal(key in now, false, `${label}: ${key}`);
        assert.deepEqual([JSON.parse(now['mudrlant.hnizdoUcet']), JSON.parse(now['mudrlant.hnizdoUcty'])], [{ v: 1, uid: '', met: [B], one: [] }, { [B]: { b: 1 } }], label);
        for (const [key, value] of [['ochranaUcty', { [B]: { f: 2 } }], ['bonusUcty', { [B]: { d: 1 } }], ['duelUcty', { [B]: { uid: B } }], ['conquestPaid', { [B]: [2] }], ['duelLiga', { u: B }], ['mapGap', { m: 1 }]]) assert.deepEqual(JSON.parse(now[`mudrlant.${key}`]), value, `${label}: ${key}`);
        assert.equal(JSON.stringify(now).includes(A), false, `${label}: po smazaném účtu nezůstalo nic`);
        same(box, B, life(B, 2), label);
        // B se přihlásí na prázdném telefonu
        auth(box, B);
        assert.equal(open(box).owner(), B);
        same(box, B, life(B, 2), label);
    }
    // Mezitím někdo hrál bez účtu
    const guest = { 'mudrlant.progress': JSON.stringify({ xp: 900, badges: {}, counters: { answered: 7 } }), 'mudrlant.stats': JSON.stringify({ daily: { film: { '2026-12-24': 1 } } }), 'mudrlant.tourXp': '["t"]' };
    const count = (() => { const box = ready(); open(box).wipe(A); auth(box, ''); for (const [key, raw] of Object.entries(guest)) box.map.set(key, raw); auth(box, B); box.writes = 0; open(box); return box.writes; })();
    for (let at = 0; at <= count; at++) {
        const box = ready(); open(box).wipe(A); auth(box, '');
        for (const [key, raw] of Object.entries(guest)) box.map.set(key, raw);
        const tab = open(box);
        auth(box, B);
        assert.equal(tab.check(), true);
        box.writes = 0; box.dieAt = at || Infinity; open(box); box.dieAt = Infinity;
        assert.equal(open(box).owner(), B);
        const b = has(box, B), progress = JSON.parse(b['mudrlant.progress']);
        assert.deepEqual([progress.xp, progress.counters.answered], [900, 27], `přerušeno po ${at}`);
        assert.deepEqual(JSON.parse(b['mudrlant.stats']).daily, { film: { '2026-12-24': 1 }, zemepis: { '2026-12-02': 1 } });
        assert.equal(JSON.parse(b['mudrlant.settings']).who, B);
    }
});
test('Smazání jediného účtu vymaže telefon celý', () => {
    const box = phoneOf(A, life(A), { 'mudrlant.mystery': '{}', 'mudrlant.dev.x': '1', cizi: '1' });
    open(box).wipe(A); auth(box, '');
    assert.deepEqual(box.dump(), { cizi: '1' });
});
test('Export: jen data toho, kdo si o ně říká', () => {
    const box = both();
    const all = { ...Object.fromEntries([...box.map].map(([key, raw]) => [key, JSON.parse(raw)])), 'mudrlant.conquestPaid': { [A]: [1], [B]: [2] }, 'mudrlant.reports': [{ user: B }], 'mudrlant.hnizdoUcty': { [B]: {} }, 'mudrlant.bonusUcty': { [B]: {} }, 'mudrlant.duelLiga': { u: B }, 'mudrlant.cistyDen': { u: 'host' }, 'mudrlant.nickAsked': [B, A] };
    const tab = open(box);
    const out = tab.exported(A, all);
    assert.equal(JSON.stringify(out).includes(B), false);
    assert.deepEqual([out['mudrlant.conquestPaid'], out['mudrlant.nickAsked'], out['mudrlant.cistyDen'], 'mudrlant.reports' in out], [{ [A]: [1] }, [A], { u: 'host' }, false]);
    for (const key of Object.keys(life(A, 1))) assert.ok(key in out, key);
    assert.equal(Object.keys(tab.exported(B, all)).some(key => SWAP.includes(key)), false, 'postup na řadě patří A');
});
test('Záznamy druhého účtu uvnitř společného postupu z dřívějška: nejsou v kopii ani v exportu a se smazaným účtem zmizí', () => {
    const boss = { v: 1, weeks: { '2026-12-14': { attempts: [{ n: 1, owner: A }, { n: 2, owner: B }, { n: 3, owner: 'host' }], xp: true }, '2026-12-21': { attempts: [{ n: 1, owner: B }] } }, open: { owner: B }, emblems: { druid: '2026-12-14' }, claims: { [A]: '2026-12-07', [B]: '2026-12-14' } };
    const mixed = {
        ...life(A, 3), 'mudrlant.boss': JSON.stringify(boss), 'mudrlant.dailyQuiz': JSON.stringify({ days: { d: 1 }, attempt: { owner: B } }), 'mudrlant.chain': JSON.stringify({ days: {}, attempt: { owner: A } }),
        'mudrlant.session': JSON.stringify({ timestamp: 1, challenge: { code: 'X', owner: B } }), 'mudrlant.openChallenges': JSON.stringify([{ code: 'X', owner: B }, { code: 'Y', owner: A }])
    };
    const box = phoneOf(A, mixed, { 'mudrlant.avatarAsked': JSON.stringify([B, A]) });
    const tab = open(box);
    assert.deepEqual(tab.bundles(), [B]);
    assert.equal(box.map.get('mudrlant.boss'), mixed['mudrlant.boss'], 'v telefonu se A nic nezmění');
    const out = tab.exported(A, Object.fromEntries([...box.map].map(([key, raw]) => [key, JSON.parse(raw)])));
    assert.equal(JSON.stringify(out).includes(B), false);
    assert.deepEqual(out['mudrlant.boss'], { ...boss, weeks: { '2026-12-14': { attempts: [{ n: 1, owner: A }, { n: 3, owner: 'host' }], xp: true } }, open: null, claims: { [A]: '2026-12-07' } });
    assert.deepEqual([out['mudrlant.dailyQuiz'], out['mudrlant.chain'].attempt.owner, 'mudrlant.session' in out, out['mudrlant.openChallenges'].map(c => c.code)], [{ days: { d: 1 }, attempt: null }, A, false, ['Y']]);
    // B dostal jen svoje. Po jeho smazání nezbude v postupu A nic o něm a A má všechno svoje
    auth(box, B);
    const next = open(box);
    assert.equal(['boss', 'dailyQuiz', 'chain', 'session', 'openChallenges'].some(name => String(next.read(`mudrlant.${name}`)).includes(A)), false);
    assert.deepEqual(JSON.parse(next.read('mudrlant.boss')).claims, { [B]: '2026-12-14' });
    next.wipe(B);
    assert.equal(JSON.stringify(box.dump()).includes(B), false);
    auth(box, A);
    const back = open(box);
    assert.equal(back.owner(), A);
    assert.deepEqual(JSON.parse(back.read('mudrlant.boss')), out['mudrlant.boss']);
    assert.equal(back.read('mudrlant.stats'), life(A, 3)['mudrlant.stats']);
});

// --- Náhodná zkouška ---
test('Náhodná zkouška: po každém kroku má každý účet přesně to, co má mít', () => {
    const RUNS = Number(process.env.KOL || 1500);
    const ids = [A, B, C];
    const seen = {};
    for (let run = 0; run < RUNS; run++) {
        let seed = run * 7919 + 17;
        const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
        const log = [];
        const box = new Box({ 'mudrlant.sound': '1' });
        // want = co má kdo mít; '' = hráč bez účtu
        const want = { '': {} };
        const blank = () => Object.fromEntries(Object.entries(Klice.blank()).map(([key, value]) => [key, JSON.stringify(value)]));
        let turn = ''; // kdo má být na řadě
        const step = (name) => { log.push(name); seen[name.split(' ')[0]] = (seen[name.split(' ')[0]] || 0) + 1; };
        const arrive = () => {
            const id = authOf(box);
            if (!id || id === turn) return;
            if (!turn && !want[id]) { want[id] = want['']; want[''] = {}; } else if (!want[id]) want[id] = blank();
            turn = id;
        };
        let tabs = [open(box)];
        const write = (tab) => {
            const who = tab.owner();
            const key = SWAP[rnd(SWAP.length)];
            const raw = rnd(6) ? key === 'mudrlant.progress' ? JSON.stringify(tab.sign({ xp: rnd(9999), badges: {}, counters: {} })) : JSON.stringify({ r: rnd(1e6), t: 'x'.repeat(rnd(80)) }) : null;
            if (!tab.write(key, raw)) return false;
            // Karta hosta, který se mezitím přihlásil: píše pod jeho účet
            const mine = who || (want['mimo'] ? 'mimo' : turn && !Object.keys(want['']).length && want[turn] ? turn : '');
            if (raw === null) delete want[mine][key]; else want[mine][key] = raw;
            return true;
        };
        const verify = () => {
            for (const id of ids) if (want[id]) assert.deepEqual(sorted(has(box, id) || {}), sorted(plain(want[id])), `běh ${run}, ${id.slice(0, 1)}: ${log.join(' > ')}`);
            for (const tab of tabs) { const who = tab.owner(); if (who && want[who]) for (const key of SWAP) { const now = tab.read(key); assert.equal(now === null ? undefined : plain({ [key]: now })[key], plain({ x: 1, ...want[who] })[key], `běh ${run}, karta ${who.slice(0, 1)} ${key}: ${log.join(' > ')}`); } }
        };
        for (let i = 0; i < 14; i++) {
            const dice = rnd(12);
            const tab = tabs[rnd(tabs.length)];
            if (dice < 5) { step('hra'); for (let n = rnd(4); n >= 0; n--) write(tab); }
            else if (dice === 5) { const id = ids[rnd(3)]; step(`prihlaseni ${id[0]}`); auth(box, id); }
            else if (dice === 6) { step('odhlaseni'); auth(box, ''); }
            else if (dice === 7) { step('karta'); if (tabs.length < 3) { tabs.push(open(box)); arrive(); } }
            else if (dice === 8) {
                step('pad');
                box.writes = 0; box.dieAt = rnd(70); open(box); box.dieAt = Infinity;
                // Po pádu se přihlášení mohlo změnit, dokončí to kdokoli
                tabs = [open(box)]; arrive();
            } else if (dice === 9) {
                step('plno');
                box.limit = [...box.map].reduce((sum, [k, v]) => sum + k.length + v.length, 0) + rnd(4000);
                const one = open(box);
                box.limit = Infinity;
                // Host, který se přihlásil: když se nevejde ani záznam majitele, zapíše se při příštím startu, postup je pořád v telefonu
                if (one.owner() === authOf(box)) arrive();
                tabs = [one];
                if (one.stuck()) { verify(); tabs = [open(box)]; arrive(); }
            } else if (dice === 10) {
                step('soubeh');
                const at = rnd(260);
                box.ops = 0;
                let second = null;
                box.between = (n) => { if (n < at) return false; second = open(box); return true; };
                const one = open(box);
                box.between = null;
                tabs = second ? [one, second] : [one]; arrive();
            } else {
                step('navrat');
                // Karta zjistí změnu: načte se znovu, nebo si vezme postup hosta
                if (tab.check()) tabs[tabs.indexOf(tab)] = open(box);
                arrive();
            }
            // Přihlášení, o kterém ještě žádná karta neví, postup nemění
            verify();
        }
    }
    assert.ok(Object.keys(seen).length >= 8, JSON.stringify(seen));
});
