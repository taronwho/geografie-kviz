// Převod hry na novou adresu, logika (prenos.js, docs/sovicka/158-prevod-na-novou-adresu.md): kód a jeho opisování, šifrování tam a zpět,
// poškozený balík a špatný kód, co se přenáší, úplný zápis nebo žádný (plné úložiště, zavření aplikace uprostřed), adresy a odkazy, server a
// počítadla v účtu, když se hraje na obou adresách.
const test = require('node:test');
const assert = require('node:assert/strict');
const Prenos = require('../prenos.js');
const Klice = require('../postup-klice.js');
const Ucty = require('../postup-ucty.js');
const Sync = require('../bonus-sync.js');
const Nest = require('../nest.js');
const Snack = require('../snack.js');
const Stats = require('../statistiky.js');
const { A, B, Box, life, both, open: openTab, auth } = require('./postup-telefon.js');

const P = 'mudrlant.';
const FAST = 1000; // PBKDF2 ve zkouškách rychleji, tvar výsledku je stejný
const KEY = new Uint8Array(32).fill(5);
const kind = (name) => (error) => { assert.equal(error.kind, name, error.message); return true; };
const values = (box) => Object.fromEntries(box.map);
const pack = async (keys, info = {}) => Prenos.seal({ v: 1, at: 1000, keys, info }, KEY);
const state = { v: 1, prijato: 2000, id: 'f'.repeat(64), potvrdit: 1, uid: A };

test('kód: 12 znaků bez zaměnitelných, čte se i opsaný malými písmeny, s mezerami a z celého odkazu', () => {
    const codes = Array.from({ length: 300 }, () => Prenos.newCode());
    assert.equal(new Set(codes).size, 300);
    for (const code of codes) assert.match(code, new RegExp(`^[${Prenos.ALPHABET}]{12}$`));
    for (const char of '0O1IL5S2Z8B6U') assert.ok(!Prenos.ALPHABET.includes(char), char);
    assert.equal(new Set(codes.join('')).size, Prenos.ALPHABET.length, 'používá se celá abeceda');
    const code = codes[0];
    assert.match(Prenos.formatCode(code), /^\w{4}-\w{4}-\w{4}$/);
    const shown = Prenos.formatCode(code);
    for (const typed of [shown, code, shown.toLowerCase(), ` ${shown.replace(/-/g, ' ')} `, shown.replace(/-/g, '–'), `https://mudrlant.eu/app/#prevod=${shown}`, `Tady je odkaz:\nhttps://mudrlant.eu/app/#prevod=${shown}\n`]) assert.deepEqual(Prenos.readCode(typed), { code }, typed);
    assert.deepEqual(Prenos.readCode(''), { error: 'prazdny' });
    assert.deepEqual(Prenos.readCode(null), { error: 'prazdny' });
    assert.deepEqual(Prenos.readCode(`0${code.slice(1)}`), { error: 'znak', char: '0' });
    assert.deepEqual(Prenos.readCode(code.slice(2)), { error: 'delka', left: 2 });
    assert.deepEqual(Prenos.readCode(`${code}A`), { error: 'delka', left: -1 });
});

test('klíč a název balíku: stejný kód dá totéž, jiný kód nic společného, název klíč neprozrazuje', async () => {
    const one = await Prenos.derive('ACDEFGHJKMNP');
    const same = await Prenos.derive('ACDEFGHJKMNP');
    const other = await Prenos.derive('ACDEFGHJKMNQ', FAST);
    assert.deepEqual(one, same);
    assert.match(one.id, /^[0-9a-f]{64}$/);
    assert.equal(one.key.length, 32);
    assert.notEqual(one.id, other.id);
    assert.ok(!Buffer.from(one.key).toString('hex').includes(one.id.slice(0, 16)));
    assert.ok(Prenos.ROUNDS >= 200000, 'pomalý výpočet, ať se kód z databáze nedá uhádnout');
});

