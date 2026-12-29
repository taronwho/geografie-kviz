// Rychlá stavba domova (docs/sovicka/164-stavba-domova.md, nest-domov-stavba.js): kdo si domov žádá, materiál jen pro hráče (nekoupí se
// ani neprodá), hry nosí vždy právě to, co chybí, denní strop, tři kroky, stěhování mláděte a uvolnění hnízda, domov napořád,
// sloučení dvou zařízení a starší aplikace, a že texty nejmenují tvory, které hráč nezná.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const D = '2027-01-10';
const plus = (n) => Nest.addDays(D, n);
const fresh = (day = D) => Nest.acceptOffer(Nest.emptyState('dev1'), day, 1).state;
// Vylíhnuté mládě druhu sp v hnízdě na stromě (Nest.parse projde čištěním uložení)
const withKid = (kids, extra = {}) => {
    const s = JSON.parse(JSON.stringify(Nest.devEmpty(fresh(), D, 5).state));
    kids.forEach(([sp, w, day = D], i) => {
        s.c[`t${i}`] = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: Nest.addDays(day, -9), hatched: day, st: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: `Pták${i}`, nameAt: 0, pet: '', at: 10 + i, w };
    });
    return Nest.parse({ ...s, ...extra });
};
const matsOf = (state) => Object.fromEntries(Nest.HOME_MATS.map(m => [m, Nest.balance(state).items[m] || 0]).filter(([, n]) => n));
const total = (state) => Object.values(matsOf(state)).reduce((n, k) => n + k, 0);
let step = 0;
// Jedna dohraná hra: výzva dá kus na domov a nic víc z materiálu ne (lípa se nestaví, jen peříčka a kus pro ni), po vyčerpání duel
const play = (state, day) => { const s = JSON.parse(JSON.stringify(state)); return { state: s, got: Nest.homeDrop(s, day, 'hra', `hra|${++step}`) }; };

test('tabulka staveb: každý pták, který na strom nepatří, má domov, důvod a tři kroky po čtyřech kusech', () => {
    assert.equal(Nest.HOME_MATS.length, 7);
    for (const id of Nest.HOME_MATS) {
        const item = Nest.ITEMS[id];
        assert.ok(item.mat && item.bound && item.tier === 'mat' && !item.price && item.note, id);
        assert.ok(!Nest.ITEM_IDS.includes(id) && !Nest.MARKET_ITEM_IDS.includes(id) && !Nest.MARKET_ITEMS.includes(id), `${id} se nekoupí, neprodá ani nedaruje`);
        assert.ok(require('node:fs').existsSync(require('node:path').join(__dirname, '..', Nest.itemArt(id))), `${id} má ikonu`);
    }
    const names = Nest.SPECIES_IDS.map(sp => Nest.SPECIES[sp]);
    for (const id of Nest.STAVBY_IDS) {
        const { for: who, kroky } = Nest.STAVBY[id];
        assert.ok(Nest.isDomov(id), id);
        assert.equal(kroky.length, Nest.HOME_STEPS);
        for (const [sp, why] of Object.entries(who)) {
            assert.ok(Nest.DOMOVY[id].hosts.includes(sp), `${sp} může bydlet v ${id}`);
            assert.ok(why.startsWith(Nest.SPECIES[sp].name.split(' ')[0]) && /\.$/.test(why), why);
        }
        for (const krok of kroky) {
            assert.equal(Object.values(krok.need).reduce((n, k) => n + k, 0), 4, `${id}: ${krok.name}`);
            assert.ok(Object.keys(krok.need).every(m => Nest.HOME_MATS.includes(m)));
            assert.ok(krok.name.length <= 20 && krok.text.length <= 70 && /\.$/.test(krok.text) && !/…|\.\.\./.test(krok.text), krok.text);
            // Kroky nejmenují žádného tvora: hráč neví, kdo další ve hře je
            for (const s of names) assert.ok(!krok.text.toLowerCase().includes(s.short.toLowerCase()), `${krok.text} × ${s.short}`);
        }
    }
    // Materiál v textu kroku odpovídá tomu, co krok stojí
    const word = { hlina: /hlín/i, oblazky: /obláz|kamen/i, 'sucha-trava': /tráv/i, 'spadane-listi': /list/i, orobinec: /orobin/i, kapradi: /kaprad/i, proutky: /proutk/i };
    for (const id of Nest.STAVBY_IDS) for (const krok of Nest.STAVBY[id].kroky) {
        for (const m of Object.keys(krok.need)) assert.match(`${krok.name} ${krok.text}`, word[m], `${id}: ${krok.name}`);
    }
    // Kdo na stromě hnízdí, domov nežádá
    for (const sp of ['tukan', 'ara', 'cervenka', 'sycek', 'postolka']) assert.deepEqual(Nest.homesFor(sp), [], sp);
});

