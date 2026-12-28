// Vzácné vejce za každých 30 dní série Kvízu dne a Dnešních otázek (docs/sovicka/107-hlidani-sklad-datum.md, přání uživatele z 24. 12. 2026).
// Pravidla, která tu nesmí padnout: vejce přijde na 30, 60, 90 a dalších dnech a po přerušení znovu od 30, na dvou zařízeních jen jednou,
// přerušení se nikdy nevyplatí víc než udržení a násobky z doby před nasazením se nepřidávají zpětně.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Sync = require('../bonus-sync.js');
const DailyQuiz = require('../daily-quiz.js');
const Usazeni = require('../nest-usazeni.js');
const { readSource } = require('./source-read.js');

const D0 = '2027-02-01';
const at = (n) => Nest.addDays(D0, n);
const ms = (n) => Date.parse(`${at(n)}T12:00:00Z`);
const copy = (value) => JSON.parse(JSON.stringify(value));
const plain = { grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Tvor', nameAt: 1, pet: '', at: 1000, end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = { ...plain, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: at(-300), hatched: at(-293), w: 'forest', adult: at(-200), col: 'puvodni' };
const stored = (n) => ({ ...plain, gn: 0, name: '', nameAt: 0, eg: { s: 'ovalne-hladke', c: 'modra' }, sp: '', got: at(n), hatched: '', w: 'sklad', st: at(n), adult: '' });
const player = (extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'seriekontrola', start: at(-300), offer: { n: 0, next: '' }, c: { p: adult }, x: {}, g: {}, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'telefon', play: { d: '', n: 0 }, ...extra
});
const tablet = (state) => Nest.parse({ ...copy(state), me: 'tablet' });
const merged = (a, b, n) => Nest.settle(Nest.merge(a, b, at(n), ms(n)), at(n), ms(n)).state;
// Dny od a do b včetně
const span = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => at(a + i));
// Odměna z dohrané hry: played a saved = dny, o kterých zařízení ví; known false = zařízení zná jen délku série (ze serveru)
const play = (state, n, played, { saved = [], game = 'kviz', known = true, streak = DailyQuiz.streakOf(played, at(n), saved) } = {}) =>
    Nest.reward(state, game, { today: at(n), seed: 'hrac', count: 3, streak, now: ms(n), ...(known ? { run: { played, saved } } : {}) });
const RARE = /^(dnes-)?serie\|30(-\d+)?$/;
const rare = (state, prefix = 'serie') => Object.keys(state.g).filter(key => RARE.test(key) && key.startsWith(`${prefix}|`));
const eggs = (r) => r.eggs.filter(e => RARE.test(e.key)).map(e => [e.key, e.days]);
// Vejce ze skladu hned pryč, ať je v něm místo
const clear = (state, n) => { let s = state; for (const id of Nest.stored(s)) s = Nest.sell(s, id, at(n), ms(n)).state; return s; };
// Hraje se podle seznamu dnů; vrací dny, kdy přišlo vejce, a stav
const run = (from, to, playedOn, { state = player(), saved = [], known = true, game = 'kviz' } = {}) => {
    const got = [];
    const played = [];
    let s = state;
    for (let n = from; n <= to; n++) {
        if (!playedOn(n)) continue;
        played.push(at(n));
        const r = play(s, n, played, { saved, known, game });
        for (const [key, days] of eggs(r)) got.push([n, days, key]);
        s = clear(Nest.settle(r.state, at(n), ms(n)).state, n);
    }
    return { got, state: s, played };
};