test('šifrování tam a zpět: s kompresí i bez, čeština i dlouhý postup, čitelného v balíku nic není', async () => {
    const keys = { [`${P}progress`]: JSON.stringify({ xp: 5, jmeno: 'Příliš žluťoučký kůň 🦉' }), [`${P}statistiky`]: JSON.stringify({ d: Array.from({ length: 30000 }, (_, i) => i % 97) }) };
    for (const zip of [true, false]) {
        const bytes = await Prenos.seal({ v: 1, at: 77, keys, info: { push: 1 } }, KEY, { zip });
        assert.deepEqual([...bytes.slice(0, 4)], [77, 80, 1, zip ? 1 : 0]);
        assert.ok(!Buffer.from(bytes).includes('progress'));
        assert.deepEqual(await Prenos.open(bytes, KEY), { at: 77, keys, info: { push: 1 } });
        assert.deepEqual(Prenos.fromBase64(Prenos.toBase64(bytes)), bytes);
        if (zip) assert.ok(bytes.length < JSON.stringify(keys).length / 3, 'komprese zmenší');
    }
    const [x, y] = [await pack(keys), await pack(keys)];
    assert.notDeepEqual(x, y, 'každý balík má vlastní náhodu');
});

test('poškozený balík, špatný kód a cizí obsah skončí chybou a nic se nezapíše', async () => {
    const bytes = await pack({ [`${P}progress`]: '{"xp":5}' });
    await assert.rejects(Prenos.open(bytes, new Uint8Array(32)), kind('poskozeny'));
    for (const at of [3, 5, 20, bytes.length - 1]) { const bad = bytes.slice(); bad[at] ^= 1; await assert.rejects(Prenos.open(bad, KEY), kind('poskozeny'), `bajt ${at}`); }
    await assert.rejects(Prenos.open(bytes.slice(0, -5), KEY), kind('poskozeny'));
    await assert.rejects(Prenos.open(new Uint8Array(0), KEY), kind('poskozeny'));
    const newer = bytes.slice(); newer[2] = 2;
    await assert.rejects(Prenos.open(newer, KEY), kind('novejsi'));
    for (const content of [null, [], { v: 2, keys: {} }, { v: 1, keys: [] }, { v: 1 }, { v: 1, keys: { [`${P}stats`]: '{"daily":' } }]) await assert.rejects(Prenos.seal(content, KEY).then(sealed => Prenos.open(sealed, KEY)), kind('poskozeny'), JSON.stringify(content));
    const box = new Box({ [`${P}progress`]: '{"xp":9}' });
    await assert.rejects(Prenos.take(box, { pack: bytes.slice(1), key: KEY, state }), kind('poskozeny'));
    assert.deepEqual(values(box), { [`${P}progress`]: '{"xp":9}' });
});

test('postup přes 3 MB se nepošle, ani když se nejde zmenšit', async () => {
    const noise = Array.from({ length: 400000 }, () => Math.random().toString(36).slice(2)).join('');
    await assert.rejects(Prenos.seal({ v: 1, at: 1, keys: { [`${P}statistiky`]: JSON.stringify(noise) }, info: {} }, KEY, { zip: false }), kind('velke'));
});

test('co se přenáší: každý druh klíče, nikdy přihlášení ani zkouška vývojáře', async () => {
    for (const key of Klice.SWAP) assert.ok(Prenos.carried(key), key);
    for (const key of [...Klice.OWN, Klice.OWNER, `${Klice.BUNDLE}${A}.3`]) assert.ok(Prenos.carried(key), key);
    for (const key of [...Klice.SIGN, ...Klice.TEST, `${P}dev.backup`, `${P}dev.neco`, `${P}answerStats.topic.film`, Prenos.KEY, Prenos.JOURNAL, Prenos.TICKET, Prenos.TRIAL]) assert.ok(!Prenos.carried(key), key);
    // Klíče s jedním účtem uvnitř a s víc účty: všechny kromě rozehraného duelu a nabídky upozornění
    assert.deepEqual([...Object.keys(Klice.INSIDE), ...Object.keys(Klice.MANY)].filter(key => !Prenos.carried(key)), [`${P}duelHraje`, `${P}pushOffer`]);
    assert.deepEqual(Klice.WAIT.filter(key => !Prenos.carried(key)), [`${P}nickPending`, `${P}quizLogin`, `${P}weekendLogin`]);
    // Klíče telefonu: o každém je rozhodnuto (docs/sovicka/158-prevod-na-novou-adresu.md)
    assert.deepEqual(Klice.PHONE.filter(key => !Prenos.carried(key)).map(key => key.slice(P.length)).sort(),
        ['cas', 'casRekl', 'cq.lite', 'duelZarizeni', 'errors', 'hnizdo-predem', 'misto', 'prenos', 'prenosKod', 'prenosMisto', 'prenosZapis', 'prenosZkouska', 'schemaSeen', 'startZnovu', 'vstup', 'wiki', 'zazitekLite', 'zazitekRady']);
    assert.ok(!Prenos.carried('mudrlant.nezname') && !Prenos.carried('cizi'));
    // Filtr platí i při převzetí: podstrčený balík nemůže přihlásit cizí účet ani zapnout zkoušku
    const evil = await pack({ [`${P}auth`]: '{"access_token":"x"}', [`${P}dev`]: '1', [`${P}dev.backup`]: '{}', cizi: '1', [`${P}progress`]: '{"xp":5}' });
    assert.deepEqual((await Prenos.open(evil, KEY)).keys, { [`${P}progress`]: '{"xp":5}' });
});