test('bez ptáka ze země se nic nemění: žádné kusy, žádná stavba, vejce nic neprozradí', () => {
    let s = fresh();
    const out = play(s, D);
    assert.deepEqual(matsOf(out.state), {});
    assert.equal(Nest.homeInfo(s, D), null);
    // Vejce kachny (druh má už v sobě) stavbu neotevře, dokud se nevylíhne
    s = Nest.devEgg(Nest.devEmpty(s, D, 2).state, D, { s: 'ovalne-hladke', sp: 'kachna' }, 3).state;
    assert.equal(Nest.homeInfo(s, D), null);
    assert.deepEqual(Nest.homesToBuild(s), []);
    assert.deepEqual(matsOf(play(s, D).state), {});
});

test('hry nosí vždy právě to, co chybí, nejvýš pět kusů denně; péče a Soví les po jednom navíc', () => {
    let s = withKid([['kachna', 'nest']]);
    const info = Nest.homeInfo(s, D);
    assert.equal(info.id, 'jezirko');
    assert.deepEqual([info.stage, info.got, info.total, info.pct, info.can], [0, 0, 12, 0, false]);
    assert.deepEqual(info.kids, ['t0']);
    assert.equal(info.why.length, 1);
    const seen = [];
    for (let i = 0; i < 9; i++) { const r = play(s, D); s = r.state; seen.push(r.got); }
    assert.equal(total(s), Nest.HOME_DAY_CAP, 'strop dne');
    assert.equal(Nest.homeMatsOn(s, D), 5);
    // První čtyři oblázky (první krok), pátý už orobinec na druhý krok
    assert.deepEqual(matsOf(s), { oblazky: 4, orobinec: 1 });
    assert.equal(seen.filter(Boolean).length, 5);
    assert.ok(Nest.homeInfo(s, D).can, 'první krok už jde postavit');
    const pece = Nest.homeDrop(s, D, 'pece');
    assert.deepEqual(pece, { orobinec: 1 });
    assert.equal(Nest.homeDrop(s, D, 'pece'), null, 'péče jen jednou denně');
    assert.deepEqual(Nest.homeDrop(s, D, 'les'), { orobinec: 1 });
    assert.equal(Nest.homeMatsOn(s, D), 5, 'péče a les se do stropu her nepočítají');
    // Když je materiál na celou stavbu, víc už nepadá
    let day = 1;
    while (total(s) < 12) { s = play(s, plus(day)).state; s = play(s, plus(day)).state; s = play(s, plus(day)).state; day++; }
    assert.equal(total(s), 12);
    assert.deepEqual(matsOf(s), { oblazky: 4, orobinec: 6, 'sucha-trava': 2 });
    assert.deepEqual(matsOf(play(s, plus(day)).state), matsOf(s));
});

test('kusy jsou v okně odměny: Kvíz dne dva, výzva jeden, vlastní klíč ve stavu', () => {
    const s = withKid([['kachna', 'nest']]);
    const quiz = Nest.reward(s, 'kviz', { today: D, seed: 'testseed', now: 5, count: 10, total: 10 });
    assert.equal(quiz.grant.i.oblazky, 2);
    assert.equal(matsOf(quiz.state).oblazky, 2);
    assert.equal((quiz.state.g[quiz.grant.key].i || {}).oblazky, undefined, 'odměna hry kus neobsahuje, starší aplikace ji nezahodí');
    const duel = Nest.reward(quiz.state, 'vyzva', { today: D, seed: 'testseed', now: 6 });
    assert.equal(duel.grant.i.oblazky, 1);
    // Podruhé za stejný kvíz nic
    assert.equal(Nest.reward(quiz.state, 'kviz', { today: D, seed: 'testseed', now: 7 }).grant, null);
    assert.equal(matsOf(Nest.reward(quiz.state, 'kviz', { today: D, seed: 'testseed', now: 7 }).state).oblazky, 2);
});