test('vejce za každých 30 dní série: 30, 60, 90 a dál, po přerušení znovu od 30', () => {
    const { got, state } = run(1, 200, n => n !== 100);
    assert.deepEqual(got.map(([n, days]) => [n, days]), [[30, 30], [60, 60], [90, 90], [130, 30], [160, 60], [190, 90]]);
    assert.deepEqual(got.map(([, , key]) => key), ['serie|30', 'serie|30-2', 'serie|30-3', 'serie|30-4', 'serie|30-5', 'serie|30-6']);
    // Oslava řekne, na kterém dni série čeká další
    assert.deepEqual(play(run(1, 59, () => true).state, 60, span(1, 60)).eggs.map(e => e.next), [90]);
    assert.match(readSource('nest-ui.js'), /Další tě čeká na \$\{egg\.next\}\. dni série\./);
    // Každé vejce je jiné
    assert.equal(new Set(rare(state).map(key => state.g[key].e)).size, 6);
    // Zařízení, které zná jen délku série (ze serveru), dojde ke stejným dnům
    assert.deepEqual(run(1, 200, n => n !== 100, { known: false }).got, got);
    // Dnešní otázky zvlášť
    const both = play(play(player(), 30, span(1, 30)).state, 30, span(1, 30), { game: 'dnes' });
    assert.deepEqual(eggs(both), [['dnes-serie|30', 30]]);
    assert.deepEqual(eggs(play(run(1, 59, () => true, { game: 'dnes' }).state, 60, span(1, 60), { game: 'dnes' })), [['dnes-serie|30-2', 60]]);
});

test('vejce za sérii přes 100 a 365 dní: super vzácná jen jednou, vzácná dál po 30 dnech', () => {
    const { got, state } = run(1, 400, () => true);
    assert.deepEqual(got.map(([n]) => n), Array.from({ length: 13 }, (_, i) => 30 * (i + 1)));
    assert.deepEqual(Object.keys(state.g).filter(key => /^serie\|(100|365)$/.test(key)), ['serie|100', 'serie|365']);
});

test('zachráněný den: počítají se odehrané dny, takže se vejce o ten den posune a dřív nepřijde', () => {
    for (const known of [true, false]) {
        const { got } = run(1, 125, n => ![40, 41, 95].includes(n), { saved: [at(40), at(41), at(95)], known });
        assert.deepEqual(got.map(([n, days]) => [n, days]), [[30, 30], [62, 60], [92, 90], [123, 120]], known ? 'zná dny' : 'zná jen délku');
    }
});

test('zařízení si pamatuje jen posledních 120 dní Kvízu dne: vejce chodí dál po 30 dnech, i když účet zrovna není dostupný', () => {
    for (const account of [true, false]) {
        let s = player();
        const got = [];
        for (let n = 1; n <= 300; n++) {
            const played = span(Math.max(1, n - 119), n);
            const r = play(s, n, played, { streak: account || n % 3 ? n : played.length });
            for (const [key] of eggs(r)) got.push([n, key]);
            s = clear(r.state, n);
        }
        assert.deepEqual(got.map(([n]) => n), Array.from({ length: 10 }, (_, i) => 30 * (i + 1)), account ? 'účet' : 'střídavě bez účtu');
    }
    // Host bez účtu: víc než 120 dní série hra nezná
    let s = player();
    const host = [];
    for (let n = 1; n <= 240; n++) { const r = play(s, n, span(Math.max(1, n - 119), n)); for (const [key] of eggs(r)) host.push([n, key]); s = clear(r.state, n); }
    assert.deepEqual(host.map(([n]) => n), Array.from({ length: 8 }, (_, i) => 30 * (i + 1)));
});

test('přerušení se nikdy nevyplatí víc než udržení a rychleji než jednou za 30 dní vejce nepřijde', () => {
    let seed = 7;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let round = 0; round < 12; round++) {
        const miss = new Set(Array.from({ length: 1 + round % 6 }, () => 1 + Math.floor(rnd() * 240)));
        const { got } = run(1, 240, n => !miss.has(n));
        got.forEach(([n], i) => {
            assert.ok(n >= 30 * (i + 1), `${i + 1}. vejce nejdřív ${30 * (i + 1)}. den`);
            if (i) assert.ok(n - got[i - 1][0] >= 30, `odstup ${got[i - 1][0]} a ${n}`);
        });
    }
    // Dnešní otázky mají sérii v každém tématu: když nejdelší skončí a pokračuje jiná, dřív další vejce nepřijde
    let s = play(player(), 30, span(1, 30), { game: 'dnes' }).state;
    const got = [];
    for (let n = 31; n <= 130; n++) { const r = play(s, n, span(11, n), { game: 'dnes' }); for (const [, days] of eggs(r)) got.push([n, days]); s = clear(r.state, n); }
    assert.deepEqual(got.map(([n]) => n), [60, 90, 120], 'stejně často, jako kdyby první série trvala dál');
});

