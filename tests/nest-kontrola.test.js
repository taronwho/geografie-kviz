// Kontrola Hnízda před Vánoci 2026 (docs/sovicka/103-kontrola-hnizda.md): usazení staré kopie na druhém zařízení nic nepokazí, dny a následky
// péče, odměny a jejich srážení, sloučení dvou zařízení. Ke každé opravené chybě je tu scénář, který bez opravy padá.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Usazeni = require('../nest-usazeni.js');

const D0 = '2026-12-01';
const at = (n) => Nest.addDays(D0, n);
const ms = (n, hour = 12) => Date.parse(`${at(n)}T${String(hour).padStart(2, '0')}:00:00Z`);
const copy = (value) => JSON.parse(JSON.stringify(value));
const give = (state, items, key, day) => { const s = copy(state); s.g[key] = { d: day, i: items }; return s; };
const warmDay = (state, n) => { const r = Nest.care(give(state, { decka: 1 }, `test|decka|${n}`, at(n)), at(n), 'teplo', 'decka', ms(n)); assert.ok(r.ok, `teplo ${n}: ${r.reason}`); return r.state; };
const careDay = (state, n) => {
    let s = give(state, { brouci: 1, koupel: 1, lampicka: 1 }, `test|${n}`, at(n));
    for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) {
        const r = Nest.care(s, at(n), need, item, ms(n));
        assert.ok(r.ok, `${at(n)} ${need}: ${r.reason}`);
        s = r.state;
    }
    const sweep = Nest.careExtra(s, at(n), 'uklid', null, ms(n));
    return sweep.ok ? sweep.state : s;
};
// Vejce od dne 0, vylíhnuté v den 7 (druh pevně: náhodný by mohl odejít do svého domova)
const start = () => Nest.acceptOffer(Nest.emptyState('telefon'), D0, ms(0)).state;
const hatched = () => {
    let s = start();
    for (let n = 0; n < 7; n++) s = warmDay(s, n);
    // Pevný druh ze stromu: náhodný pták ze země by se po vylíhnutí přestěhoval do Tajemného hnízda (oddíl 164)
    s.c[Nest.nestId(s)].sp = 'sycek';
    s = Nest.hatch(s, at(7), 'Pírko', ms(7)).state;
    s.c['e-prvni'].sp = 'sycek';
    s.c['e-prvni'].w = 'nest';
    return s;
};
const tablet = (state) => ({ ...copy(state), me: 'tablet' });
const ILL = (c) => Nest.sickList(c).map(ill => ill.id);
// Obě pořadí sloučení musí dát totéž
const merged = (a, b, day, now) => {
    const m = Nest.merge(a, b, day, now);
    const n = Nest.merge(b, a, day, now);
    assert.deepEqual(n.c, m.c, 'nezáleží na pořadí');
    return m;
};

test('druhé zařízení otevřené po dnech nezaloží nemoc tvorovi, o kterého se hráč staral jinde', () => {
    const base = careDay(hatched(), 8);
    for (const gap of [4, 5, 8, 12]) {
        let phone = base;
        for (let n = 9; n < 8 + gap; n++) phone = careDay(phone, n);
        const today = 8 + gap;
        const old = Nest.settle(tablet(base), at(today), ms(today));
        if (gap >= 5) assert.ok(ILL(old.state.c['e-prvni']).length, `po ${gap} dnech stará kopie onemocní`);
        const m = merged(phone, old.state, at(today), ms(today, 13));
        assert.deepEqual(ILL(m.c['e-prvni']), [], `po ${gap} dnech bez péče na druhém zařízení je tvor zdravý`);
        assert.equal(m.c['e-prvni'].w, 'nest');
        assert.equal(Nest.growth(careDay(m, today).c['e-prvni']), Nest.growth(phone.c['e-prvni']) + 1, 'dnešní péče se počítá');
        // I když hráč na druhém zařízení stihne dát péči dřív, než se stav sloučí
        const cared = Nest.care(old.state, at(today), 'voda', null, ms(today)).state;
        assert.deepEqual(ILL(merged(phone, cared, at(today), ms(today, 13)).c['e-prvni']), []);
    }
});

