// Karetní duel proti lidem: spojení telefonu (duel-lide.js) se skutečnou logikou serveru (supabase/functions/duel/sluzba.mjs) nad databází
// v paměti (tests/duel-lide-pamet.js). Čas i síť řídí test: ztracená žádost, ztracená odpověď, pomalá odpověď, zpráva dvakrát, výpadek
// a hra, která je mezitím dál.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./duel-lide-db.js');
const Lide = require('../duel-lide.js');
const Duel = require('../duel.js');
const Vyber = require('../duel-vyber-ui.js');
const Motor = require('../scripts/duel-motor.js');

const { DAY } = L;
const { built, MOTOR, A, B, plain, world } = require('./duel-lide-telefony.js');
// Jeden tah telefonu podle toho, co hráč vidí. Vrací, jestli se něco stalo. steps = co by obrazovka přehrála
const drain = (p) => { p.steps = p.steps || []; let any = false; for (let m = p.game.take(); m; m = p.game.take()) { p.steps.push(...m.steps); any = true; } return any; };
const move = async (w, p, n, good = true) => {
    const g = p.game;
    const any = drain(p);
    if (g.over || g.closed()) return any;
    // Otázku, kterou server nemá (vypršel výběr okruhu, ztratila se), telefon pošle znovu
    const q = g.view.phase === 'question' && g.view.cur === 0 ? g.asked() : null;
    if (g.view.phase === 'question' && g.view.cur === 0 && !q) { g.question(L.question(g.view.q.opts[g.view.q.pick].t, 100 + n), n % 4); return true; }
    const next = L.nextMove({ view: g.view, q }, n, good);
    if (!next) return any;
    let [action] = next;
    if (action.type === 'topic') {
        const { data, correct } = action;
        const r = g.act({ type: 'topic', i: action.i });
        assert.ok(!r.error, r.error);
        p.steps.push(...r.steps);
        g.question(data, correct);
        return true;
    }
    if (action.type === 'answer') {
        const i = good ? q.correct : (q.correct + 1) % 4;
        action = { type: 'answer', i, correct: i === q.correct };
    }
    const r = g.act(action);
    assert.ok(!r.error, `${JSON.stringify(action)}: ${r.error}`);
    if (r.wait) { const x = await w.wait(r.wait); p.steps.push(...x.steps); } else p.steps.push(...r.steps);
    return true;
};
// Hraje, dokud hra neskončí nebo until neřekne dost
const playOn = async (w, until = () => false, max = 900) => {
    for (let n = 0; n < max; n++) {
        for (const [i, p] of w.phones.entries()) { drain(p); if (until()) return n; await move(w, p, n, i === 0 || n % 3 > 0); if (until()) return n; }
        if (w.phones.every(p => p.game.over)) return n;
        await w.run(700);
    }
    throw new Error(`hra neskončila: ${JSON.stringify(w.phones.map(p => ({ phase: p.game.view.phase, cur: p.game.view.cur, n: p.game.view.n, q: p.game.q && p.game.q.stav, clock: p.game.clock && [p.game.clock.faze, p.game.clock.moje, p.game.clock.until - w.db.clock.t], pending: p.game.pending(), gone: p.gone, last: p.sent.at(-1).co, ago: w.db.clock.t - p.sent.at(-1).at })))}`);
};
const turnOf = (w) => w.phones.findIndex(p => p.game.view.cur === 0 && p.game.view.phase !== 'mulligan');

