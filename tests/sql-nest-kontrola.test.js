// Kontrola výměn mezi hráči v databázi (PostgreSQL 16, blok 107 v supabase/schema.sql, docs/sovicka/104-kontrola-vymen.md): tvor, který už
// odešel, nejde nabídnout podruhé ani po ztracené odpovědi, cizí první vejce neblokuje vlastní, nevyřízené dary a výměny se vrací bez
// limitu 60 dnů, smazaný účet nevezme druhé straně tvora ani protihodnotu, přístup a opakovaná aktualizace. Hnízdo hráčů počítá nest.js,
// server dostane to, co aplikace uloží do účtu. Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Nest = require('../nest.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_nest_kontrola_${process.pid}`;
const psql = (db, sql, file) => spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])], { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const as = (uid, sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`);
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const json = (r) => JSON.parse(ok(r).stdout.trim().split('\n').pop());
const denied = (r, re) => { assert.notEqual(r.status, 0, `mělo selhat: ${r.stdout}`); if (re) assert.match(r.stderr, re); return r.stderr; };
const lit = (v) => (v === null ? 'null' : typeof v === 'string' ? `'${v.replace(/'/g, "''")}'` : `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`);

const DAY = q0();
function q0() { return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague' }).format(new Date()); }
const ago = (n) => Nest.addDays(DAY, -n);
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = (extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2, adult: ago(13), col: 'puvodni', mw: 6, ...extra });
const egg = (extra = {}) => ({ ...base, eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: '', got: ago(3), hatched: '', st: ago(3), w: 'sklad', at: 3, ...extra });
const nest = (seed, c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed, start: ago(300), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 500 } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: `d${seed}`, play: { d: '', n: 0 }, ...extra
});
const alive = (state) => Object.keys(state.c).filter(key => state.c[key].w !== 'memory').sort();
// Uložit Hnízdo do účtu (o minutu dřív než teď, ať „odešel dřív, než se uložilo“ nemluví do každého kroku; now = právě teď)
const save = (uid, state, when = "now() - interval '1 minute'") => q(`alter table bonus_progress disable trigger user; insert into bonus_progress (user_id, data, updated_at) values ('${uid}', ${lit({ hnizdo: state })}, ${when})
    on conflict (user_id) do update set data = excluded.data, updated_at = excluded.updated_at; alter table bonus_progress enable trigger user;`);
const NOW = () => Date.now();
const gift = (uid, to, state, cid) => as(uid, `select nest_gift_send('${to}', ${lit(Nest.giftKey(state, cid))}, '${cid}');`);
const offer = (uid, to, state, cid, want = null) => as(uid, `select nest_trade_offer('${to}', ${lit(Nest.tradeKey(state, cid))}, '${cid}', ${lit(want)});`);
const accept = (uid, rid, state, cid) => as(uid, `select nest_trade_accept('${rid}', ${lit(Nest.tradeKey(state, cid))}, '${cid}');`);
const sell = (uid, state, cid) => { const m = Nest.prepareMarket(state, cid, DAY, { f: 50 }, { mode: 'fixed' }); return as(uid, `select nest_market_offer(${lit(m.key)}, ${lit(m.kind)}, '${cid}', null, '{"f": 50}'::jsonb, ${lit(m.cls)}, 'fixed', null);`); };
const claim = (uid, rid) => as(uid, `select nest_gift_claim('${rid}');`);
const inbox = (uid, name) => json(as(uid, `select nest_${name}_inbox(${name === 'gift' ? 1 : ''});`));
// Srovnání se serverem jako aplikace při vstupu do Hnízda a uložení do účtu
const sync = (uid, state) => {
    let s = Nest.reconcileTrades(state, inbox(uid, 'trade'), DAY, NOW()).state;
    s = Nest.reconcileGifts(s, inbox(uid, 'gift'), DAY, NOW()).state;
    s = Nest.reconcileCardTrades(s, inbox(uid, 'card'), DAY, NOW()).state;
    s = Nest.reconcileSwaps(s, inbox(uid, 'swap'), DAY, NOW()).state;
    save(uid, s);
    return s;
};
let last = 100;
// Čerstvá dvojice přátel s Hnízdem v účtu
const pair = (...states) => {
    const ids = states.map(() => id(++last));
    q(ids.map((uid, n) => `insert into auth.users (id, email, raw_user_meta_data) values ('${uid}', '${uid.slice(-4)}@example.com', '{"full_name": "Hráč ${uid.slice(-3)}"}');`).join('\n'));
    for (const a of ids) for (const b of ids) if (a < b) q(`insert into friendships (user_id, friend_id, status) values ('${a}', '${b}', 'pending'); update friendships set status = 'accepted' where user_id = '${a}' and friend_id = '${b}'`);
    ids.forEach((uid, n) => save(uid, states[n]));
    return ids;
};
const age = (table, rid, days) => q(`update ${table} set created_at = created_at - interval '${days} days', done_at = done_at - interval '${days} days' where id = '${rid}'`);