test('skutečná nemoc sloučením nezmizí', () => {
    const base = careDay(hatched(), 8);
    const ill = Nest.settle(base, at(14), ms(14)).state;
    assert.ok(ILL(ill.c['e-prvni']).length >= 4);
    assert.deepEqual(ILL(merged(ill, tablet(base), at(14), ms(14)).c['e-prvni']), ILL(ill.c['e-prvni']), 'druhé zařízení o péči taky neví');
    // Hlad zahnala péče jinde, ostatní potřeby ne
    const fed = Nest.care(give(tablet(base), { brouci: 1 }, 'test|x', at(11)), at(11), 'hlad', 'brouci', ms(11)).state;
    const left = ILL(merged(ill, fed, at(14), ms(14)).c['e-prvni']);
    assert.ok(!left.includes('bricho') && left.includes('peri') && left.includes('zizen'), left.join());
});

test('samočinná změna při usazení nepřebije to, co hráč udělal na druhém zařízení', () => {
    // Odlet podle staré kopie: at jen o 1 víc než předtím, ne teď
    const base = careDay(hatched(), 8);
    const gone = Nest.settle(base, at(40), ms(40)).state;
    assert.equal(gone.c['e-prvni'].end, 'flown');
    assert.equal(gone.c['e-prvni'].at, base.c['e-prvni'].at + 1);
    // Náhradní vejce, které hráč na jednom zařízení vložil do hnízda a zahřál, druhé zařízení nevrátí do skladu
    const moved = Nest.moveToNest(gone, 'e-prvni-n', at(40), ms(40, 13));
    assert.ok(moved.ok, moved.reason);
    const late = Nest.settle(tablet(base), at(42), ms(42)).state;
    assert.equal(late.c['e-prvni-n'].w, 'sklad');
    assert.equal(merged(moved.state, late, at(42), ms(42)).c['e-prvni-n'].w, moved.place);
});

test('super vzácné vejce uklizené do skladu na druhém zařízení: vylíhnutý tvor zůstane doma', () => {
    const base = start();
    base.c['e-prvni'].eg = { ...base.c['e-prvni'].eg, s: Object.keys(Nest.EGG_SHAPES).find(s => Nest.isSuperEgg({ s })) };
    const egg = Nest.parse(warmDay(base, 0));
    assert.ok(Nest.isSuperEgg(egg.c['e-prvni'].eg));
    const old = Nest.settle(tablet(egg), at(20), ms(20)).state;
    assert.equal(old.c['e-prvni'].w, 'sklad', 'stará kopie ho uklidila do skladu');
    let phone = egg;
    for (let n = 1; n < 12; n++) phone = warmDay(phone, n);
    const home = phone.c['e-prvni'].w;
    const m = merged(phone, old, at(20), ms(20));
    assert.equal(m.c['e-prvni'].w, home, 'zahřívané vejce zůstane, kde je');
    assert.equal(m.c['e-prvni'].st, '');
    const live = copy(phone);
    Object.assign(live.c['e-prvni'], { hatched: at(12), w: 'nest', at: ms(12) });
    const later = copy(old);
    later.c['e-prvni'].at = ms(20);
    assert.notEqual(merged(live, later, at(20), ms(20)).c['e-prvni'].w, 'sklad', 'vylíhnutý tvor do skladu nepatří');
});

test('vrácené vejce (oprava zchladlých): vejce, které je jinde v hnízdě nebo vylíhnuté, se do skladu nevrátí', () => {
    // Vejce zchladlo starou chybou (bez vl), telefon ho vrátil do skladu, hráč ho vložil do hnízda a dál zahřívá
    const cooled = start();
    Object.assign(cooled.c['e-prvni'], { w: 'memory', end: 'cooled', endDay: at(14), endCare: D0, at: ms(14) });
    delete cooled.c['e-prvni'].vl;
    const phone1 = Nest.settle(cooled, at(20), ms(20)).state;
    assert.equal(phone1.c['e-prvni'].w, 'sklad');
    let phone = Nest.moveToNest(phone1, 'e-prvni', at(20), ms(20, 13)).state;
    for (let n = 20; n < 24; n++) phone = warmDay(phone, n);
    const late = Nest.settle(tablet(cooled), at(24), ms(24)).state;
    assert.equal(late.c['e-prvni'].w, 'sklad');
    assert.equal(merged(phone, late, at(24), ms(24)).c['e-prvni'].w, 'nest');
    for (let n = 24; n < 27; n++) phone = warmDay(phone, n);
    phone.c['e-prvni'].sp = 'sycek';
    const chick = Nest.hatch(phone, at(27), 'Pírko', ms(27)).state;
    assert.ok(chick.c['e-prvni'].hatched);
    assert.notEqual(merged(chick, Nest.settle(tablet(cooled), at(28), ms(28)).state, at(28), ms(28)).c['e-prvni'].w, 'sklad');
});