test('spojení: přihlášení, obnovení po 401, kód chyby z databáze a obecná věta', async () => {
    const log = [];
    let answers = [];
    const link = Lide.connect({
        auth: () => ({ accessToken: async (fresh) => (fresh ? 'novy' : 'stary') }), config: () => ({ supabaseUrl: 'https://proj.supabase.co/', supabaseAnonKey: 'anon' }),
        fetch: async (url, options) => { log.push([url, options.headers.Authorization, JSON.parse(options.body)]); const [status, body] = answers.shift(); return { status, ok: status < 400, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) }; }
    });
    answers = [[401, { message: 'JWT expired' }], [200, { pristup: true }]];
    assert.deepEqual(await link.rpc('duel_home', { p_motor: null }), { pristup: true });
    assert.deepEqual(log, [['https://proj.supabase.co/rest/v1/rpc/duel_home', 'Bearer stary', { p_motor: null }], ['https://proj.supabase.co/rest/v1/rpc/duel_home', 'Bearer novy', { p_motor: null }]]);
    answers = [[400, { message: 'Nejdřív si připrav balíček.', details: 'balicek' }]];
    await assert.rejects(link.rpc('duel_invite', {}), e => e.kod === 'balicek' && e.message === 'Nejdřív si připrav balíček.');
    answers = [[404, { message: 'Could not find the function', details: 'Searched for the function public.duel_home' }]];
    await assert.rejects(link.rpc('duel_home', {}), e => e.kod === 'server' && e.status === 404 && e.message === Lide.BAD_LINK, 'cizí text se hráči neukáže');
    // Funkce vrací i chybu jako odpověď, stránka brány ne
    answers = [[403, { ok: false, chyba: { kod: 'cizi', text: 'Tahle hra není tvoje.' } }]];
    assert.equal((await link.call({ co: 'hra' })).chyba.kod, 'cizi');
    answers = [[502, '<html>Bad gateway</html>']];
    await assert.rejects(link.call({ co: 'hra' }), e => e.kod === 'server');
    const out = Lide.connect({ auth: () => ({ accessToken: async () => null }), config: () => ({}), fetch: async () => { throw new Error('nemá se volat'); } });
    await assert.rejects(out.rpc('duel_home', {}), e => e.kod === 'prihlas');
});

test('pozvánka: kamarád ji vidí, připravuje se, přijme a oba jsou ve stejné hře', async () => {
    const w = await world();
    const [a, b] = w.phones;
    const [la, lb] = [a.lobby(), b.lobby()];
    const choice = async (lobby, uid) => { const offer = await w.wait(lobby.offer()); return Vyber.autofill(uid === A ? L.playerNest() : L.nestOf({}), DAY, { seed: offer.seminko, pick: null, picks: [], others: [], looks: {} }); };
    // Bez balíčku pozvat nejde
    await assert.rejects(w.wait(la.invite(B)), e => e.kod === 'balicek');
    await w.wait(la.deck(await choice(la, A)));
    assert.deepEqual(await w.wait(la.invite(B)), { ceka: true });
    await w.run(100);
    assert.equal(la.mine().stav, 'ceka');
    lb.start();
    await w.run(200);
    const [invite] = lb.home().zvou;
    assert.deepEqual([invite.od.display_name, invite.verze], ['Karel', 'stejna']);
    await w.wait(lb.preparing(invite.id));
    await w.run(5200);
    assert.equal(la.mine().stav, 'pripravuje');
    await w.wait(lb.deck(await choice(lb, B)));
    const { hra } = await w.wait(lb.accept(invite.id));
    await w.run(5200);
    assert.deepEqual([la.mine().stav, la.mine().hra], ['prijata', hra]);
    la.stop(); lb.stop();
    for (const p of w.phones) assert.equal((await w.wait(p.play(hra).enter())).stav, 'hraje');
});