test('dosavadní hráč: totéž vejce znovu nedostane, násobky před nasazením ani zpětně, další přijde na příštím násobku', () => {
    const FROM = Nest.STREAK_AGAIN_FROM;
    const back = (n) => Nest.addDays(FROM, n);
    const days = (from, to) => { const list = []; for (let n = from; n <= to; n++) list.push(back(n)); return list; };
    // Série běží 75 dní, vejce přišlo 7. 12. 2026 (pravidlo 30 dní tehdy začalo), tedy na 57. dni
    let s = player({ start: back(-200), g: { 'serie|30': { d: '2026-12-07', e: 's-30-stare' }, 'serie|100': { d: '2026-10-01' } } });
    const got = [];
    for (let n = 0; n <= 60; n++) {
        const r = Nest.reward(s, 'kviz', { today: back(n), seed: 'hrac', streak: 75 + n, now: Date.parse(`${back(n)}T12:00:00Z`), run: { played: days(-74, n), saved: [] } });
        for (const [key, label] of eggs(r)) got.push([75 + n, label, key]);
        s = r.state;
    }
    assert.deepEqual(got, [[90, 90, 'serie|30-2'], [120, 120, 'serie|30-3']]);
    // Kdo je v sérii přes 30 dní a vejce ještě nemá, dostane ho hned jako dosud (jedno) a pak na příštím násobku
    let t = player({ start: back(-200) });
    const first = Nest.reward(t, 'kviz', { today: back(3), seed: 'hrac', streak: 78, now: 1, run: { played: days(-74, 3), saved: [] } });
    assert.deepEqual(eggs(first), [['serie|30', 30]]);
    t = first.state;
    assert.deepEqual(eggs(Nest.reward(t, 'kviz', { today: back(4), seed: 'hrac', streak: 79, now: 2, run: { played: days(-74, 4), saved: [] } })), []);
    assert.deepEqual(eggs(Nest.reward(t, 'kviz', { today: back(15), seed: 'hrac', streak: 90, now: 3, run: { played: days(-74, 15), saved: [] } })), [['serie|30-2', 90]]);
});

test('dvě zařízení: stejné vejce se nezdvojí a po delší hře bez spojení nic nechybí', () => {
    const { state: base } = run(1, 59, () => true);
    // 60. den hrál hráč na obou zařízeních dřív, než se potkala
    const phone = play(base, 60, span(1, 60)).state;
    const other = play(tablet(base), 60, span(1, 60), { known: false }).state;
    const m = merged(phone, other, 60);
    assert.deepEqual(rare(m), ['serie|30', 'serie|30-2']);
    assert.deepEqual(rare(merged(other, phone, 60)), rare(m));
    assert.equal(Object.keys(m.c).filter(id => /^s-30-/.test(id) && m.c[id].w === 'sklad').length, 1);
    // Druhé zařízení o vejci neví a sérii pozná až další den
    const late = play(merged(phone, tablet(base), 61), 61, span(1, 61));
    assert.deepEqual(eggs(late), []);
    // Vejce za 60 dní nikdo nedal (den se hrál jinde): přijde při další hře a rytmus zůstane
    const missed = play(base, 63, span(1, 63));
    assert.deepEqual(eggs(missed), [['serie|30-2', 60]]);
    assert.deepEqual(eggs(play(missed.state, 90, span(1, 90))), [['serie|30-3', 90]]);
    // Dva měsíce jen na zařízení, které odměny neposlalo: přijdou obě
    assert.deepEqual(eggs(play(base, 95, span(1, 95))), [['serie|30-2', 60], ['serie|30-3', 90]]);
});