test('vejce, které na druhém zařízení po 60 dnech ve skladu zchladlo, zůstane tam, kde ho hráč zahřívá', () => {
    const base = start();
    base.c.sklad1 = { ...copy(base.c['e-prvni']), w: 'sklad', st: D0, at: ms(0), got: D0 };
    base.c['e-prvni'].w = 'memory'; base.c['e-prvni'].end = 'given';
    const inNest = Nest.moveToNest(base, 'sklad1', at(50), ms(50));
    assert.ok(inNest.ok, inNest.reason);
    const old = Nest.settle(tablet(base), at(61), ms(61)).state;
    assert.ok(old.x.sklad1, 'na starém zařízení je pryč');
    const m = merged(inNest.state, old, at(61), ms(61));
    assert.equal(m.c.sklad1.w, 'nest');
    assert.equal(m.x.sklad1, undefined);
});

test('nest-usazeni.js: s účtem počká první usazení dne na synchronizaci, bez účtu a bez sítě ne', () => {
    let clock = 0; let day = D0; let user = 'u1'; let online = true;
    const timers = []; const calls = { sync: 0, redraw: 0 };
    const gate = Usazeni.create({ account: () => user, day: () => day, online: () => online, sync: () => { calls.sync += 1; }, redraw: () => { calls.redraw += 1; }, now: () => clock, later: (fn, wait) => timers.push({ fn, at: clock + wait }) });
    const pass = (by) => { clock += by; for (const timer of timers.splice(0)) { if (timer.at <= clock) timer.fn(); else timers.push(timer); } };
    assert.equal(gate.waiting(), true);
    assert.equal(gate.waiting(), true);
    assert.equal(gate.pending(), true);
    pass(0);
    assert.equal(calls.sync, 1, 'synchronizaci spustí jednou');
    gate.done('u1');
    assert.equal(gate.waiting(), false);
    pass(0);
    assert.equal(calls.redraw, 1, 'po sloučení se překreslí');
    pass(Usazeni.WAIT_MS);
    assert.equal(calls.redraw, 1, 'a dál už ne');
    // Nový den v aplikaci otevřené přes noc: znovu nejdřív synchronizace. Neodpoví: po WAIT_MS se usadí i tak
    day = at(1);
    assert.equal(gate.waiting(), true);
    pass(Usazeni.WAIT_MS);
    assert.equal(gate.waiting(), false);
    pass(0);
    assert.deepEqual(calls, { sync: 2, redraw: 2 });
    day = at(2); online = false;
    assert.equal(gate.waiting(), false, 'bez sítě se nečeká');
    online = true; user = '';
    assert.equal(gate.waiting(), false, 'bez účtu se nečeká');
    user = 'u2';
    gate.done('u2');
    assert.equal(gate.waiting(), false, 'sloučeno dřív, než se Hnízdo zeptalo');
});

// --- Odměny a jejich sčítání do base (nest-odmeny.js) ---
const feathers = (state) => Nest.balance(state).feathers;
const gate = (state) => Nest.parse(copy(state));
// Hodně hry: každý den péče o tři tvory a hry dne
const busy = (state, from, to) => {
    const s = copy(state);
    for (let n = from; n <= to; n++) {
        for (const id of ['a', 'b', 'c']) for (const need of ['hlad', 'cistota', 'voda']) s.g[`p|${id}|${at(n)}|${need}`] = { d: at(n), f: 1 };
        for (const game of ['kviz', 'dnes', 'vahy', 'razeni']) s.g[`${at(n)}|${game}`] = { d: at(n), f: 2 };
    }
    return s;
};
const UUID = 'abcdef01-2345-4678-89ab-cdef01234567';

test('prodej na Burze se po půl roce nevyplatí znovu, denní odměny se sečtou po 60 dnech', () => {
    let s = hatched();
    s.g[`burza|${UUID}`] = { d: at(8), f: 500 };
    s.g[`burzak|${UUID}`] = { d: at(8) };
    s.g[`burzaz|${UUID}`] = { d: at(8) };
    s.g['sazka|abc234'] = { d: at(8), f: 5 };
    s.g[`vymb|${UUID}`] = { d: at(8) };
    s = busy(s, 8, 200);
    const total = feathers(s);
    const t = Nest.settle(s, at(200), ms(200)).state;
    assert.equal(feathers(t), total, 'součet sedí');
    for (const key of [`burza|${UUID}`, `burzak|${UUID}`, `burzaz|${UUID}`, 'sazka|abc234', `vymb|${UUID}`]) assert.ok(t.g[key], `${key} zůstane`);
    assert.ok(Object.keys(t.g).filter(key => key.includes(at(200 - 75))).length === 0 && t.g[`${at(150)}|kviz`], 'denní starší 60 dnů jsou v součtu');
    assert.ok(Object.keys(t.g).length < 70 * 13 + 20);
    // Ani po sloučení se zařízením, které ještě nic nesečetlo (v obou pořadích), ani po uložení
    assert.equal(feathers(merged(t, s, at(200), ms(200))), total);
    assert.equal(feathers(merged(gate(t), s, at(200), ms(200))), total);
    assert.ok(merged(t, s, at(200), ms(200)).g[`burza|${UUID}`]);
    // Sečtený den se znovu nevyplatí
    assert.equal(Nest.reward(t, 'kviz', { today: at(100), seed: 's' }).grant, null);
});