test('převzetí: hra na nové adrese je celá, i s odloženými postupy dalších účtů, přihlášení a věci telefonu zůstanou', async () => {
    const phone = both(); // účty A a B, na řadě je A
    phone.map.set(`${P}hnizdo`, JSON.stringify({ v: 1, me: 'dstare', dev: { dstare: { f: 30, b: {}, u: {} } }, c: { x: {} } }));
    phone.map.set(`${P}hnizdoUcty`, JSON.stringify({ [B]: { v: 1, me: 'dstare', c: {} } }));
    phone.map.set(`${P}bonusUcty`, JSON.stringify({ [B]: { d: 'abcdefgh', c: { snack: { played: 4 } }, o: {}, b: {} } }));
    phone.map.set(`${P}variant`, 'neco bez uvozovek');
    phone.map.set(`${P}wiki`, '{"velka":"mezipaměť"}');
    phone.map.set(`${P}account`, JSON.stringify(A));
    const taken = Prenos.picked(Prenos.snapshot(phone));
    assert.ok(!(`${P}auth` in taken) && !(`${P}wiki` in taken));
    const box = new Box({ [`${P}progress`]: '{"xp":1}', [`${P}gold`]: '{"total":1}', [`${P}ucet.nekdo.1`]: '{}', [`${P}auth`]: JSON.stringify({ user: { id: A } }), [`${P}errors`]: '[1]', [`${P}giftSeen`]: '{}', [`${P}pendingChallenge`]: '"NOVA12"', cizi: 'x' });
    await Prenos.take(box, { pack: await pack({ ...taken, [`${P}pendingChallenge`]: '"STARA1"' }), key: KEY, state });
    const after = values(box);
    for (const key of Klice.SWAP.filter(key => key !== `${P}bonussync`)) assert.equal(after[key], taken[key], key);
    assert.equal(after[Klice.OWNER], taken[Klice.OWNER]);
    assert.equal(after[`${P}variant`], 'neco bez uvozovek');
    assert.equal(after[`${P}account`], '"host"', 'místo uvítání nového hráče se otevře jeho hra');
    assert.ok(!(`${P}ucet.nekdo.1` in after), 'po dosavadní hře nezůstane nic');
    assert.deepEqual([after[`${P}errors`], after.cizi, after[`${P}auth`]], ['[1]', 'x', JSON.stringify({ user: { id: A } })]);
    assert.equal(after[`${P}pendingChallenge`], '"NOVA12"', 'výzva, kvůli které hráč přišel, má přednost');
    assert.deepEqual(JSON.parse(after[Prenos.KEY]), state);
    assert.ok(!(Prenos.JOURNAL in after));
    // Nová adresa je pro účet další zařízení
    const nest = JSON.parse(after[`${P}hnizdo`]);
    assert.ok(!('me' in nest) && nest.dev.dstare.f === 30, 'útraty starého zařízení zůstanou jeho');
    assert.ok(!('me' in JSON.parse(after[`${P}hnizdoUcty`])[B]));
    assert.equal(JSON.parse(after[`${P}bonussync`]).copy, true);
    assert.equal(JSON.parse(after[`${P}bonusUcty`])[B].k, true);
    const parked = Object.keys(after).find(key => key.startsWith(`${Klice.BUNDLE}${B}.`));
    assert.equal(JSON.parse(after[parked]).data[`${P}bonussync`].copy, true);
    // Po přihlášení sedne hra na svůj účet, a přihlásí-li se druhý hráč telefonu, dostane svoji
    const tab = openTab(box);
    assert.equal(tab.owner(), A);
    assert.ok(tab.mine(A));
    auth(box, B);
    assert.equal(openTab(box).owner(), B);
    assert.equal(JSON.parse(box.map.get(`${P}progress`)).xp, 200);
    auth(box, A);
    openTab(box);
    assert.equal(JSON.parse(box.map.get(`${P}progress`)).xp, 100);
});