test('dvě zařízení v náhodném pořadí spojení: nikdy víc vejcí než na jednom zařízení', () => {
    let seed = 11;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let round = 0; round < 8; round++) {
        const start = player();
        const dev = [{ s: start, days: [] }, { s: tablet(start), days: [] }];
        const all = [];
        let single = player();
        for (let n = 1; n <= 150; n++) {
            if (rnd() < 0.012) continue; // vynechaný den
            all.push(at(n));
            single = clear(play(single, n, all).state, n);
            const both = rnd() < 0.2;
            for (const d of both ? dev : [dev[rnd() < 0.5 ? 0 : 1]]) { d.days.push(at(n)); d.s = clear(play(d.s, n, [...new Set(d.days)].sort()).state, n); }
            if (rnd() < 0.3) {
                const s = merged(dev[0].s, dev[1].s, n);
                const days = [...new Set([...dev[0].days, ...dev[1].days])];
                dev[0] = { s, days };
                dev[1] = { s: tablet(s), days: [...days] };
            }
        }
        const end = play(merged(dev[0].s, dev[1].s, 151), 151, [...all, at(151)]).state;
        const one = play(single, 151, [...all, at(151)]).state;
        assert.ok(rare(end).length <= rare(one).length, `${round}: ${rare(end).length} a ${rare(one).length}`);
        assert.ok(rare(end).length >= rare(one).length - 1, `${round}: ${rare(end).length} a ${rare(one).length}, nic nechybí`);
        assert.equal(new Set(rare(end).map(key => end.g[key].e)).size, rare(end).length);
    }
});

test('plný sklad: čeká i víc vajec za sérii, přijdou postupně, jak se uvolní místo, a rytmus drží', () => {
    let s = player();
    for (let i = 0; i < Nest.STORE_MAX; i++) s.c[`plno-${i}`] = stored(20);
    s = Nest.parse(s);
    const one = play(s, 30, span(1, 30));
    assert.deepEqual([eggs(one), one.waits], [[], ['serie|30']]);
    const two = play(one.state, 60, span(1, 60));
    assert.deepEqual([eggs(two), two.waits], [[], ['serie|30-2']], 'hra to řekne i u dalšího');
    assert.deepEqual(Nest.streakWaits(two.state), ['serie|30', 'serie|30-2']);
    // Čekání se sloučením nezdvojí
    s = merged(two.state, tablet(one.state), 60);
    assert.deepEqual(Nest.streakWaits(s), ['serie|30', 'serie|30-2']);
    const free = (state, id, n) => Nest.settle(Nest.sell(state, id, at(n), ms(n)).state, at(n), ms(n));
    const first = free(s, 'plno-0', 70);
    assert.deepEqual(first.events.filter(e => e.kind === 'streak-egg').map(e => e.id), [s.g['ceka|serie|30'].e]);
    assert.deepEqual(Nest.streakWaits(first.state), ['serie|30-2']);
    // Prodá se i první vejce za sérii: na jeho místo přijde druhé, pak už žádné
    const second = free(first.state, 'plno-1', 71);
    assert.deepEqual(second.events.filter(e => e.kind === 'streak-egg').map(e => e.id), [s.g['ceka|serie|30-2'].e]);
    assert.ok(!free(second.state, 'plno-2', 72).events.some(e => e.kind === 'streak-egg'));
    // Pozdní doručení příští násobek neposune
    assert.deepEqual(eggs(play(clear(second.state, 72), 90, span(1, 90))), [['serie|30-3', 90]]);
    // Obě místa naráz: jedna věta pro obě
    const pair = Nest.settle(Nest.sell(Nest.sell(s, 'plno-0', at(70), ms(70)).state, 'plno-1', at(70), ms(70)).state, at(70), ms(70));
    assert.equal(pair.events.filter(e => e.kind === 'streak-egg').length, 2);
    assert.equal(Nest.streakEggText('serie', 2), 'Ve skladu je místo a dorazila 2 vzácná vejce za sérii Kvízu dne.');
    assert.equal(Nest.streakEggText('dnes-serie', 5), 'Ve skladu je místo a dorazilo 5 vzácných vajec za sérii Dnešních otázek.');
    assert.equal(Nest.streakEggText('serie'), 'Ve skladu je místo a dorazilo vzácné vejce za sérii Kvízu dne.');
    assert.equal(Nest.streakWaitText('dnes-serie|30-2'), 'Sklad je plný. Vzácné vejce za sérii Dnešních otázek počká, až v něm bude místo.');
});