test('stejná hra na dvou zařízeních dá kus jen jednou, sloučení nic neztratí', () => {
    const s = withKid([['labut', 'nest']]);
    const a = JSON.parse(JSON.stringify(s));
    const b = JSON.parse(JSON.stringify(s));
    assert.deepEqual(Nest.homeDrop(a, D, 'hra', 'duel|77'), { oblazky: 1 });
    assert.deepEqual(Nest.homeDrop(b, D, 'hra', 'duel|77'), { oblazky: 1 });
    assert.deepEqual(Nest.homeDrop(b, D, 'hra', 'duel|78'), { oblazky: 1 });
    assert.equal(total(Nest.merge(a, b)), 2);
    assert.equal(total(Nest.merge(b, a)), 2);
});

const buildAll = (state, id, kid = '', from = 1) => {
    let s = state;
    for (let i = 0; i < 40 && total(s) < 12; i++) s = play(s, plus(from + Math.floor(i / 5))).state;
    let last = null;
    for (let i = 0; i < 3; i++) { last = Nest.buildHome(s, plus(9), id, kid, 9000 + i); assert.ok(last.ok, last.reason); s = last.state; }
    return last;
};

test('tři kroky postaví domov, mládě se přestěhuje, hnízdo je volné a domov zůstane navždy', () => {
    const s = withKid([['snezna', 'nest']]);
    const early = Nest.buildHome(s, D, 'tundra', 't0', 50);
    assert.ok(!early.ok);
    assert.match(early.reason, /chybí materiál/);
    const out = buildAll(s, 'tundra', 't0');
    assert.deepEqual([out.done, out.moved, out.from, out.stage], [true, 't0', 'nest', 3]);
    let after = Nest.parse(JSON.parse(JSON.stringify(out.state)));
    assert.equal(after.c.t0.w, 'tundra');
    assert.equal(Nest.homeId(after, 'nest'), '');
    assert.equal(total(after), 0, 'materiál je spotřebovaný');
    assert.ok(Nest.ownedDomovy(after).has('tundra') && Nest.homeBuilt(after, 'tundra'));
    assert.equal(Nest.homeInfo(after, plus(9)), null);
    assert.ok(!Nest.buildHome(after, plus(9), 'tundra', '', 9100).ok, 'podruhé se nestaví');
    // Domov nezmizí, ani když v něm nikdo není
    delete after.c.t0;
    after = Nest.parse(after);
    assert.ok(Nest.ownedDomovy(after).has('tundra'));
});

test('kdo domov už má, nic nestaví a další mládě se nastěhuje rovnou', () => {
    // Axolotl dá Lesní jezírko, kachna ho proto stavět nemusí
    const s = withKid([['axolotl', 'jezirko'], ['kachna', 'nest']]);
    assert.ok(Nest.ownedDomovy(s).has('jezirko'));
    assert.deepEqual(Nest.homesToBuild(s), []);
    assert.equal(Nest.homeWanted(s, s.c.t1), '');
    // Postavený domov: nově vylíhnutý pták téže skupiny se do něj přestěhuje jako do každého získaného domova
    let built = withKid([['kulik', 'wait']], { bd: { 'tundra|1': D, 'tundra|2': D, 'tundra|3': D } });
    assert.equal(Nest.placeFor(built, built.c.t0), 'tundra');
    built = Nest.settle(built, plus(1), 77).state;
    assert.ok(Nest.canPlace(built, built.c.t0, 'tundra') || built.c.t0.w === 'tundra');
});