test('přihlášený jiný účet: hra účtu A ho odhlásí, hra bez účtu se uloží k němu', async () => {
    const mine = { ...life(A, 1), [Klice.OWNER]: JSON.stringify({ v: 1, uid: A, n: 0, keys: [] }) };
    const box = new Box({ [`${P}auth`]: JSON.stringify({ user: { id: B } }) });
    await Prenos.take(box, { pack: await pack(mine), key: KEY, state });
    assert.equal(box.map.has(`${P}auth`), false, 'jinak by se hra účtu A při startu odložila');
    const guest = Object.fromEntries(Object.entries(life('', 1)).filter(([key]) => key !== `${P}bonussync`));
    const signed = new Box({ [`${P}auth`]: JSON.stringify({ user: { id: B } }) });
    await Prenos.take(signed, { pack: await pack(guest), key: KEY, state: { ...state, uid: '' } });
    assert.ok(signed.map.has(`${P}auth`));
    assert.equal(openTab(signed).owner(), B);
    assert.equal(JSON.parse(signed.map.get(`${P}progress`)).xp, 100);
});

test('zápis je úplný, nebo žádný: plné úložiště vrátí přesně to, co tu bylo', async () => {
    const here = { ...life(B, 2), [`${P}auth`]: JSON.stringify({ user: { id: B } }), [`${P}errors`]: '[]', [`${P}ucet.x.1`]: '{"v":1}' };
    const keys = { ...life(A, 1), [Klice.OWNER]: JSON.stringify({ v: 1, uid: A, n: 0, keys: [] }), [`${P}statistiky`]: JSON.stringify('y'.repeat(20000)) };
    const sealed = await pack(keys);
    const size = (map) => Object.entries(map).reduce((sum, [key, raw]) => sum + key.length + raw.length, 0);
    let full = 0;
    let done = 0;
    for (const extra of [10, 500, 3000, 6000, 9000, 15000, 25000, 60000]) {
        const box = new Box(here);
        box.limit = size(here) + extra;
        try {
            await Prenos.take(box, { pack: sealed, key: KEY, state });
            done++;
            assert.equal(box.map.get(`${P}statistiky`), keys[`${P}statistiky`]);
        } catch (error) {
            full++;
            assert.equal(error.kind, 'misto');
            assert.deepEqual(values(box), here, `místo navíc ${extra}`);
        }
    }
    assert.ok(full >= 2 && done >= 2, `plno ${full}×, povedlo se ${done}×`);
});

test('zavření aplikace kdykoli během zápisu: při dalším otevření se převod dokončí, nebo se nestal', async () => {
    const here = { ...life(B, 2), [`${P}ucet.x.1`]: '{"v":1}' };
    const keys = { ...life(A, 1), [Klice.OWNER]: JSON.stringify({ v: 1, uid: A, n: 0, keys: [] }) };
    const sealed = await pack(keys);
    const whole = new Box(here);
    await Prenos.take(whole, { pack: sealed, key: KEY, state });
    let untouched = 0;
    let finished = 0;
    for (let die = 0; die <= whole.writes; die++) {
        const box = new Box(here);
        box.dieAt = die;
        await Prenos.take(box, { pack: sealed, key: KEY, state }).catch(() => {}); // po „zavření“ se zápisy nestanou, kontrola to pozná jako chybu
        const next = new Box(values(box));
        if (Prenos.pending(next)) { await Prenos.resume(next); finished++; }
        const after = values(next);
        if (JSON.stringify(Object.entries(after).sort()) === JSON.stringify(Object.entries(here).sort())) { untouched++; continue; }
        assert.deepEqual(after, values(whole), `zavřeno po ${die} zápisech`);
        assert.equal(Prenos.pending(next), false);
    }
    assert.ok(untouched >= 1 && finished > 20, `nestalo se ${untouched}×, dokončilo se ${finished}×`);
    // Nečitelný rozdělaný převod se jen uklidí
    const broken = new Box({ ...here, [Prenos.JOURNAL]: '{"v":1,"b":"AAAA","k":""}' });
    await assert.rejects(Prenos.resume(broken), kind('poskozeny'));
    assert.deepEqual(values(broken), here);
});