test('pozvánka: odmítnutí, zrušení, křížem a zavřená aplikace do 45 sekund', async () => {
    const w = await world();
    const [a, b] = w.phones;
    const [la, lb] = [a.lobby(), b.lobby()];
    for (const p of w.phones) assert.ok((await L.prepare(w.db, w.server, p.uid, p.uid === A ? L.playerNest() : null, MOTOR)).ok);
    const see = async () => { await w.wait(lb.load()); return lb.home().zvou; };
    await w.wait(la.invite(B));
    await w.wait(lb.refuse((await see())[0].id));
    await w.run(5200);
    assert.equal(la.mine().stav, 'odmitnuta');
    await w.wait(la.invite(B));
    assert.equal((await see()).length, 1);
    await w.wait(la.cancel());
    assert.equal(la.mine(), null);
    assert.equal((await see()).length, 0);
    // Dokud se zvoucí ptá, pozvánka žije. Když aplikaci zavře, do 45 sekund zmizí
    await w.wait(la.invite(B));
    await w.run(120000);
    assert.equal((await see()).length, 1);
    la.stop();
    await w.run(39000);
    assert.equal((await see()).length, 1);
    await w.run(6500);
    assert.equal((await see()).length, 0);
    await assert.rejects(w.wait(lb.accept(w.db.invites.at(-1).id)), e => e.kod === 'pryc' && e.message === 'Pozvánka už neplatí.');
    // Oba zvou jeden druhého: druhé pozvání hru rovnou začne
    await w.wait(la.invite(B));
    const cross = await w.wait(lb.invite(A));
    assert.match(cross.hra, /^[0-9a-f-]{36}$/);
    la.stop(); lb.stop();
});

test('balíček: Hnízdo se nejdřív uloží, prázdná verze karet hru nezačne', async () => {
    const w = await world();
    const [a] = w.phones;
    await assert.rejects(w.wait(a.lobby({ motor: '' }).deck({})), e => e.kod === 'verze');
    await assert.rejects(w.wait(a.lobby({ saveNest: async () => false }).deck({})), e => e.kod === 'hnizdo');
    assert.equal(a.sent.filter(x => x.co === 'balicek').length, 0, 'bez uloženého Hnízda se nic neposílá');
    await assert.rejects(w.wait(a.lobby({ motor: 'f'.repeat(32) }).deck({})), e => e.kod === 'verze' && /Vyšly nové karty/.test(e.message));
});

test('celá partie: co telefon ukázal, sedí se serverem, nic se nesrovnává a oba mají stejný konec', async () => {
    const sum = { calls: 0, actions: 0 };
    for (let round = 0; round < 3; round++) {
        const w = await world({ nests: round % 2 ? { [A]: null, [B]: L.playerNest() } : undefined });
        const hra = await w.start();
        await playOn(w);
        for (const [side, p] of w.phones.entries()) {
            await w.run(4000);
            assert.deepEqual(p.fixes, [], 'telefon počítal stejně jako server');
            assert.deepEqual(plain(p.game.view), plain(w.truth(hra, side)));
            assert.ok(p.steps.some(s => s.events.some(e => e.side === 1 && e.type === 'play')), 'soupeřovy karty přišly i s přehráním');
        }
        const [x, y] = w.phones.map(p => p.game.over.vysledek);
        assert.ok({ win: 'loss', loss: 'win', draw: 'draw' }[x] === y, `${x} a ${y}`);
        const calls = w.phones.flatMap(p => p.tahy());
        sum.calls += calls.length;
        sum.actions += calls.reduce((n, c) => n + c.body.akce.length, 0);
        assert.ok(calls.some(c => c.body.akce.length === 1 && c.body.akce[0].type === 'topic' && c.body.akce[0].data), 'okruh a otázka jdou jedním voláním');
    }
    // Karty jdou v dávkách: volání serveru je výrazně méně než akcí (běžně kolem 0,65, bez dávek 1). Počítá se ze všech partií
    // dohromady: na vytíženém počítači odpovídá server později a v jedné krátké partii vyšlo i 0,9
    assert.ok(sum.calls < sum.actions * 0.9, `${sum.calls} volání na ${sum.actions} akcí`);
});