test('odměna z budoucnosti (posunuté hodiny) nezastaví další odměny', () => {
    const s = busy(hatched(), 8, 100);
    s.g[`${at(900)}|kviz`] = { d: at(900), f: 9 };
    const t = Nest.settle(s, at(100), ms(100)).state;
    assert.ok(t.base.before < at(100), t.base.before);
    const first = Nest.reward(t, 'razeni', { today: at(101), seed: 's' });
    assert.ok(first.grant && Nest.reward(first.state, 'vahy', { today: at(101), seed: 's' }).grant, 'zítra odměny chodí dál');
    assert.equal(feathers(t), feathers(s));
});

test('hranice v budoucnosti ze starší verze se sníží, nic se nepřipíše dvakrát a jednorázová odměna nepropadne', () => {
    const s = hatched();
    // Starší verze: hodiny napřed sečetly do base všechno včetně dnešního kvízu
    s.base = { before: at(400), f: 777, i: {}, better: '' };
    s.g = {};
    const old = Nest.parse(s);
    assert.equal(Nest.reward(old, 'kviz', { today: at(50), seed: 's' }).grant, null, 'před opravou nic');
    const t = Nest.settle(old, at(50), ms(50)).state;
    assert.equal(Nest.reward(t, 'kviz', { today: at(50), seed: 's' }).grant, null, 'dnešní odměna už v součtu být může');
    const next = Nest.settle(t, at(51), ms(51)).state;
    const got = Nest.reward(next, 'kviz', { today: at(51), seed: 's' });
    assert.ok(got.grant, 'od zítřka chodí');
    assert.equal(feathers(got.state), feathers(next) + (got.grant.f || 0));
    // Účet má pořád starou podobu: po sloučení dnešní odměna zůstane a součet se nezdvojí
    const account = { ...copy(old), me: 'ucet' };
    const m = merged(t, account, at(50), ms(50));
    assert.equal(feathers(m), 777);
    // Prodej tvora týž den zaplatí
    const sold = Nest.settle(t, at(50), ms(50)).state;
    sold.c.les = { ...copy(sold.c['e-prvni']), w: 'sklad', hatched: '', sp: '', st: at(50) };
    const sale = Nest.sell(sold, 'les', at(50), ms(50));
    assert.ok(sale.ok, sale.reason);
    assert.equal(feathers(sale.state), feathers(sold) + sale.feathers);
    assert.equal(feathers(merged(sale.state, t, at(50), ms(50))), feathers(sold) + sale.feathers, 'a po sloučení nezmizí');
});

test('prodaná věc na Tržnici se sečte taky, hodně hnízd zkrátí okno na 30 dnů', () => {
    const s = busy(hatched(), 8, 130);
    for (let n = 8; n <= 130; n++) s.g[`trhp|telefon|${n.toString(36)}`] = { d: at(n), f: 3 };
    const total = feathers(s);
    const t = Nest.settle(s, at(130), ms(130)).state;
    assert.equal(feathers(t), total);
    assert.equal(t.g['trhp|telefon|8'], undefined);
    const many = copy(s);
    for (let n = 60; n <= 130; n++) for (let k = 0; k < 60; k++) many.g[`p|m${k}|${at(n)}|hlad`] = { d: at(n), f: 1 };
    const u = Nest.settle(many, at(130), ms(130)).state;
    assert.equal(feathers(u), feathers(many));
    assert.ok(Object.keys(u.g).length < 3000, String(Object.keys(u.g).length));
});