test('souhrn pro hráče a poznání, jestli je na nové adrese co ztratit', () => {
    const keys = { ...life(A, 3), [Klice.OWNER]: JSON.stringify({ v: 1, uid: A }), [`${P}profileSnapshot`]: JSON.stringify({ id: A, display_name: 'Jana' }), [`${P}hnizdo`]: JSON.stringify({ c: { a: {}, b: {} } }), [`${Klice.BUNDLE}${B}.2`]: '{}', [`${P}progress`]: JSON.stringify({ xp: 700, badges: { x: 1 }, counters: { days: 41, lastDay: '2026-12-27', answered: 900 } }) };
    assert.deepEqual(Prenos.summary(keys, { levelOf: (xp) => xp / 100 }), { xp: 700, level: 7, days: 41, last: '2026-12-27', answered: 900, badges: 1, animals: 2, uid: A, name: 'Jana', others: 1 });
    assert.deepEqual(Prenos.summary({ [`${P}progress`]: 'nesmysl', [Klice.OWNER]: JSON.stringify({ uid: 'host' }) }), { xp: 0, level: 0, days: 0, last: '', answered: 0, badges: 0, animals: 0, uid: '', name: '', others: 0 });
    assert.equal(Prenos.used({}), false);
    assert.equal(Prenos.used({ [`${P}settings`]: '{"tier":"all"}', [`${P}tips`]: '{}', [`${P}hnizdo`]: JSON.stringify(Nest.emptyState('')) }), false, 'otevření aplikace není hra');
    assert.equal(Prenos.used({ [`${P}progress`]: '{"xp":10}' }), true);
    assert.equal(Prenos.used({ [`${P}hnizdo`]: '{"c":{"e-prvni":{}}}' }), true);
    assert.equal(Prenos.used({ [`${Klice.BUNDLE}${A}.1`]: '{}' }), true);
    const one = Prenos.printOf({ a: '1', b: '2' });
    assert.equal(one, Prenos.printOf({ b: '2', a: '1' }));
    assert.notEqual(one, Prenos.printOf({ a: '1', b: '3' }));
});

test('adresy, stupně a odkazy', () => {
    const config = { prenos: { stupen: 'vsem', stara: 'https://taronwho.github.io/geografie-kviz/app/', nova: 'https://mudrlant.eu/app/' } };
    const where = Prenos.configOf(config);
    assert.deepEqual(where, { stage: 'vsem', from: config.prenos.stara, to: config.prenos.nova });
    assert.equal(Prenos.roleOf('https://taronwho.github.io/geografie-kviz/app/?vyzva=ABC123#x', where), 'stara');
    assert.equal(Prenos.roleOf('https://mudrlant.eu/app/index.html', where), 'nova');
    for (const href of ['https://mudrlant.eu/', 'https://taronwho.github.io/geografie-kviz/', 'https://taronwho.github.io/jina/app/', 'http://127.0.0.1:8080/', 'https://mudrlant.eu.example.com/app/', '']) assert.equal(Prenos.roleOf(href, where), '', href);
    for (const bad of [undefined, null, {}, { prenos: null }, { prenos: { stupen: 'jo' } }]) assert.deepEqual(Prenos.configOf(bad), { stage: 'vypnuto', from: '', to: '' });
    assert.equal(Prenos.roleOf('https://mudrlant.eu/app/', Prenos.configOf({})), '');
    const link = Prenos.linkTo(where.to, 'ACDEFGHJKMNP');
    assert.equal(link, 'https://mudrlant.eu/app/#prevod=ACDE-FGHJ-KMNP');
    assert.equal(new URL(link).search, '', 'kód se neposílá na server');
    assert.deepEqual(Prenos.readHash(new URL(link).hash), { code: 'ACDEFGHJKMNP' });
    assert.deepEqual(Prenos.readHash('#prevod'), { error: 'prazdny' });
    for (const hash of ['', '#', '#obnovit', '#access_token=x', '#prevodnik']) assert.equal(Prenos.readHash(hash), null, hash);
    assert.equal(Prenos.forward('?vyzva=ABC123&x=1', where.to), 'https://mudrlant.eu/app/?vyzva=ABC123&x=1');
    for (const name of ['skupina', 'dobyvani', 'pritel', 'duel', 'hnizdo', 'tab']) assert.equal(Prenos.forward(`?${name}=1`, where.to), `https://mudrlant.eu/app/?${name}=1`);
    assert.equal(Prenos.forward('?vyvojar', where.to), '');
    assert.equal(Prenos.forward('', where.to), '');
});