test('špatné datum: vejce z budoucnosti nezablokuje další na roky, ale napřed vybraná vejce se nevyplatí', () => {
    const { state } = run(1, 30, () => true);
    // Telefon měl datum o rok napřed a bez internetu: druhé vejce má den v budoucnosti
    const wrong = Nest.parse({ ...copy(state), g: { ...copy(state.g), 'serie|30-2': { d: at(400), e: 's-30-2-x' } } });
    const fixed = Usazeni.undoFuture(Nest, wrong, at(50));
    assert.equal(fixed.g['serie|30-2'].d, at(60), 'platí za příští vejce v pořadí');
    assert.deepEqual(eggs(play(fixed, 60, span(1, 60))), [], 'za 60 dní už ho hráč má');
    assert.deepEqual(eggs(play(fixed, 90, span(1, 90))), [['serie|30-3', 90]]);
    // Opravený stav se dalšími opravami nemění a sloučení s neopravenou kopií z účtu dá totéž
    for (const n of [50, 55, 61, 80]) assert.equal(Usazeni.undoFuture(Nest, fixed, at(n)), fixed);
    const remote = Sync.sync({ local: { hnizdo: fixed }, remote: null, meta: null, user: 'u1', now: ms(50), today: at(50), newDevice: () => 'dtest' });
    assert.ok(remote);
    const mend = (s) => Usazeni.undoFuture(Nest, s, at(51));
    assert.equal(Nest.merge(mend(fixed), mend(wrong), at(51), ms(51)).g['serie|30-2'].d, at(60));
    // Tři vejce napřed: další až za všechna
    const far = Nest.parse({ ...copy(state), g: { ...copy(state.g), 'serie|30-2': { d: at(400) }, 'serie|30-3': { d: at(430) }, 'serie|30-4': { d: at(460) } } });
    const calm = mend(far);
    assert.deepEqual(rare(calm).map(key => calm.g[key].d), [at(30), at(60), at(90), at(120)]);
    assert.deepEqual(eggs(play(calm, 120, span(1, 120))), []);
    assert.deepEqual(eggs(play(calm, 150, span(1, 150))), [['serie|30-5', 150]]);
    // Hodiny pozadu: nic navíc
    assert.deepEqual(eggs(play(state, -40, span(-75, -40))), []);
    // app.js při změřeném špatném datu sérii do Hnízda nepošle
    assert.match(readSource('app.js'), /nestClock\.skew\(\) \? \{ streak: 0 \}/);
});

test('klíče a id vajec projdou starší verzí i kontrolami serveru a vejce neprozradí tvora', () => {
    const { state } = run(1, 60, () => true);
    const key = 'serie|30-2';
    const id = state.g[key].e;
    assert.match(id, /^[a-z0-9-]{1,40}$/, 'dar, výměna i Burza');
    assert.match(key, /^[a-z0-9|:-]{1,90}$/, 'starší verze klíč nezahodí');
    const fresh = play(run(1, 59, () => true).state, 60, span(1, 60)).state;
    const c = fresh.c[id];
    assert.equal(c.sp, '', 'co se vylíhne, rozhodne až líhnutí');
    // Základní druh (re.s) určuje jen vzhled skořápky (oddíl 82): název a text jsou pro všechny druhy stejné a nejmenují ho
    const ready = run(1, 59, () => true).state;
    const kinds = new Set();
    const texts = new Set();
    for (let i = 0; i < 60; i++) {
        const r = Nest.reward(ready, 'kviz', { today: at(60), seed: `hrac-${i}`, streak: 60, now: 1, run: { played: span(1, 60), saved: [] } });
        const egg = r.eggs.find(e => e.key === key);
        if (!egg || Nest.isSuperEgg(r.state.c[egg.id].eg)) continue;
        kinds.add(r.state.c[egg.id].re.s);
        texts.add(`${Nest.eggName(r.state.c[egg.id])} ${Nest.originOf(r.state, egg.id).text}`);
    }
    assert.ok(kinds.size > 5, `různé druhy (${kinds.size})`);
    assert.deepEqual([...texts], ['Přírodní vzácné vejce Za sérii v Kvízu dne']);
    assert.equal(Nest.eggTier(c), 'vzacne');
    assert.equal(Nest.originOf(fresh, id).text, 'Za sérii v Kvízu dne');
    // Aplikace posílá dny série, ze kterých se násobek pozná
    const app = readSource('app.js');
    assert.match(app, /nestGame\('kviz', \{ streak, day, run: /);
    assert.match(app, /nestGame\('dnes', \{[^\n]*run: longestRun\(\)/);
    assert.match(readSource('rewards.js'), /Každých 30 dní<\/b><span[^>]*>vzácné vejce do Hnízda</);
});