test('social.js: „příliš velký“ postup není chybějící tabulka', async () => {
    globalThis.self = globalThis;
    globalThis.MUDRLANT_CONFIG = { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'klic' };
    globalThis.MudrlantAuth = { accessToken: async () => 'tok' };
    let answer = { status: 400, body: { code: '22023', message: 'Postup je příliš velký.' } };
    globalThis.fetch = async () => ({ ok: answer.status < 400, status: answer.status, json: async () => answer.body, text: async () => JSON.stringify(answer.body) });
    delete require.cache[require.resolve('../social.js')];
    const Social = require('../social.js');
    assert.deepEqual(await Social.saveBonusProgress({ v: 1 }, 1), { tooBig: true });
    answer = { status: 200, body: 5 };
    assert.deepEqual(await Social.saveBonusProgress({ v: 1 }, 4), { rev: 5 }, 'další zápis se zkusí');
    answer = { status: 404, body: { message: 'Could not find the function' } };
    assert.equal(await Social.saveBonusProgress({ v: 1 }, 5), null);
    answer = { status: 200, body: 6 };
    assert.equal(await Social.saveBonusProgress({ v: 1 }, 5), null, 'chybějící funkce se dál nezkouší');
});

// --- Hlídání, příchod od babičky a vejce ze skladu ---
test('hlídání zrušené v den začátku se po synchronizaci nevrátí a nic nestojí', () => {
    const base = careDay(hatched(), 8);
    const on = Nest.startSit(base, at(9)).state;
    const off = Nest.endSit(on, at(9));
    assert.ok(off.ok && off.cancelled);
    assert.equal(Nest.activeSit(off.state, at(9)), null);
    assert.equal(Nest.sitInfo(off.state, at(9)).freeLeft, 2, 'zdarma se nepočítá');
    assert.equal(off.state.c['e-prvni'].done.hlad, at(8), 'péče zůstane, jak byla');
    // Účet a druhé zařízení mají hlídání ještě zapnuté
    const m = Nest.parse(copy(merged(off.state, tablet(on), at(9), ms(9))));
    assert.equal(Nest.activeSit(m, at(9)), null);
    assert.equal(Nest.activeSit(m, at(12)), null);
    assert.equal(Nest.effDays(m, at(8), at(12)), 4);
    assert.ok(Nest.care(m, at(9), 'voda', null, ms(9)).ok, 'pečovat jde hned');
    // Znovu až zítra
    assert.equal(Nest.sitInfo(m, at(9)).tomorrow, true);
    assert.match(Nest.startSit(m, at(9)).reason, /zítra/);
    assert.ok(Nest.startSit(m, at(10)).ok);
});

test('babička ze zásoby se po zrušení v den začátku vrátí, i po sloučení jen jednou', () => {
    const item = 'pomocnik-babicka-sova';
    let s = give(careDay(hatched(), 8), { [item]: 1 }, 'test|babicka', at(8));
    s.sits = { '2026-01-05': { to: '2026-01-10', i: 0 }, '2026-02-05': { to: '2026-02-10', i: 0 } };
    const on = Nest.startSit(s, at(9));
    assert.ok(on.ok && on.item);
    assert.equal(Nest.balance(on.state).items[item] || 0, 0);
    const off = Nest.endSit(on.state, at(9)).state;
    assert.equal(Nest.balance(off).items[item], 1);
    const other = Nest.endSit(tablet(on.state), at(9)).state;
    assert.equal(Nest.balance(merged(off, other, at(9), ms(9))).items[item], 1);
    // Ukončené další den se počítá jako dřív
    assert.equal(Nest.balance(Nest.endSit(on.state, at(10)).state).items[item] || 0, 0);
});

test('mládě od babičky nebo z Burzy nepřijde s parazity, dřívější nemoc mu zůstane', () => {
    const s = careDay(hatched(), 8);
    Object.assign(s.c['e-prvni'], { w: 'wait' });
    const home = Nest.moveToNest(s, 'e-prvni', at(40), ms(40));
    assert.ok(home.ok, home.reason);
    assert.deepEqual(ILL(Nest.settle(home.state, at(40), ms(40)).state.c['e-prvni']), []);
    const ill = copy(s);
    ill.c['e-prvni'].sick = { paraziti: at(30) };
    assert.deepEqual(ILL(Nest.moveToNest(ill, 'e-prvni', at(40), ms(40)).state.c['e-prvni']), ['paraziti']);
    // Mladý tvor koupený na Burze
    const chick = copy(careDay(hatched(), 8).c['e-prvni']);
    const buyer = Nest.acceptOffer(Nest.emptyState('kupec'), at(30), ms(30)).state;
    buyer.c['e-prvni'].w = 'sklad';
    const got = Nest.tradeIn(buyer, { id: UUID, from: 'Petr', creature: 'jiny', payload: { v: 1, c: chick }, young: true }, at(40), ms(40));
    assert.ok(got.ok, got.reason);
    assert.equal(got.state.c[got.id].w, 'nest');
    assert.deepEqual(ILL(Nest.settle(got.state, at(40), ms(40)).state.c[got.id]), []);
});