test('ztracená žádost i ztracená odpověď: totéž volání znovu, provede se jednou a nic neposkočí', async () => {
    const w = await world();
    const hra = await w.start();
    let n = 0;
    const lost = ['tam', '', 'zpet', '', 'chyba', ''];
    for (const p of w.phones) p.net = (co) => (co === 'tah' ? { ztrata: lost[(n += 1) % lost.length] } : {});
    await playOn(w, undefined, 1500);
    for (const p of w.phones) p.net = () => ({});
    await w.run(8000);
    const keys = new Map();
    for (const p of w.phones) for (const c of p.tahy()) { const text = JSON.stringify([c.body.ver, c.body.akce]); assert.ok(!keys.has(c.body.klic) || keys.get(c.body.klic) === text, 'pod stejným číslem odchází přesně totéž'); keys.set(c.body.klic, text); }
    assert.ok(w.phones.reduce((sum, p) => sum + p.tahy().length, 0) > keys.size, 'něco se opravdu opakovalo');
    for (const [side, p] of w.phones.entries()) assert.deepEqual(plain(p.game.view), plain(w.truth(hra, side)));
    assert.ok(w.phones[0].game.over && w.phones[1].game.over);
});

test('ztracená odpověď na předvídatelnou akci: opakování ji potvrdí bez poskočení, tah navíc nevznikne', async () => {
    const w = await world();
    const hra = await w.start();
    await playOn(w, () => w.phones.some(p => p.game.view.phase === 'topic' && p.game.view.cur === 0 && !p.game.pending()));
    const p = w.phones[turnOf(w)];
    let first = true;
    p.net = (co) => (co === 'tah' && first ? ((first = false), { ztrata: 'zpet' }) : {});
    const ver = w.db.games.get(hra).ver;
    await move(w, p, 1);
    await w.run(Lide.CALL_MS + 2000);
    assert.equal(p.tahy().filter(x => x.body.ver === ver).length, 2);
    assert.equal(w.db.games.get(hra).ver, ver + 1, 'server provedl akci jednou');
    assert.deepEqual(p.fixes, []);
    assert.equal(p.game.q.stav, 'odpovida');
    assert.equal(p.game.view.phase, 'question');
});

test('pomalá odpověď: první pokus dorazí až po druhém, platí jednou', async () => {
    const w = await world();
    const hra = await w.start();
    await playOn(w, () => w.phones.some(p => p.game.view.phase === 'topic' && p.game.view.cur === 0 && !p.game.pending()));
    const p = w.phones[turnOf(w)];
    let n = 0;
    p.net = (co) => (co === 'tah' ? { zpet: (n += 1) === 1 ? 14000 : 5000 } : {});
    const ver = w.db.games.get(hra).ver;
    await move(w, p, 2);
    await w.run(20000);
    assert.equal(w.db.games.get(hra).ver, ver + 1);
    assert.equal(p.tahy().filter(x => x.body.ver === ver).length, 2);
    assert.deepEqual(p.fixes, []);
    // Spojení se hlásí jen při opakovaném výpadku, jedna pomalá odpověď hráče neplaší
    assert.deepEqual(p.links, []);
});

test('posun: tah mezitím vypršel, neodeslané karty propadnou a obrazovka se srovná podle serveru', async () => {
    const w = await world();
    const hra = await w.start();
    await playOn(w, () => w.phones.some(p => p.game.view.phase === 'main' && p.game.view.cur === 0 && !p.game.pending() && Duel.legalActions(p.game.view, 0).some(a => a.type === 'play')));
    const i = turnOf(w);
    const [p, other] = [w.phones[i], w.phones[1 - i]];
    // Telefon přijde o síť, zahraje kartu a čas mezitím vyprší
    p.net = () => ({ ztrata: 'chyba' });
    const cards = Duel.legalActions(p.game.view, 0).filter(a => a.type === 'play');
    const sure = cards.find(a => Lide.predict(p.game.view, a).sure);
    if (sure) assert.ok(!p.game.act(sure).error);
    await w.run(70000);
    drain(other);
    assert.ok(p.links.includes(false), 'hráč se dozví, že spojení nejde');
    p.net = () => ({});
    await w.run(12000);
    while (p.game.take()) { /* nic */ }
    assert.equal(p.game.view.cur, 1, 'na tahu je soupeř');
    assert.deepEqual(plain(p.game.view), plain(w.truth(hra, i)));
    assert.equal(p.links.at(-1), true);
    assert.equal(p.game.pending(), false);
});