test('server: veřejný klíč, druhy chyb, starší databáze bez převodu', async () => {
    const calls = [];
    let reply = null;
    const fetch = async (url, options) => { calls.push([url, options]); if (reply instanceof Error) throw reply; return { status: reply.status || 200, ok: !reply.status || reply.status < 300, json: async () => reply.json }; };
    const api = Prenos.server({ url: 'https://proj.supabase.co/', key: 'anon', fetch });
    reply = { json: { ok: true, do: 5000 } };
    assert.deepEqual(await api.save('a'.repeat(64), Uint8Array.of(77, 80, 1)), { until: 5000 });
    assert.equal(calls[0][0], 'https://proj.supabase.co/rest/v1/rpc/prenos_ulozit');
    assert.deepEqual([calls[0][1].headers.apikey, calls[0][1].headers.Authorization, JSON.parse(calls[0][1].body)], ['anon', 'Bearer anon', { p_id: 'a'.repeat(64), p_data: 'TVAB' }]);
    reply = { json: { ok: false, duvod: 'prevzato', prevzato: 9 } };
    assert.deepEqual(await api.save('x', new Uint8Array(1)), { taken: 9 });
    for (const [duvod, want] of [['plno', 'plno'], ['velke', 'velke'], ['casto', 'casto'], ['tvar', 'server'], ['neco', 'server']]) { reply = { json: { ok: false, duvod } }; await assert.rejects(api.save('x', new Uint8Array(1)), kind(want)); }
    reply = { json: { data: 'TVAB', ulozeno: 3, do: 4 } };
    assert.deepEqual(await api.load('x'), { pack: Uint8Array.of(77, 80, 1), saved: 3, until: 4 });
    reply = { json: null };
    assert.equal(await api.load('x'), null);
    assert.equal(await api.state('x'), null);
    assert.equal(await api.ready(), true);
    reply = { json: { platne: true, do: 4, prevzato: null } };
    assert.deepEqual(await api.state('x'), { valid: true, until: 4, taken: 0 });
    reply = { status: 404 };
    assert.equal(await api.ready(), false);
    await assert.rejects(api.load('x'), kind('chybi'));
    reply = { status: 500 };
    await assert.rejects(api.confirm('x'), kind('server'));
    await assert.rejects(api.ready(), kind('server'));
    reply = new Error('spadlo');
    await assert.rejects(api.confirm('x'), kind('sit'));
});

// --- Počítadla v účtu, když se po převodu hraje na obou adresách (bonus-sync.js copied) ---
const PARSE = { snack: Snack.parse, stats: Stats.parse };
const phone = () => ({ meta: null, states: Object.fromEntries(Object.entries(PARSE).map(([id, parse]) => [id, parse(null)])) });
const play = (dev, n = 1) => { dev.states.snack = { ...dev.states.snack, played: dev.states.snack.played + n, correct: dev.states.snack.correct + n }; };
let ids = 0;
const newDevice = () => `zar${String(ids++).padStart(6, '0')}`;
const run = (dev, srv, user = 'u-1', saved = true) => {
    const claimed = Sync.claim(dev.meta, user);
    if (claimed) dev.meta = claimed;
    const out = Sync.sync({ local: dev.states, remote: srv.doc, meta: dev.meta, user, now: 1000 + ids++, newDevice });
    dev.states = Object.fromEntries(Object.entries(PARSE).map(([id, parse]) => [id, parse(JSON.parse(JSON.stringify(out.local[id])))]));
    dev.meta = JSON.parse(JSON.stringify(out.meta));
    if (out.upload && saved) srv.doc = JSON.parse(JSON.stringify(out.doc));
    return out;
};
const moveOver = (old) => {
    // Balení na staré adrese pojmenuje zařízení hosta
    const raw = Prenos.named(JSON.stringify(old.meta), newDevice);
    if (raw) old.meta = JSON.parse(raw);
    const taken = Prenos.adapt({ [Prenos.META]: JSON.stringify(old.meta) });
    const fresh = { meta: JSON.parse(taken[Prenos.META]), states: JSON.parse(JSON.stringify(old.states)) };
    fresh.meta = Sync.copied(fresh.states, fresh.meta, newDevice);
    assert.equal(Sync.copied(fresh.states, fresh.meta), null, 'jen jednou');
    return fresh;
};
const played = (dev) => dev.states.snack.played;