test('dva domovy naráz: rozestavěný má přednost, materiál se počítá po řadě', () => {
    let s = withKid([['kachna', 'nest', D], ['pav', 'tajne1', plus(1)]]);
    assert.deepEqual(Nest.homesToBuild(s), ['jezirko', 'hrad']);
    assert.deepEqual(Nest.homeInfo(s, D).list, ['jezirko', 'hrad']);
    assert.equal(Nest.homeInfo(s, D, 'hrad').id, 'hrad');
    s = Nest.parse({ ...s, bd: { ...s.bd, 'hrad|1': D } });
    assert.deepEqual(Nest.homesToBuild(s), ['hrad', 'jezirko']);
});

test('dospělý se nestěhuje, stavba ale zůstane otevřená i bez mláděte', () => {
    const s = withKid([['husa', 'forest']]);
    s.c.t0.grown = Array.from({ length: 70 }, (_, i) => Nest.addDays(D, i - 80)); s.c.t0.gn = 70;
    const out = buildAll(Nest.parse(s), 'dvorek');
    assert.deepEqual([out.done, out.moved], [true, '']);
    assert.equal(out.state.c.t0.w, 'forest');
});

test('sloučení: kroky z obou zařízení zůstanou; starší aplikace kroky zahodí, sloučení je vrátí', () => {
    const s = withKid([['emu', 'nest']]);
    const a = Nest.parse({ ...JSON.parse(JSON.stringify(s)), bd: { 'haj|1': D } });
    const b = Nest.parse({ ...JSON.parse(JSON.stringify(s)), bd: { 'haj|1': D, 'haj|2': plus(1) } });
    assert.deepEqual(Nest.merge(a, b).bd, { 'haj|1': D, 'haj|2': plus(1) });
    assert.deepEqual(Nest.merge(b, a).bd, { 'haj|1': D, 'haj|2': plus(1) });
    // Nesmyslné klíče čištění zahodí
    assert.deepEqual(Nest.parse({ ...s, bd: { 'haj|4': D, 'kra|1': D, 'haj|1': 'x', 'haj|2': D } }).bd, { 'haj|2': D });
});

test('odměny z duelu a z Dobývání přidají kus na domov, i když je lípa i skála postavená', () => {
    const all = Object.fromEntries([...Array(6)].flatMap((_, i) => { const k = i % 2 ? `${Math.ceil(i / 2)}` : `${i / 2 + 0.5}`; return [[`lipa|${k}`, D], [`skala|${k}`, D]]; }));
    const s = withKid([['papuchalk', 'nest']], { bd: all });
    assert.equal(Nest.homeInfo(s, D).id, 'utes');
    const offer = Nest.duelOffer(s, 'medium', D);
    assert.ok(offer && offer.mats >= 1, JSON.stringify(offer));
});

test('duel a Dobývání: kus je v odměně, ve stavu pod vlastním klíčem a stejná hra ho nedá dvakrát', () => {
    const s = withKid([['papuchalk', 'nest']]);
    const ms = Date.parse(`${D}T12:00:00Z`);
    const duel = Nest.duelReward(s, { id: 'hra1', level: 'medium', result: 'win', at: ms }, { today: D, day: D, now: ms });
    assert.equal(duel.got.i.oblazky, 1);
    assert.equal(matsOf(duel.state).oblazky, 1);
    const lost = Nest.duelReward(s, { id: 'hra2', level: 'medium', result: 'loss', at: ms }, { today: D, day: D, now: ms });
    assert.deepEqual(matsOf(lost.state), {}, 'prohra kus nedá');
    const war = Nest.conquestReward(duel.state, { id: 'mapa1', place: 2, share: 100, at: ms }, { today: D, day: D, now: ms });
    assert.equal(war.got.i.oblazky, 1);
    assert.equal(matsOf(war.state).oblazky, 2);
    for (const again of [Nest.duelReward(war.state, { id: 'hra1', level: 'medium', result: 'win', at: ms }, { today: D, day: D, now: ms }), Nest.conquestReward(war.state, { id: 'mapa1', place: 2, share: 100, at: ms }, { today: D, day: D, now: ms })]) {
        assert.equal(matsOf(again.state).oblazky, 2);
    }
});