test('hráč, který se neozývá: telefon se po čase zeptá serveru a po druhém prázdném tahu prohraje', async () => {
    const w = await world();
    await w.start();
    await playOn(w, () => w.phones.some(p => p.game.view.phase === 'topic' && p.game.view.cur === 0 && !p.game.pending()));
    const i = turnOf(w);
    const [p, other] = [w.phones[i], w.phones[1 - i]];
    // Telefon na tahu je zavřený, druhý se jen ptá. Druhý hráč ve svém tahu hraje dál
    p.game.close();
    for (let n = 0; n < 400 && !other.game.over; n++) { await move(w, other, n); await w.run(1000); }
    assert.equal(other.game.over.vysledek, 'win');
    assert.equal(other.game.over.proc, 'idle');
});

test('čas tahu soupeře: zbytek téhle části a všech dalších, druhý prázdný tah se pozná', () => {
    const t = { MAIN: 60000, IDLE: 30000, NET: 3000, LOAD: 8000 };
    assert.equal(Lide.turnLeft({ faze: 'main', until: 41000 }, null, 1000), 40000 + t.NET);
    assert.equal(Lide.turnLeft({ faze: 'topic', until: 1000 }, null, 5000), t.NET + t.LOAD + t.NET + t.IDLE + t.NET);
    assert.equal(Lide.turnLeft({ faze: 'question', until: 11000 }, { stav: 'odpovida' }, 1000), 10000 + t.NET + t.MAIN + t.NET);
    assert.equal(Lide.lastChance({ faze: 'topic', ms: 10000 }), false);
    assert.equal(Lide.lastChance({ faze: 'topic', ms: 15000 }), true);
});

test('odpočet po přehrání: hodiny začnou, až doběhne soupeřův tah, nikdy ne déle než termín serveru', async () => {
    const w = await world();
    await w.start();
    await playOn(w, () => w.phones.some(p => p.game.view.phase === 'topic' && p.game.view.cur === 0 && !p.game.pending()));
    const g = w.phones[turnOf(w)].game;
    assert.equal(g.clock.watch, true);
    const { until, ms } = g.clock;
    assert.equal(ms, 10000);
    const now = w.db.clock.t;
    assert.equal(g.startClock().end, Math.min(until, now + ms));
    assert.equal(g.startClock().end, Math.min(until, now + ms), 'podruhé se nezačíná znovu');
});

test('vzdát se jde i na tahu soupeře a s neodeslanou kartou, hra na jiném zařízení telefon odpojí', async () => {
    const w = await world();
    const hra = await w.start();
    await playOn(w, () => w.phones.some(p => p.game.view.phase === 'question' && p.game.view.cur === 0));
    const i = turnOf(w);
    const other = w.phones[1 - i];
    while (other.game.take()) { /* nic */ }
    const r = await w.wait(other.game.concede());
    assert.ok(r.state.phase === 'over' && other.game.over.vysledek === 'loss' && other.game.over.proc === 'concede');
    await w.run(16000);
    while (w.phones[i].game.take()) { /* nic */ }
    assert.equal(w.phones[i].game.over.vysledek, 'win');
    assert.equal(w.db.games.get(hra).status, 'konec');

    const x = await world();
    const hra2 = await x.start();
    x.db.games.get(hra2).players[0].device = 'jiny-telefon';
    await x.run(4000);
    assert.deepEqual(x.phones[0].gone, { kod: 'jinde', text: 'Hraješ na jiném zařízení.' });
    assert.equal(x.phones[0].game.closed(), true);
});