test('přihlášený hráč na obou adresách: každá hra se do účtu počítá právě jednou', () => {
    const srv = { doc: null };
    const old = phone();
    play(old, 10);
    run(old, srv);
    play(old, 3); // ještě neodeslané při převodu
    const fresh = moveOver(old);
    assert.notEqual(fresh.meta.device, old.meta.device);
    play(fresh, 2);
    run(fresh, srv, 'u-1', false); // první zápis do účtu se nepovede
    assert.equal(played(fresh), 15);
    play(fresh, 1);
    run(fresh, srv);
    assert.equal(played(fresh), 16);
    run(old, srv);
    assert.equal(played(old), 16, 'neodeslané hry staré adresy se nepřičtou podruhé');
    play(old, 4);
    run(old, srv);
    run(fresh, srv);
    play(fresh, 1);
    run(fresh, srv);
    run(old, srv);
    assert.deepEqual([played(old), played(fresh)], [21, 21]);
    assert.equal('from' in fresh.meta, false, 'opsaný stav už se nepamatuje');
    assert.equal(run(fresh, srv).upload, false);
});

test('hráč bez účtu se po převodu přihlásí na obou adresách: nic se nezdvojí ani neztratí', () => {
    for (const order of ['nova', 'stara']) {
        const srv = { doc: null };
        const old = phone();
        play(old, 10);
        const fresh = moveOver(old);
        play(fresh, 2);
        play(old, 1);
        const [first, second] = order === 'nova' ? [fresh, old] : [old, fresh];
        run(first, srv); run(second, srv); run(first, srv); run(second, srv);
        assert.deepEqual([played(old), played(fresh)], [13, 13], order);
    }
});

test('převod dvakrát (Safari a ikona na ploše) a dva účty v telefonu', () => {
    const srv = { doc: null };
    const old = phone();
    play(old, 5);
    run(old, srv);
    const [safari, icon] = [moveOver(old), moveOver(old)];
    play(safari, 1); play(icon, 2);
    run(safari, srv); run(icon, srv); run(safari, srv); run(old, srv);
    assert.deepEqual([played(safari), played(icon), played(old)], [8, 8, 8]);
    // Odložený díl druhého účtu: po vystřídání se z něj stane opsaný díl stejně
    const shares = JSON.parse(Prenos.adapt({ [`${P}bonusUcty`]: JSON.stringify({ 'u-2': { d: 'stare00001', c: { snack: { played: 7, correct: 7 } }, o: {}, b: {} } }) })[`${P}bonusUcty`]);
    const turn = Sync.swap({ local: () => safari.states, meta: safari.meta, shares, user: 'u-2' });
    assert.equal(turn.meta.copy, true);
    const dev = { states: turn.local, meta: Sync.copied(turn.local, turn.meta, newDevice) };
    assert.equal(played(dev), 7);
    assert.deepEqual(dev.meta.from.map(({ d }) => d), ['stare00001']);
    play(dev, 1);
    const other = { doc: null };
    run(dev, other, 'u-2');
    assert.equal(played(dev), 8);
    assert.deepEqual(Object.values(other.doc.dev).map(({ c }) => c.snack.played).sort(), [1, 7]);
    // Hra bez účtu si při střídání opsaný díl podrží
    const back = Sync.swap({ local: () => dev.states, meta: { ...dev.meta, from: [{ d: 'stare00001', c: { snack: { played: 7 } } }] }, shares: turn.shares, user: 'u-1' });
    assert.deepEqual(back.shares['u-2'].p, [{ d: 'stare00001', c: { snack: { played: 7 } } }]);
});

test('zápis postup-ucty: rozdělané střídání účtů se přenese a dokončí na nové adrese', async () => {
    const box = both();
    const rec = JSON.parse(box.map.get(Klice.OWNER));
    assert.equal(rec.uid, A);
    const target = new Box({});
    await Prenos.take(target, { pack: await pack(Prenos.picked(Prenos.snapshot(box))), key: KEY, state });
    const tab = Ucty.create({ storage: () => target, uid: () => '' });
    assert.equal(tab.start(), A);
    assert.deepEqual(tab.bundles(), [B]);
});