test('SQL: kontrola výměn mezi hráči (blok 107)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(`do $$ begin
        if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
        if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    end $$;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now(), last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated, public;`);
    const supabase = (name) => path.join(__dirname, '..', 'supabase', name);
    ok(psql(dbName, '', supabase('schema.sql')));

    await t.test('po ztracené odpovědi nejde tvora dát podruhé: přijatá výměna, převzatý dar, výměna čehokoliv i prodej', () => {
        const ways = {
            // Alena nabídla (odpověď se ztratila) a Bohumil přijal
            vymena: (a, b, x, y) => { const r = json(offer(a, b, x, 'kal')); json(accept(b, r.id, y, 'vej')); return [a, x, 'kal']; },
            // Totéž z druhé strany: Bohumil přijal, odpověď se ztratila
            prijeti: (a, b, x, y) => { const r = json(offer(a, b, x, 'kal')); json(accept(b, r.id, y, 'vej')); return [b, y, 'vej']; },
            dar: (a, b, x) => { const r = json(gift(a, b, x, 'kal')); json(claim(b, r.id)); return [a, x, 'kal']; },
            balicek: (a, b, x) => { const r = json(as(a, `select nest_swap_offer('${b}', 'klic-1', ${lit({ f: 0, i: {}, c: [{ id: 'kal', key: Nest.tradeKey(x, 'kal') }], k: [] })}, '{}'::jsonb);`)); json(as(b, `select nest_swap_accept('${r.id}', '{}'::jsonb);`)); return [a, x, 'kal']; },
            prodej: (a, b, x) => { const r = json(sell(a, x, 'kal')); json(as(b, `select nest_market_buy('${r.id}');`)); return [a, x, 'kal']; }
        };
        for (const [way, run] of Object.entries(ways)) {
            for (const mark of [{}, { tk: NOW() - 5 * 86400000, tz: ago(5) }]) {
                const x = nest('alena', { kal: adult(mark) });
                const y = nest('bohumil', { vej: egg(mark) });
                const [a, b, c] = pair(x, y, nest('cecil', { jine: adult({ got: ago(50), sp: 'sycek' }) }));
                const [who, state, cid] = run(a, b, x, y);
                save(who, state, "now() + interval '1 second'"); // běžné uložení: Hnízdo o ztracené odpovědi pořád neví
                const why = /Tenhle tvor už (odešel k jinému hráči|je prodaný)\./;
                denied(as(who, `select nest_trade_offer('${c}', 'jiny-klic', '${cid}', null);`), why);
                denied(as(who, `select nest_gift_send('${c}', 'jiny-klic', '${cid}');`), why);
                denied(as(who, `select nest_market_offer('jiny-klic', ${lit(Nest.marketKind(state.c[cid]))}, '${cid}', null, '{"f": 50}'::jsonb, ${lit(Nest.prepareMarket(state, cid, DAY, { f: 50 }, { mode: 'fixed' }).cls)}, 'fixed', null);`), why);
                denied(as(who, `select nest_swap_offer('${c}', 'klic-2', ${lit({ f: 0, i: {}, c: [{ id: cid, key: 'k-3' }], k: [] })}, '{}'::jsonb);`), why);
                assert.ok(way);
            }
        }
    });

    await t.test('tvor, který se opravdu vrátil, jde nabídnout znovu, i týž den', () => {
        let x = nest('alena', { kal: adult() });
        const [a, b] = pair(x, nest('bohumil', { vej: egg() }));
        for (let n = 0; n < 3; n++) {
            const row = json(offer(a, b, x, 'kal'));
            assert.equal(row.dup, false, `${n + 1}. nabídka je nová`);
            x = Nest.tradeOut(x, { id: 'kal', key: row.key, to: 'Bohumil', made: row.created_at }, DAY, NOW()).state;
            save(a, x);
            json(as(b, `select nest_trade_close('${row.id}');`));
            x = sync(a, x);
            assert.equal(x.c.kal.w, 'forest');
            save(a, x, "now() + interval '1 second'");
        }
        // Tvor vyměněný před 40 dny, který se od kamaráda vrátil jako dárek: starší aplikace bez času serveru (jen dr)
        const back = nest('alena', { kal: adult({ dr: ago(31) }) });
        const [c, d] = pair(nest('alena', { kal: adult() }), nest('bohumil', { vej: egg() }));
        const r = json(offer(c, d, back, 'kal'));
        json(accept(d, r.id, nest('bohumil', { vej: egg() }), 'vej'));
        age('nest_trades', r.id, 40);
        save(c, back);
        assert.equal(json(sell(c, back, 'kal')).status, 'open');
    });

    await t.test('první vejce kamaráda se stejným id nezablokuje vlastního prvního tvora (nález 11)', () => {
        const mine = adult({ name: 'Bára', sp: 'sycek', got: ago(60), hatched: ago(53), eg: { s: 'ovalne-kropenate', c: 'modra' } });
        const x = nest('alena', { 'e-prvni': adult() });
        let y = nest('bohumil', { 'e-prvni': mine });
        const [a, b, c] = pair(x, y, nest('cecil', {}));
        const row = json(gift(a, b, x, 'e-prvni'));
        const got = json(claim(b, row.id));
        y = Nest.giftIn(y, { ...row, ...got }, DAY, NOW()).state;
        const other = alive(y).find(key => key !== 'e-prvni');
        save(b, y);
        denied(as(b, `select nest_gift_send('${c}', 'cizi', '${other}');`), /až po 30 dnech/);
        const item = (name, cid) => JSON.parse(q(`select nest_${name}_item('${b}', '${cid}'${name === 'market' ? ", 'tvor'" : ''})`));
        assert.equal(item('trade', 'e-prvni').payload.c.name, 'Bára');
        assert.equal(item('market', 'e-prvni').payload.c.name, 'Bára');
        assert.equal(json(gift(b, c, y, 'e-prvni')).status, 'sent');
        // Tentýž tvor od kamaráda 30 dní dát dál nejde, ani když si Hnízdo v účtu den příchodu nepamatuje
        const z = nest('dana', {});
        const [d, e] = pair(nest('eva', { 'e-prvni': adult() }), z);
        const g = json(gift(d, e, nest('eva', { 'e-prvni': adult() }), 'e-prvni'));
        json(claim(e, g.id));
        save(e, nest('dana', { 'e-prvni': adult() }));
        for (const name of ['trade', 'market']) assert.match(JSON.parse(q(`select nest_${name}_item('${e}', 'e-prvni'${name === 'market' ? ", 'tvor'" : ''})`)).error, /po 30 dnech/);
        denied(as(e, `select nest_gift_send('${d}', 'zpet', 'e-prvni');`), /po 30 dnech/);
        // Prodaný vlastní tvor nezablokuje jiného, který po něm dostal stejné id
        const s = nest('filip', { 'e-prvni': adult() });
        const [f, h] = pair(s, nest('hana', {}));
        json(as(h, `select nest_market_buy('${json(sell(f, s, 'e-prvni')).id}');`));
        const next = nest('filip', { 'e-prvni': mine });
        save(f, next, "now() + interval '1 second'");
        assert.equal(json(sell(f, next, 'e-prvni')).status, 'open');
    });

    await t.test('co hráč nepřevzal, vrací schránky i po 200 dnech, vyřízené po 60 dnech ne (nález 6)', () => {
        const x = nest('alena', { kal: adult(), dva: adult({ got: ago(80) }), tri: adult({ got: ago(70) }) });
        const y = nest('bohumil', { vej: egg() });
        const [a, b] = pair(x, y);
        const t1 = json(offer(a, b, x, 'kal'));
        const t2 = json(offer(a, b, x, 'dva'));
        json(accept(b, t2.id, y, 'vej'));
        const g1 = json(gift(a, b, x, 'tri'));
        json(claim(b, g1.id));
        const sw = json(as(a, `select nest_swap_offer('${b}', 'klic-s', '{"f": 40, "i": {}, "c": [], "k": []}'::jsonb, '{}'::jsonb);`));
        json(as(b, `select nest_swap_accept('${sw.id}', '{}'::jsonb);`));
        for (const [table, rid] of [['nest_trades', t1.id], ['nest_trades', t2.id], ['nest_gifts', g1.id], ['nest_swaps', sw.id]]) age(table, rid, 200);
        // Alena měla tvory v úschově (odpovědi dostala), Bohumil o přijetí neví
        const held = ['kal', 'dva'].reduce((s, cid) => Nest.tradeOut(s, { id: cid, key: Nest.tradeKey(s, cid), to: 'Bohumil', made: cid === 'kal' ? t1.created_at : t2.created_at }, ago(200), NOW()).state, x);
        for (const cid of ['kal', 'dva']) held.c[cid].tk -= 200 * 86400000;
        save(a, held);
        const now = sync(a, held);
        assert.deepEqual(alive(now), ['kal', 'vej'], 'propadlá nabídka se vrátila, z hotové přišlo vejce, darovaný odešel');
        assert.equal(Nest.balance(now).feathers, 460);
        const bob = sync(b, y);
        assert.deepEqual(alive(bob), ['dva', 'tri']);
        assert.equal(Nest.balance(bob).feathers, 540);
        for (const uid of [a, b]) for (const name of ['trade', 'gift', 'swap']) {
            const box = inbox(uid, name);
            assert.deepEqual([box.out, box.acc || box.got, box.back || []], [[], [], []], `${name}: vyřízené staré řádky už nechodí`);
        }
        // Druhé srovnání nic nepřidá
        assert.deepEqual(alive(sync(a, now)), ['kal', 'vej']);
        // Odměny sečtené do základu: řádek starší než hranice se podle klíče poznat nedá, takže se neposílá (nic nepřijde dvakrát)
        const summed = JSON.parse(JSON.stringify(bob));
        for (const key of Object.keys(summed.g)) if (/^vym/.test(key)) { summed.base.f += summed.g[key].f || 0; delete summed.g[key]; }
        summed.base.before = ago(150);
        save(b, summed);
        const same = sync(b, Nest.parse(summed));
        assert.deepEqual(alive(same), ['dva', 'tri']);
        assert.equal(Nest.balance(same).feathers, 540);
        // Hranice jednorázových odměn (base.u): '' = žádné sečtené nejsou, takže klíč platí i u řádku staršího než denní hranice
        const missing = (edge) => q(`select nest_key_missing(${lit({ base: edge, g: { 'vym|b': {} } })}, 'vym|a', now() - interval '200 days'), nest_key_missing(${lit({ base: edge, g: { 'vym|a': {} } })}, 'vym|a', now())`);
        assert.equal(missing({ before: ago(60), u: '' }), 't|f');
        assert.equal(missing({ before: ago(60), u: ago(210) }), 't|f');
        assert.equal(missing({ before: ago(60), u: ago(190) }), 'f|f');
        assert.equal(missing({ before: ago(60) }), 'f|f');
        assert.equal(missing({}), 't|f');
    });

    await t.test('výměna karet: nevyřízená se vrací i po 200 dnech', () => {
        const card = { 'liga|2026-11-02#0': { sp: 'sycek', s: 'les', d: ago(40) } };
        const x = nest('alena', { kal: adult() }, { sb: card });
        const [a, b] = pair(x, nest('bohumil', { jeho: adult() }));
        const o = Nest.prepareCardTrade(x, 'sb:liga|2026-11-02#0', DAY);
        assert.ok(o.ok, o.reason);
        const row = json(as(a, `select nest_card_offer('${b}', ${lit(o.key)}, 'sb:liga|2026-11-02#0', null);`));
        const held = Nest.tradeCardOut(x, { ref: 'sb:liga|2026-11-02#0', key: row.key }, DAY, NOW()).state;
        assert.equal(Nest.sbInTrade(held, 'liga|2026-11-02#0'), true);
        age('nest_card_trades', row.id, 200);
        save(a, held);
        const done = sync(a, held);
        assert.equal(Nest.sbInTrade(done, 'liga|2026-11-02#0'), false);
        assert.deepEqual(inbox(a, 'card').out, []);
    });

    await t.test('smazaný účet: nabídky se druhé straně vrátí a hotové výměny dojdou', () => {
        const x = nest('alena', { nab: adult(), dar: adult({ got: ago(80) }), odm: adult({ got: ago(75) }), hot: adult({ got: ago(70) }), bal: adult({ got: ago(65) }) });
        const y = nest('bohumil', { vej: egg(), od: adult({ got: ago(40), name: 'Tajné jméno' }) });
        const [a, b] = pair(x, y);
        const rows = { nab: json(offer(a, b, x, 'nab')), dar: json(gift(a, b, x, 'dar')), odm: json(gift(a, b, x, 'odm')), hot: json(offer(a, b, x, 'hot')) };
        json(as(b, `select nest_gift_decline('${rows.odm.id}');`));
        json(accept(b, rows.hot.id, y, 'vej'));
        rows.bal = json(as(a, `select nest_swap_offer('${b}', 'klic-b', ${lit({ f: 30, i: {}, c: [{ id: 'bal', key: Nest.tradeKey(x, 'bal') }], k: [] })}, '{"f": 0, "i": {}, "c": ["od"], "k": []}'::jsonb);`));
        // Bohumil daruje: převzatý dar Alena nestihla připsat, nepřevzatý s účtem zmizí
        const fromB = json(gift(b, a, y, 'od'));
        json(claim(a, fromB.id));
        // Alena o všem ví jen napůl: tvory má v úschově, uloženo má staré Hnízdo
        let held = x;
        for (const cid of ['nab', 'hot']) held = Nest.tradeOut(held, { id: cid, key: rows[cid].key, to: 'B', made: rows[cid].created_at }, DAY, NOW()).state;
        for (const cid of ['dar', 'odm']) held = Nest.giftOut(held, { id: cid, key: rows[cid].key, to: 'B', made: rows[cid].created_at }, DAY, NOW()).state;
        held = Nest.swapOut(held, rows.bal, DAY, NOW()).state;
        assert.deepEqual([alive(held), Nest.balance(held).feathers], [[], 470]);
        assert.equal(json(as(b, 'select to_jsonb(delete_my_account());')), true);
        assert.equal(q(`select count(*) from profiles where id = '${b}'`), '0');
        assert.equal(q(`select (select count(*) from nest_trades where from_id = '${a}') + (select count(*) from nest_gifts where '${a}' in (from_id, to_id)) + (select count(*) from nest_swaps where from_id = '${a}')`), '0');
        const stored = q(`select jsonb_agg(item) from nest_closed where user_id = '${a}'`);
        assert.doesNotMatch(stored, new RegExp(b), 'id smazaného hráče nezůstalo');
        const box = inbox(a, 'trade');
        assert.deepEqual(box.out.map(row => row.status), ['cancelled', 'accepted']);
        assert.equal(box.open, 0);
        // Údaje smazaného hráče: ve výměně zůstane jen to, co jde ke mně
        assert.deepEqual(inbox(a, 'swap').out[0].want, { f: 0, i: {}, c: [], k: [] });
        const done = sync(a, held);
        assert.deepEqual(alive(done), ['bal', 'dar', 'nab', 'od', 'odm', 'vej'], 'nabídnuté a darované zpátky, hotová výměna a převzatý dar došly');
        assert.equal(done.c.hot.end, 'trade');
        assert.equal(Nest.balance(done).feathers, 500);
        assert.deepEqual(alive(sync(a, done)), alive(done));
        // Vrácený tvor jde nabídnout znovu a export řádky má
        assert.equal(JSON.parse(q(`select nest_trade_item('${a}', 'nab')`)).kind, 'tvor');
        assert.equal(json(as(a, 'select export_my_data();')).hnizdo_uzavrene.length, 6);
        // Smazání mého účtu smaže i uložené řádky
        json(as(a, 'select to_jsonb(delete_my_account());'));
        assert.equal(q(`select count(*) from nest_closed where user_id = '${a}'`), '0');
    });

    await t.test('smazaný účet: karty, přijímající strana, vyřízené výměny a dva účty naráz', () => {
        const card = { 'liga|2026-11-02#0': { sp: 'sycek', s: 'les', d: ago(40) } };
        const x = nest('alena', { kal: adult() }, { sb: card });
        const y = nest('bohumil', { vej: egg() });
        const [a, b, c] = pair(x, y, nest('cecil', { jeho: adult({ got: ago(44) }) }));
        const o = Nest.prepareCardTrade(x, 'sb:liga|2026-11-02#0', DAY);
        const cr = json(as(a, `select nest_card_offer('${b}', ${lit(o.key)}, 'sb:liga|2026-11-02#0', null);`));
        let sa = Nest.tradeCardOut(x, { ref: 'sb:liga|2026-11-02#0', key: cr.key }, DAY, NOW()).state;
        // Bohumil přijal Alenina tvora, ale odpověď se ztratila, a Alena si účet smaže
        const row = json(offer(a, b, x, 'kal'));
        json(accept(b, row.id, y, 'vej'));
        // Cecilova výměna s Alenou je vyřízená na obou stranách: nic se neukládá
        const z = nest('cecil', { jeho: adult({ got: ago(44) }) });
        const done = json(gift(c, a, z, 'jeho'));
        const sc = Nest.giftOut(z, { id: 'jeho', key: done.key, to: 'A', made: done.created_at }, DAY, NOW()).state;
        save(c, sc);
        json(claim(a, done.id));
        sa = Nest.reconcileCardTrades(sa, { out: [], acc: [] }, DAY, NOW()).state;
        save(a, sa);
        json(as(a, 'select to_jsonb(delete_my_account());'));
        const bob = sync(b, y);
        assert.deepEqual(alive(bob), ['kal'], 'tvor z přijaté výměny došel, vlastní vejce odešlo');
        assert.equal(q(`select count(*) from nest_closed where user_id = '${c}'`), '0');
        assert.deepEqual(alive(sync(c, sc)), []);
        // Karta: smaže se protistrana
        const [d, e] = pair(x, y);
        const cd = json(as(d, `select nest_card_offer('${e}', ${lit(o.key)}, 'sb:liga|2026-11-02#0', null);`));
        const sd = Nest.tradeCardOut(x, { ref: 'sb:liga|2026-11-02#0', key: cd.key }, DAY, NOW()).state;
        json(as(e, 'select to_jsonb(delete_my_account());'));
        assert.equal(Nest.sbInTrade(sync(d, sd), 'liga|2026-11-02#0'), false);
        // Dva účty smazané naráz (správce v databázi)
        const [f, g] = pair(x, y);
        json(offer(f, g, x, 'kal'));
        q(`delete from auth.users where id in ('${f}', '${g}'); delete from profiles where id in ('${f}', '${g}');`);
        assert.equal(q(`select count(*) from nest_closed where user_id in ('${f}', '${g}')`), '0');
    });

    await t.test('přístup: tabulku ani pomocné funkce hráč nečte, schránky jen přihlášenému', () => {
        const [a] = pair(nest('alena', { kal: adult() }), nest('bohumil', {}));
        denied(as(a, 'select * from nest_closed;'), /permission denied/);
        denied(as(a, `insert into nest_closed (user_id, kind, item) values ('${a}', 'gift', '{}');`), /permission denied/);
        for (const call of [`nest_my_trades('${a}')`, `nest_my_gifts('${a}')`, `nest_my_cards('${a}')`, `nest_my_swaps('${a}')`, `nest_account_nest('${a}')`, `nest_market_busy('${a}', 'kal', '{}'::jsonb)`]) denied(as(a, `select ${call};`), /permission denied/);
        for (const name of ['trade', 'gift', 'card', 'swap']) denied(as('', `select nest_${name}_inbox();`), /Přihlas se/);
    });

    await t.test('opakovaná aktualizace nic nezmění a dá totéž co celé schéma', () => {
        const x = nest('alena', { kal: adult() });
        const [a, b] = pair(x, nest('bohumil', { vej: egg() }));
        json(offer(a, b, x, 'kal'));
        json(as(b, 'select to_jsonb(delete_my_account());'));
        const shape = () => q(`select md5(string_agg(pg_get_functiondef(p.oid), '' order by p.oid::regprocedure::text)) || count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f'`);
        const before = [inbox(a, 'trade').out, shape()];
        assert.equal(before[0].length, 1);
        // Aktualizace 107 vrátí i funkce, které pak změnilo schéma 109 (společný zámek výměn), proto se po ní pustí i další
        ok(psql(dbName, '', supabase('aktualizace-106-na-107.sql')));
        ok(psql(dbName, '', supabase('aktualizace-108-na-109.sql')));
        ok(psql(dbName, '', supabase('aktualizace-109-na-110.sql')));
        ok(psql(dbName, '', supabase('aktualizace-110-na-111.sql')));
        ok(psql(dbName, '', supabase('aktualizace-111-na-112.sql')));
        ok(psql(dbName, '', supabase('aktualizace-112-na-113.sql')));
        ok(psql(dbName, '', supabase('aktualizace-113-na-114.sql')));
        ok(psql(dbName, '', supabase('aktualizace-114-na-115.sql')));
        ok(psql(dbName, '', supabase('aktualizace-115-na-116.sql')));
        ok(psql(dbName, '', supabase('aktualizace-116-na-117.sql')));
        ok(psql(dbName, '', supabase('aktualizace-117-na-118.sql')));
        ok(psql(dbName, '', supabase('aktualizace-118-na-119.sql')));
        ok(psql(dbName, '', supabase('aktualizace-119-na-120.sql')));
        assert.deepEqual([inbox(a, 'trade').out, shape()], before);
        assert.ok(Number(q('select schema_version()')) >= 107);
    });
});