test('náhodná síť: ztráty, zpoždění a přeházené odpovědi, celá hra dopadne stejně jako na serveru', async () => {
    for (let round = 1; round <= 4; round++) {
        const w = await world();
        const hra = await w.start();
        let s = round * 7919;
        const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
        for (const p of w.phones) p.net = () => { const r = rnd(); return { tam: 30 + rnd() * 900, zpet: 30 + rnd() * (r < 0.1 ? 9000 : 900), ztrata: r > 0.93 ? 'tam' : r > 0.87 ? 'zpet' : r > 0.8 ? 'chyba' : '' }; };
        await playOn(w, undefined, 2500);
        for (const p of w.phones) p.net = () => ({});
        await w.run(20000);
        for (const [side, p] of w.phones.entries()) { while (p.game.take()) { /* nic */ } assert.deepEqual(plain(p.game.view), plain(w.truth(hra, side)), `kolo ${round}`); assert.ok(p.game.over); assert.equal(p.gone, null); }
    }
});

// 24. 12. 2026: havran 3/4 → 2/5 a kareta 5 → 6 luceren. Kdo aplikaci uprostřed hry zavře a otevře už s novými kartami, hru dohraje na starých
test('změna čísel karet uprostřed hry: hra se dohraje na své verzi, telefon s novými kartami se srovnává podle serveru', async () => {
    const older = built.motor.code.replace(/(havran: \{ g: 'ptak', t: 'B', c: 3, )a: 2, h: 5/, '$1a: 3, h: 4').replace(/(kareta: \{ g: 'plaz', t: 'V', )c: 6/, '$1c: 5');
    const [rows, now] = [older, built.motor.code].map(code => Motor.loadBox(code).MudrlantDuelKatalog.SPECIES);
    assert.deepEqual([rows.havran.a, rows.havran.h, rows.kareta.c, now.havran.a, now.havran.h, now.kareta.c], [3, 4, 5, 2, 5, 6]);
    const otisk = Motor.hashOf(older);
    const bundles = { ...built, motor: { otisk, code: older, file: Motor.fileOf('motor', otisk) } };
    const nest = L.playerNest(undefined, ['havran', 'kareta', 'havran', 'sycek']);
    const seen = new Set();
    for (let g = 0; g < 6; g++) {
        const w = await world({ bundles, nests: { [A]: nest, [B]: nest } });
        const hra = await w.start();
        assert.equal(w.db.games.get(hra).motor, otisk);
        await playOn(w, () => { for (const p of w.phones) for (const c of p.game.view.p[0].board) if (c.id === 'havran') seen.add(`${c.id} ${Duel.rules.atkOf(p.game.view, c)}`); return false; });
        await w.run(8000);
        for (const [side, p] of w.phones.entries()) {
            assert.equal(p.gone, null, 'hra nespadne');
            assert.ok(p.game.over);
            assert.deepEqual(plain(p.game.view), plain(w.truth(hra, side)), 'obrazovka končí stejně jako server');
        }
    }
    assert.ok([...seen].some(x => x.startsWith('havran')), 'změněná karta se opravdu hrála');
});

test('otázka s obrázkem: server přijme i soubor se závorkou nebo apostrofem v názvu a výhra v aplikaci sedí se serverem', () => {
    const Hra = require('../duel-lide-hra-ui.js');
    const Server = require('../duel-server.js');
    const Core = require('../quiz-core.js');
    for (const file of ['Aerial view of Berlin (32881394137).jpg', "Saint George's Castle.jpg", 'Dunaj.jpg', 'Mapa (Evropa).svg']) {
        const raw = { topic: 'priroda', id: 'Q1', title: 'Co je na obrázku?', image: { url: Core.commonsPhotoUrl(file, 'ab'), label: 'Místo' }, choices: [{ label: 'a' }, { label: 'b' }] };
        const clean = Server.cleanQuestion(Hra.sendable(raw), 0, { t: 'priroda' });
        assert.ok(clean, file);
        assert.equal(decodeURIComponent(clean.data.image.url), decodeURIComponent(raw.image.url), 'odkaz vede na tentýž soubor');
    }
    assert.equal(require('../duel-odmeny.js').HUMAN_XP, Server.XP.win);
});

// --- Odveta (98.6) ---
const Odveta = require('../duel-lide-odveta-ui.js');
// Okno výsledku na každém telefonu: started = nová hra, wants = do kdy hráč odvetu chce
const rematch = (w, p, hra) => {
    const r = { started: '', wants: null, mix: null, toasts: [], sounds: [] };
    r.ui = Odveta.create({ id: hra, device: p.env('').device, rpc: p.rpc, now: () => w.db.clock.t, later: w.later, cancel: w.cancel, start: (id) => { r.started = id; }, wants: (until) => { r.wants = until; }, mix: (o) => { r.mix = o; }, toast: (text) => r.toasts.push(text), sound: (name) => r.sounds.push(name), live: () => {} });
    r.ui.ask();
    r.ui.mount(null);
    return r;
};
const finished = async () => {
    const w = await world();
    const hra = await w.start();
    const r = await w.wait(w.phones[0].game.concede());
    assert.equal(r.error, undefined);
    await w.run(4000, () => { drain(w.phones[1]); return Boolean(w.phones[1].game.over); });
    return { w, hra };
};
// Databáze před aktualizací 103 míchání neumí: hra začne se stejnými balíčky hned, jak Odvetu zmáčknou oba (nejdřív se nasazuje aplikace)
test('odveta se starší databází: začne, až ji zmáčknou oba, se stejnými balíčky a začíná ten druhý', async () => {
    const { w, hra } = await finished();
    w.db.set('schema', 102);
    const [a, b] = w.phones.map(p => rematch(w, p, hra));
    await w.run(500);
    assert.deepEqual([a.ui.state(), b.ui.state()], ['jde', 'jde']);
    a.ui.press();
    await w.run(5000);
    assert.deepEqual([a.ui.state(), b.ui.state(), b.sounds, a.started], ['ceka', 'jde', ['duel-odveta'], '']);
    assert.ok(a.wants > w.db.clock.t, 'kdo ji zmáčkl a odejde k přátelům, toho telefon do hry vrátí');
    b.ui.press();
    await w.run(3000);
    const next = w.db.games.get(hra).next;
    assert.deepEqual([a.started, b.started], [next, next]);
    const [old, fresh] = [w.db.games.get(hra), w.db.games.get(next)];
    assert.deepEqual(fresh.players.map(p => [p.uid, p.setup]), old.players.map(p => [p.uid, p.setup]));
    assert.equal(fresh.first, 1 - old.first);
    const asked = w.phones.map(p => p.sent.length);
    await w.run(20000);
    assert.deepEqual(w.phones.map(p => p.sent.length), asked, 'po začátku nové hry se telefon na starou neptá');
    for (const p of w.phones) assert.equal((await w.wait(p.play(next).enter())).stav, 'hraje');
});
test('odveta se starší databází: po 60 sekundách je pozdě, výpadek sítě ji nezruší', async () => {
    const { w, hra } = await finished();
    w.db.set('schema', 102);
    const [a, b] = w.phones.map(p => rematch(w, p, hra));
    w.phones[0].net = (co) => (co === 'duel_rematch' ? { ztrata: 'chyba' } : {});
    a.ui.press();
    await w.run(200);
    assert.deepEqual([a.ui.state(), a.toasts, a.wants], ['jde', [Lide.BAD_LINK], 0]);
    w.phones[0].net = () => ({});
    a.ui.press();
    await w.run(62000);
    assert.deepEqual([a.ui.state(), b.ui.state(), a.started, b.started], ['pryc', 'pryc', '', '']);
    b.ui.press();
    await w.run(1000);
    assert.equal(b.started, '');
    const asked = w.phones.map(p => p.sent.length);
    await w.run(30000);
    assert.deepEqual(w.phones.map(p => p.sent.length), asked, 'dál se telefon neptá');
    assert.deepEqual(Odveta.textOf({ stav: 'jde', on: true, left: 41200 }), { title: 'Odveta', note: 'Soupeř ji chce. Zbývá 42 s.' });
});

test('odveta: kdo ji zmáčkne, jde rovnou míchat balíček, soupeř vidí, že ji chce', async () => {
    const { w, hra } = await finished();
    const [a, b] = w.phones.map(p => rematch(w, p, hra));
    await w.run(500);
    a.ui.press();
    await w.run(200);
    assert.equal(a.mix.michani, null);
    assert.ok(a.mix.ja && a.mix.do > 55000);
    const asked = w.phones[0].sent.length;
    await w.run(4000);
    assert.equal(w.phones[0].sent.length, asked, 'dál se ptá míchání, ne okno výsledku');
    assert.deepEqual([b.ui.state(), b.sounds, b.mix], ['jde', ['duel-odveta'], null]);
    b.ui.press();
    await w.run(200);
    assert.equal(b.mix.michani.do, 60000);
    // Ztracená odpověď: server už hráče v Odvetě má, další dotaz ho k balíčku pustí
    const x = await finished();
    const c = rematch(x.w, x.w.phones[0], x.hra);
    await x.w.run(500);
    x.w.phones[0].net = (co) => (co === 'duel_rematch' ? { ztrata: 'zpet' } : {});
    c.ui.press();
    await x.w.run(12000);
    assert.ok(c.mix && c.mix.ja);
});
test('odveta: aplikace se k databázi 102 dostane i bez předchozího dotazu, neznámý parametr nevadí', async () => {
    const { w, hra } = await finished();
    w.db.set('schema', 102);
    const a = rematch(w, w.phones[0], hra);
    a.ui.press();
    await w.run(400);
    assert.deepEqual([a.ui.state(), a.toasts, a.mix], ['ceka', [], null]);
    assert.deepEqual(w.phones[0].sent.filter(x => x.co === 'duel_rematch').map(x => x.body), [{ p_game: hra, p_michat: true }, { p_game: hra }]);
});
test('odveta: vyšly nové karty, hraje se se stejnými balíčky hned po druhém zmáčknutí', async () => {
    const { w, hra } = await finished();
    w.db.clock.t += 1000;
    await w.db.rpc('duel_motor_put', { p_otisk: 'novy', p_kod: 'x' });
    const [a, b] = w.phones.map(p => rematch(w, p, hra));
    await w.run(500);
    a.ui.press();
    await w.run(3000);
    assert.deepEqual([a.ui.state(), a.mix], ['ceka', null]);
    b.ui.press();
    await w.run(3000);
    assert.ok(a.started);
    assert.deepEqual([a.started, b.mix], [b.started, null]);
});
test('odveta: kdo okno výsledku zavře, dá soupeři hned vědět, a naopak zavření po zmáčknutí nic neruší', async () => {
    const { w, hra } = await finished();
    const [a, b] = w.phones.map(p => rematch(w, p, hra));
    await w.run(500);
    a.ui.close();
    await w.run(4000);
    assert.equal(b.ui.state(), 'pryc');
    assert.deepEqual(Odveta.textOf({ stav: 'pryc', odesel: true, left: 0 }), { title: 'Odveta', note: 'Soupeř už odešel.' });
    b.ui.press();
    await w.run(1000);
    assert.equal(b.mix, null);
    b.ui.close();
    await w.run(1000);
    assert.equal(w.phones[1].sent.filter(x => x.co === 'duel_rematch_leave').length, 0);
    // Databáze 102 odchod nezná, telefon ho neposílá
    const x = await finished();
    x.w.db.set('schema', 102);
    const c = rematch(x.w, x.w.phones[0], x.hra);
    await x.w.run(500);
    c.ui.close();
    await x.w.run(1000);
    assert.equal(x.w.phones[0].sent.filter(y => y.co === 'duel_rematch_leave').length, 0);
});

test('jiná verze karet: kdo má stejnou verzi jako stránka, čeká na přítele, i když ji databáze ještě nezná', () => {
    const { VERSION, versionText } = require('../duel-lide-ui.js');
    assert.equal(versionText('stejna', false) + versionText(undefined, true), '');
    assert.equal(versionText('moje_stara', false), VERSION.moje_stara);
    assert.equal(versionText('moje_stara', true), VERSION.jeho_stara);
    assert.equal(versionText('jeho_stara', false), VERSION.jeho_stara);
});