test('hra dne dohraná po půlnoci: odměna za včerejšek projde a dnešní zůstane', () => {
    const { readSource } = require('./source-read.js');
    let s = Nest.reward(careDay(hatched(), 8), 'kviz', { today: at(9), seed: 's' }).state;
    // Včerejší hra dohraná dnes, dnešní až potom (a naopak: dnešní už odměnu má)
    const late = Nest.reward(s, 'vahy', { today: at(8), seed: 's' });
    assert.equal(late.grant.key, `${at(8)}|vahy`);
    assert.ok(Nest.reward(late.state, 'vahy', { today: at(9), seed: 's' }).grant);
    s = Nest.reward(s, 'vahy', { today: at(9), seed: 's' }).state;
    assert.ok(Nest.reward(s, 'vahy', { today: at(8), seed: 's' }).grant);
    assert.equal(Nest.reward(late.state, 'vahy', { today: at(8), seed: 's' }).grant, null, 'včerejšek jen jednou');
    // Každá hra dne předá svůj den, archiv odměnu do Hnízda nedává (awardXp volá jen větev mimo archiv)
    for (const file of ['vahy-ui.js', 'hadej-co-ui.js', 'hadej-kde-ui.js', 'sorting.js']) assert.match(readSource(file), /awardXp\(outcome\.xp, round\.mode === 'daily' \? round\.day : ''\)/, file);
    assert.match(readSource('puzzle.js'), /awardXp\(result\.xp, game\.daily \|\| ''\)/);
    assert.match(readSource('chain.js'), /awardXp\(entry\.xp, \{ \.\.\.summary, day: entry\.day \}\)/);
    const app = readSource('app.js');
    for (const call of [/nestGame\('kviz', \{ streak, day, run: /, /nestGame\('dnes', \{[^\n]+day: current\.dailyDate \}\)/, /nestGame\('tajemna', \{ day \}\)/, /nestGame\('retezovka', \{ day: summary\.day \}\)/]) assert.match(app, call);
});

// --- Dvě zařízení: předané vejce, větve, karta z Burzy a hodiny napřed ---
test('předané vejce zůstane pryč, i když ho druhé zařízení mezitím dalo do hnízda', () => {
    const s = Nest.acceptOffer(Nest.emptyState('predani'), D0, ms(0)).state;
    Object.assign(s.c['e-prvni'], { w: 'sklad', st: D0 });
    const sold = Nest.sell(s, 'e-prvni', D0, ms(0, 13));
    const moved = Nest.moveToNest(tablet(s), 'e-prvni', D0, ms(0, 14)).state;
    for (const [a, b] of [[sold.state, moved], [moved, sold.state]]) {
        const m = merged(a, b, D0, ms(0, 15));
        assert.deepEqual([m.c['e-prvni'].w, m.c['e-prvni'].end], ['memory', 'given']);
        assert.equal(feathers(m), sold.feathers, 'peříčka jednou');
        assert.equal(Nest.settle(m, at(1), ms(1)).state.c['e-prvni'].w, 'memory');
    }
    // Předání je konečné, i když se hráč na druhém zařízení o vejce staral ještě další dny (peříčka už dostal)
    const kept = copy(moved);
    kept.c['e-prvni'].done.teplo = at(3);
    for (const [a, b] of [[sold.state, kept], [kept, sold.state]]) assert.equal(merged(a, b, at(3), ms(3)).c['e-prvni'].w, 'memory');
});

test('přesun na jinou větev nechá ostatní na místě i po synchronizaci', () => {
    const s = hatched();
    for (let i = 0; i < 5; i++) s.c[`les-${i}`] = { ...copy(s.c['e-prvni']), w: 'forest', gn: 70, adult: at(5), at: ms(5, 8 + i), pe: -1, peAt: ms(5, 8 + i) };
    const account = copy(s);
    const moved = Nest.movePerch(s, 'les-0', 14, ms(6)).state;
    const slots = Nest.forestSlots(moved);
    assert.equal(slots[1], 'les-1');
    for (const [a, b] of [[moved, account], [account, moved]]) assert.deepEqual(Nest.forestSlots(merged(a, b, at(6), ms(6, 13))), slots);
    // Skutečné stěhování na druhém zařízení má přednost před zapamatovanou větví
    const other = Nest.movePerch(tablet(account), 'les-1', 20, ms(5, 20)).state;
    assert.equal(Nest.forestSlots(merged(moved, other, at(6), ms(6, 13)))[20], 'les-1');
});

test('karta stažená z Burzy a týž den znovu vystavená zůstane schovaná', () => {
    const sb = 'liga|2026-11#0';
    const U1 = '11111111-1111-4111-8111-111111111111';
    const U2 = '22222222-2222-4222-8222-222222222222';
    const start0 = Nest.parse({ ...copy(careDay(hatched(), 5)), sb: { [sb]: { sp: 'kalous', s: 'zlaty-ram', d: D0 } } });
    // Obě pořadí klíčů: dřív vyhrál ten, který je dřív v abecedě
    for (const [k1, k2] of [['sb-ka', 'sb-kb'], ['sb-kb', 'sb-ka']]) {
        const src = { sb };
        const back = Nest.marketBack(Nest.cardOut(start0, { card: src, key: k1 }, at(6)).state, { id: U1, kind: 'karta', card: src, key: k1 }, at(6), ms(6)).state;
        assert.equal(Nest.sbHidden(back, sb), false);
        const again = Nest.cardOut(back, { card: src, key: k2 }, at(6)).state;
        for (const [a, b] of [[again, back], [back, again]]) assert.equal(Nest.sbHidden(merged(a, b, at(6), ms(6, 13)), sb), true, `${k1} a ${k2}`);
        const row = { id: U2, kind: 'karta', card: src, key: k2, price: { f: 45 }, buyer: 'Petr' };
        const sold = Nest.marketSold(again, row, at(6), ms(6, 14)).state;
        for (const [a, b] of [[sold, again], [again, sold], [sold, back]]) assert.equal(Nest.sbHidden(merged(a, b, at(6), ms(6, 15)), sb), true);
        // Srovnání se serverem v dalších dnech: návrat ze staré nabídky kartu neukáže
        const rows = { mine: [{ ...row, status: 'open' }, { id: U1, kind: 'karta', card: src, key: k1, status: 'cancelled', created_at: `${at(6)}T09:00:00Z` }], bought: [], bids: [] };
        assert.equal(Nest.sbHidden(Nest.reconcileMarket(again, rows, at(8), ms(8)).state, sb), true);
    }
});

test('hodiny, které šly napřed: změny po srovnání platí i po synchronizaci', () => {
    const ahead = ms(40);
    // Vejce ze skladu, naposledy přesunuté s hodinami o měsíc napřed
    const s = Nest.acceptOffer(Nest.emptyState('hodiny'), D0, ms(0)).state;
    Object.assign(s.c['e-prvni'], { w: 'sklad', st: D0, at: ahead });
    const put = Nest.moveToNest(s, 'e-prvni', at(1), ms(1)).state;
    assert.equal(merged(put, tablet(s), at(1), ms(1, 13)).c['e-prvni'].w, put.c['e-prvni'].w);
    // Větev, do lesa a zpátky
    const f = hatched();
    f.c.les = { ...copy(f.c['e-prvni']), w: 'forest', gn: 70, adult: at(5), at: ahead, pe: 3, peAt: ahead };
    const branch = Nest.movePerch(f, 'les', 7, ms(6)).state;
    assert.equal(merged(branch, tablet(f), at(6), ms(6, 13)).c.les.pe, 7);
    const free = copy(f);
    free.c['e-prvni'].w = 'forest';
    const home = Nest.bringHome(free, 'les', at(6), ms(6));
    assert.ok(home.ok);
    assert.equal(merged(home.state, tablet(free), at(6), ms(6, 13)).c.les.w, home.state.c.les.w);
    // Jméno (první, bez zvykání), album
    const n = hatched();
    Object.assign(n.c['e-prvni'], { name: 'Kryštof', nameAt: ahead });
    const named = Nest.rename(n, 'e-prvni', 'Matěj', ms(3));
    assert.ok(named.ok, named.reason);
    assert.equal(merged(named.state, tablet(n), at(3), ms(3, 13)).c['e-prvni'].name, 'Matěj');
    const album = Nest.createAlbum(hatched(), 'Moje', '', ahead);
    const edited = Nest.editAlbum(album.state, album.id, 'Naše', '', ms(3)).state;
    assert.equal(merged(edited, tablet(album.state), at(3), ms(3, 13)).ab.v[album.id].n, 'Naše');
    const gone = Nest.deleteAlbum(album.state, album.id, ms(3)).state;
    assert.equal(Nest.customAlbums(merged(gone, tablet(album.state), at(3), ms(3, 13))).length, 0, 'smazané album se nevrátí');
});

test('balíček za mistrovství tématu nepřijde podruhé ani po 200 dalších balíčcích', () => {
    let s = Nest.packReward(hatched(), { today: at(3), kind: 'mistr', id: 'zemepis', seed: 's' }).state;
    s = Nest.openPack(s, 'mistr|zemepis', 0, at(3), ms(3)).state;
    s = Nest.packReward(s, { today: at(4), kind: 'liga', id: '2026-11', seed: 's' }).state;
    for (let i = 0; i < 230; i++) s.bal[`zlata|t${i}`] = { ...copy(s.bal['mistr|zemepis']), d: at(5 + i), o: at(5 + i) };
    const later = Nest.parse(copy(s));
    assert.equal(Object.keys(later.bal).length, 200);
    assert.equal(Nest.packReward(later, { today: at(300), kind: 'mistr', id: 'zemepis', seed: 's' }).pack, '');
    assert.ok(Nest.pendingPacks(later).includes('liga|2026-11'), 'neotevřený balíček se nezahodí');
});

test('nemoc vyléčená na telefonu se ze starého zařízení nevrátí', () => {
    const s = careDay(hatched(), 8);
    s.c['e-prvni'].sick = { paraziti: at(5) };
    const old = tablet(s);
    const phone = copy(s);
    phone.c['e-prvni'].cured = { paraziti: at(8) };
    // Starý stav si o tři dny později založí parazity znovu
    old.c['e-prvni'].sick = { paraziti: at(11) };
    for (const [a, b] of [[phone, old], [old, phone]]) assert.deepEqual(ILL(merged(a, b, at(11), ms(11)).c['e-prvni']), []);
    // Nemoc, která přišla dlouho po léku, zůstane
    old.c['e-prvni'].sick = { paraziti: at(40) };
    assert.deepEqual(ILL(merged(phone, old, at(40), ms(40)).c['e-prvni']), ['paraziti']);
});

test('co hráč udělal s tvorem z dárku nebo z vrácené nabídky, druhé zařízení pozdějším příchodem nevrátí', () => {
    const id = '11111111-2222-3333-4444-555555555555';
    const s = hatched();
    s.c['e-prvni'].w = 'wait';
    const row = (hour) => new Date(ms(8, hour)).toISOString();
    const adult = { ...copy(s.c['e-prvni']), w: 'forest', gn: 70, adult: at(5), at: 0, peAt: 0 };
    const egg = { ...copy(start().c['e-prvni']), w: 'sklad', st: at(6), at: 0 };
    // Telefon dárek převzal a tvora dal do hnízda, tablet ho z téhož řádku převezme až o pár hodin později
    for (const [c, move] of [[egg, Nest.moveToNest], [adult, Nest.bringHome]]) {
        const gift = { id, from: 'Ala', creature: 'cizi', payload: { v: 1, c }, created_at: row(8) };
        const phone = Nest.giftIn(s, gift, at(8), ms(8, 9));
        const home = move(phone.state, phone.id, at(8), ms(8, 10));
        assert.ok(home.ok, home.reason);
        const late = Nest.giftIn(tablet(s), gift, at(8), ms(8, 14)).state;
        assert.notEqual(late.c[phone.id].w, 'nest');
        assert.equal(merged(home.state, late, at(8), ms(8, 15)).c[phone.id].w, 'nest');
    }
    // Totéž u stažené nabídky výměny
    s.c.nabidka = { ...adult, at: 5 };
    const offer = Nest.prepareTrade(s, 'nabidka', at(8));
    const trade = { id, key: offer.key, creature: 'nabidka', payload: offer.payload, created_at: row(7) };
    const gone = Nest.reconcileTrades(s, { out: [{ ...trade, status: 'offered' }], acc: [] }, at(8), ms(8, 7)).state;
    assert.equal(gone.c.nabidka.end, 'trade');
    const home = Nest.bringHome(Nest.tradeBack(gone, trade, at(8), ms(8, 9)).state, 'nabidka', at(8), ms(8, 10)).state;
    const late = Nest.tradeBack(tablet(gone), trade, at(8), ms(8, 14)).state;
    assert.equal(late.c.nabidka.w, 'forest');
    assert.equal(merged(home, late, at(8), ms(8, 15)).c.nabidka.w, 'nest');
});
