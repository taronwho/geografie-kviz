// Burza v Hnízdě v databázi (PostgreSQL 16, bloky 57 a 58 v supabase/schema.sql, cena z jakýchkoli předmětů z bloku 64): cena bez horního limitu (jen technická mez),
// mladý tvor (kupující potřebuje volné hnízdo), karty tvora a ze Sbírky karet (tvor si nechá aspoň jednu, karta na burze blokuje tvora),
// dražba (vyvolávací cena, krok 5 % a aspoň 10, vlastní dražba, vedoucí, blokovaná peříčka a jejich uvolnění po přehození, anti-sniping
// s mezí 24 hodin, vyhodnocení bez cronu, dražba bez příhozu, stáhnout s příhozem nejde), souběh (dvě koupě, dva příhozy, příhozy
// jednoho hráče do dvou dražeb, příhoz a vyhodnocení konce), připsání bez časového limitu, historie, RLS a zakázané pomocné funkce.
// Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync, spawn } = require('node:child_process');
const Nest = require('../nest.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_burza_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const wrap = (uid, sql) => `set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`;
const as = (uid, sql) => psql(dbName, wrap(uid, sql));
// Paralelně (souběh): { status, stdout, stderr }
const asAsync = (uid, sql) => new Promise(resolve => {
    const p = spawn('psql', args(dbName, wrap(uid, sql)));
    let stdout = ''; let stderr = '';
    p.stdout.on('data', d => { stdout += d; });
    p.stderr.on('data', d => { stderr += d; });
    p.on('close', status => resolve({ status, stdout, stderr }));
});
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const json = (r) => JSON.parse(ok(r).stdout.trim().split('\n').pop());
const denied = (r, re) => { assert.notEqual(r.status, 0, `mělo selhat: ${r.stdout}`); if (re) assert.match(r.stderr, re); return r.stderr; };
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
// Každá nabídka v testu jako by byla z jiného dne (denní limit 3 hlídá zvláštní krok): čerstvé řádky posune o den zpět
const offer = (uid, o) => { q(`update nest_market set created_at = created_at - interval '1 day' where created_at > now() - interval '1 hour'`); return offerNow(uid, o); };
const offerNow = (uid, o) => as(uid, `select nest_market_offer('${o.key}', '${o.kind}', ${o.creature ? `'${o.creature}'` : 'null'}, ${o.card ? lit(o.card) : 'null'}, ${lit(o.price)}, ${o.cls ? `'${o.cls}'` : 'null'}, '${o.mode || 'fixed'}', ${o.days || 'null'});`);
const wallet = (uid) => JSON.parse(q(`select nest_market_wallet('${uid}')`));
const nest = (uid, h) => q(`insert into bonus_progress (user_id, data, updated_at) values ('${uid}', jsonb_build_object('hnizdo', ${lit(h)}), now() - interval '1 minute')
    on conflict (user_id) do update set data = excluded.data, updated_at = excluded.updated_at`);

const adult = (sp = 'kalous', extra = {}) => ({ sp, hatched: '2026-09-01', w: 'forest', adult: '2026-11-01', name: 'Hůhů', ...extra });
const youngOwl = (sp = 'sycek', extra = {}) => ({ sp, hatched: '2026-11-20', w: 'nest', name: 'Pírko', done: { jidlo: '2026-12-05' }, sick: { ryma: '2026-12-04' }, ...extra });
const egg = (extra = {}) => ({ sp: '', hatched: '', w: 'sklad', eg: { s: 'ovalne-hladke', c: 'kremova' }, ...extra });

test('SQL: burza v2 (bloky 57 a 58)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(`do $$ begin
        if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
        if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    end $$;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now(), last_sign_in_at timestamptz);
${require('./sql-jmena.js')}
    create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated, public;`);
    const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');
    for (let run = 0; run < 2; run++) ok(psql(dbName, '', schema));
    q(Array.from({ length: 8 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    // 1 prodává; 2 má obsazené hnízdo; 3 má volné hnízdo; 4 a 5 přihazují; 6 má málo peříček
    nest(id(1), { base: { f: 100 }, c: {
        kal: adult(), mlady: youngOwl(), vejce: egg(), vejce2: egg(), vejce3: egg(),
        karty: adult('pustik', { kr: { s: { 'zlaty-ram': '2026-10-01', 'modra-noc': '2026-10-05' } } }),
        jedna: adult('sycek', { kr: { s: { 'zlaty-ram': '2026-10-01' } } })
    }, sb: { 'liga|abc#1': { sp: 'kalous', s: 'zlaty-ram', c: 'seda' } } });
    nest(id(2), { base: { f: 50000 }, c: { doma: youngOwl('sycek', { w: 'nest' }) } });
    nest(id(3), { base: { f: 20000, i: { vetvicky: 30 } }, c: {} });
    nest(id(4), { base: { f: 3000 }, c: {} });
    nest(id(5), { base: { f: 3000 }, c: {} });
    nest(id(6), { base: { f: 120 }, c: {} });

    await t.test('pomocné funkce a cizí řádky klient nevidí', () => {
        for (const sql of [`select nest_market_settle()`, `select nest_market_wallet('${id(2)}')`, `select nest_market_house('${id(2)}', 'sycek')`,
            `select nest_market_item('${id(1)}', 'kal', 'tvor')`, `select nest_market_card('${id(1)}', '{"sb":"liga|abc#1"}')`, `select nest_market_price('{"f":1}')`]) {
            denied(as(id(2), sql), /permission denied/);
        }
        denied(psql(dbName, `set role anon; select nest_market_history(0)`), /permission denied/);
        denied(as(null, `select nest_market_history(0)`), /Přihlas se/);
    });

    await t.test('cena bez horního limitu: jen technická mez, mladý tvor se prodá s péčí i se jménem (blok 68)', () => {
        denied(offer(id(1), { key: 'mlady-x1', kind: 'mlady', creature: 'mlady', cls: 'bezne', price: { f: 1000001 } }), /Neplatná cena/);
        denied(offer(id(1), { key: 'mlady-x1', kind: 'mlady', creature: 'mlady', cls: 'bezne', price: { i: { vetvicky: 10000 } } }), /Neplatná cena/);
        const r = json(offer(id(1), { key: 'mlady-x1', kind: 'mlady', creature: 'mlady', cls: 'bezne', price: { f: 15000, i: { vetvicky: 20 } } }));
        assert.deepEqual([r.kind, r.mode, r.status, r.price, r.dup], ['mlady', 'fixed', 'open', { f: 15000, i: { vetvicky: 20 } }, false]);
        assert.deepEqual([r.payload.c.name, r.payload.c.done, r.payload.c.sick], ['Pírko', { jidlo: '2026-12-05' }, { ryma: '2026-12-04' }]);
        assert.equal(json(offer(id(1), { key: 'mlady-x1', kind: 'mlady', creature: 'mlady', cls: 'bezne', price: { f: 15000 } })).dup, true);
        const big = json(offer(id(1), { key: 'kal-x1', kind: 'tvor', creature: 'kal', cls: 'bezne', price: { f: 1000000, i: { vetvicky: 9999 } } }));
        assert.equal(big.price.f, 1000000);
        ok(as(id(1), `select nest_market_cancel('${big.id}')`));
    });

    await t.test('cena z jakýchkoli předmětů Hnízda (blok 64): nejvýš 6 druhů, neznámý předmět ne; koupě je odečte', () => {
        // Každý předmět z katalogu projde, neznámý (i staré id kakao) ne; 7 druhů ne
        assert.deepEqual(JSON.parse(q(`select jsonb_agg(nest_market_price(jsonb_build_object('i', jsonb_build_object(x, 3))) -> 'i' ->> x) from unnest(nest_admin_item_ids()) x`)), Nest.ITEM_IDS.map(() => '3'));
        const six = { brouci: 12, sala: 1, venecek: 1, decka: 2, vitaminy: 1, vlna: 5 };
        assert.deepEqual(JSON.parse(q(`select nest_market_price(${lit({ f: 5, i: six })})`)), { f: 5, i: six });
        for (const bad of [{ i: { ...six, mech: 1 } }, { i: { kakao: 1 } }, { i: { nic: 1 } }, { i: { brouci: 1.5 } }, { i: { brouci: 10000 } }, { i: { brouci: 0 } }]) {
            assert.equal(q(`select nest_market_price(${lit(bad)}) is null`), 't', JSON.stringify(bad));
        }
        denied(offer(id(1), { key: 'vejce3-x7', kind: 'egg', creature: 'vejce3', cls: 'bezne', price: { i: { ...six, mech: 1 } } }), /Neplatná cena/);
        const r = json(offer(id(1), { key: 'vejce3-x6', kind: 'egg', creature: 'vejce3', cls: 'bezne', price: { f: 5, i: six } }));
        assert.deepEqual(r.price, { f: 5, i: six });
        // Kupující 7 má jen část věcí: koupit nejde; po doplnění zásoby ano a zůstatek je bez zaplacených věcí
        nest(id(7), { base: { f: 100, i: { brouci: 12, sala: 1, venecek: 1, decka: 1, vitaminy: 1, vlna: 5 } }, c: {} });
        denied(as(id(7), `select nest_market_buy('${r.id}')`), /dost věcí/);
        nest(id(7), { base: { f: 100, i: { brouci: 20, sala: 1, venecek: 1, decka: 2, vitaminy: 1, vlna: 5 } }, g: { 'odmena|1': { d: '2026-12-01', i: { mak: 3 } } }, c: {} });
        assert.equal(json(as(id(7), `select nest_market_buy('${r.id}')`)).status, 'sold');
        assert.deepEqual(wallet(id(7)), { f: 95, i: { brouci: 8, sala: 0, venecek: 0, decka: 0, vitaminy: 0, vlna: 0, mak: 3 } });
    });

    await t.test('mladý tvor: bez volného hnízda koupit nejde, s volným ano; zůstatek se odečte', () => {
        const mid = q(`select id from nest_market where offer_key = 'mlady-x1'`);
        denied(as(id(2), `select nest_market_buy('${mid}')`), /volné hnízdo/);
        denied(as(id(6), `select nest_market_buy('${mid}')`), /nemáš dost peříček/);
        const r = json(as(id(3), `select nest_market_buy('${mid}')`));
        assert.equal(r.status, 'sold');
        assert.deepEqual(wallet(id(3)), { f: 5000, i: { vetvicky: 10 } });
        // Dokud aplikace koupeného mladého nepřevezme, hnízdo je pro další mladé obsazené
        assert.equal(q(`select nest_market_house('${id(3)}', 'sycek')`), 'f');
        assert.equal(q(`select nest_market_house('${id(3)}', 'hyl')`), 't', 'krmítko je zvlášť');
        // Druhá koupě téže nabídky vrátí tutéž koupi
        assert.equal(json(as(id(3), `select nest_market_buy('${mid}')`)).status, 'sold');
        denied(as(id(2), `select nest_market_buy('${mid}')`), /volné hnízdo|někdo jiný/);
    });

    await t.test('karty: tvor si nechá aspoň jednu, karta na burze blokuje tvora, karta ze sbírky jen jednou', () => {
        denied(offer(id(1), { key: 'jedna-k1', kind: 'karta', card: { c: 'jedna', s: 'zlaty-ram' }, price: { f: 50 } }), /aspoň jednu kartu/);
        denied(offer(id(1), { key: 'karty-k0', kind: 'karta', card: { c: 'karty', s: 'cerveny' }, price: { f: 50 } }), /už u tvora není/);
        const k = json(offer(id(1), { key: 'karty-k1', kind: 'karta', card: { c: 'karty', s: 'zlaty-ram' }, price: { f: 50 } }));
        assert.deepEqual([k.kind, k.cls, k.card, k.creature, k.payload], ['karta', 'karta', { c: 'karty', s: 'zlaty-ram' }, '', { v: 1, k: { sp: 'pustik', s: 'zlaty-ram' } }]);
        denied(offer(id(1), { key: 'karty-k2', kind: 'karta', card: { c: 'karty', s: 'modra-noc' }, price: { f: 50 } }), /aspoň jednu kartu/);
        denied(offer(id(1), { key: 'karty-t1', kind: 'tvor', creature: 'karty', cls: 'bezne', price: { f: 50 } }), /Karta tohoto tvora je na burze/);
        // Kupující ji vidí bez zdroje (card jen prodávajícímu)
        const seen = json(as(id(2), `select nest_market_list('karta', 0)`));
        assert.deepEqual([seen.total, seen.size], [1, 20], 'po 20 na stránce (blok 65)');
        assert.equal(seen.rows[0].card, undefined);
        ok(as(id(2), `select nest_market_buy('${k.id}')`));
        // Prodaná karta se znovu neprodá (dokud ji tvor nezíská znovu)
        denied(offer(id(1), { key: 'karty-k3', kind: 'karta', card: { c: 'karty', s: 'zlaty-ram' }, price: { f: 50 } }), /už u tvora není/);
        const sb = json(offer(id(1), { key: 'sb-k1', kind: 'karta', card: { sb: 'liga|abc#1' }, price: { f: 40 } }));
        assert.deepEqual(sb.payload.k, { sp: 'kalous', s: 'zlaty-ram', c: 'seda' });
        denied(offer(id(1), { key: 'sb-k2', kind: 'karta', card: { sb: 'liga|abc#1' }, price: { f: 40 } }), /na burze nebo prodaná/);
        ok(as(id(1), `select nest_market_cancel('${sb.id}')`));
        // Denní limit: 3 nové nabídky za pražský den (i zrušené)
        q(`update nest_market set created_at = now() where offer_key in ('mlady-x1', 'kal-x1', 'sb-k1')`);
        denied(offerNow(id(1), { key: 'sb-k3', kind: 'karta', card: { sb: 'liga|abc#1' }, price: { f: 40 } }), /všechny 3 nové nabídky/);
        q(`update nest_market set created_at = now() - interval '1 day' where offer_key in ('mlady-x1', 'kal-x1', 'sb-k1')`);
    });

    let auction;
    await t.test('dražba: vyvolávací cena, vlastní dražba, krok, vedoucí, blokovaná peříčka a jejich uvolnění', () => {
        denied(offer(id(1), { key: 'vejce-a1', kind: 'egg', creature: 'vejce', cls: 'bezne', price: { f: 5 }, mode: 'auction', days: 1 }), /aspoň na 10 peříčkách/);
        denied(offer(id(1), { key: 'vejce-a1', kind: 'egg', creature: 'vejce', cls: 'bezne', price: { f: 100 }, mode: 'auction', days: 2 }), /Neplatná nabídka/);
        auction = json(offer(id(1), { key: 'vejce-a1', kind: 'egg', creature: 'vejce', cls: 'bezne', price: { f: 100 }, mode: 'auction', days: 1 }));
        assert.equal(auction.mode, 'auction');
        assert.ok(Math.abs(Date.parse(auction.ends_at) - Date.now() - 86400000) < 60000);
        denied(as(id(1), `select nest_market_bid('${auction.id}', 200)`), /Do vlastní dražby/);
        denied(as(id(4), `select nest_market_buy('${auction.id}')`), /Tohle je dražba/);
        denied(as(id(4), `select nest_market_bid('${auction.id}', 99)`), /aspoň 100 peříček/);
        const b1 = json(as(id(4), `select nest_market_bid('${auction.id}', 100)`));
        assert.deepEqual([b1.bid, b1.bids, b1.leading], [100, 1, true]);
        assert.equal(wallet(id(4)).f, 2900, 'příhoz drží peříčka');
        denied(as(id(4), `select nest_market_bid('${auction.id}', 200)`), /Teď vedeš/);
        denied(as(id(5), `select nest_market_bid('${auction.id}', 109)`), /aspoň 110 peříček/);
        denied(as(id(6), `select nest_market_bid('${auction.id}', 130)`), /Na takový příhoz nemáš/);
        ok(as(id(5), `select nest_market_bid('${auction.id}', 2000)`));
        assert.equal(wallet(id(4)).f, 3000, 'přehození uvolní peříčka');
        assert.equal(wallet(id(5)).f, 1000);
        denied(as(id(4), `select nest_market_bid('${auction.id}', 2099)`), /aspoň 2100 peříček/);
        denied(as(id(1), `select nest_market_cancel('${auction.id}')`), /s příhozem stáhnout nejde/);
        const mine4 = json(as(id(4), `select nest_market_mine()`));
        assert.deepEqual(mine4.bids.map(b => [b.id, b.leading, b.my_bid]), [[auction.id, false, 100]]);
        // RLS: příhozy vidí jen přihazující
        assert.equal(as(id(4), `select count(*) from nest_market_bids`).stdout.trim().split('\n').pop(), '1');
        assert.equal(as(id(1), `select count(*) from nest_market_bids`).stdout.trim().split('\n').pop(), '0');
    });

    await t.test('anti-sniping: příhoz v posledních 5 minutách prodlouží, nejvýš 24 hodin po původním konci', () => {
        q(`update nest_market set ends_at = now() + interval '2 minutes', ends_first = now() + interval '2 minutes' where id = '${auction.id}'`);
        const r = json(as(id(4), `select nest_market_bid('${auction.id}', 2100)`));
        const left = Date.parse(r.ends_at) - Date.now();
        assert.ok(left > 4 * 60000 && left <= 5 * 60000 + 5000, `konec za ${left} ms`);
        q(`update nest_market set ends_at = now() + interval '30 seconds', ends_first = now() - interval '24 hours' + interval '1 minute' where id = '${auction.id}'`);
        const capped = json(as(id(5), `select nest_market_bid('${auction.id}', 2205)`));
        const left2 = Date.parse(capped.ends_at) - Date.now();
        assert.ok(left2 > 30000 && left2 <= 61000, `strop: konec za ${left2} ms`);
    });

    await t.test('konec dražby bez cronu: vítěz zaplatí příhoz, prodávající dostane cenu, prohra a výhra v historii', () => {
        q(`update nest_market set ends_at = now() - interval '1 second' where id = '${auction.id}'`);
        denied(as(id(4), `select nest_market_bid('${auction.id}', 3000)`), /Dražba už skončila/);
        const mine5 = json(as(id(5), `select nest_market_mine()`));
        const won = mine5.bought.find(b => b.id === auction.id);
        assert.deepEqual([won.status, won.mode, won.price], ['sold', 'auction', { f: 2205 }]);
        assert.equal(wallet(id(5)).f, 3000 - 2205, 'výhra je zaplacená, dokud ji aplikace nepřevezme');
        assert.equal(wallet(id(4)).f, 3000);
        const sold = json(as(id(1), `select nest_market_mine()`)).mine.find(m => m.id === auction.id);
        assert.deepEqual([sold.status, sold.buyer, sold.price], ['sold', 'Hráč 5', { f: 2205 }]);
        assert.deepEqual(json(as(id(4), `select nest_market_history(0)`)).rows.map(r => [r.role, r.my_bid]), [['lost', 2100]]);
        assert.deepEqual(json(as(id(5), `select nest_market_history(0)`)).rows.map(r => [r.role, r.my_bid, r.who]), [['won', 2205, 'Hráč 1']]);
        const h1 = json(as(id(1), `select nest_market_history(0)`));
        assert.deepEqual([h1.size, h1.total, h1.rows.length], [20, 6, 6], 'i prodej za předměty, po 20 na stránce (blok 65)');
        assert.deepEqual(json(as(id(1), `select nest_market_history(1)`)).rows, [], 'druhá stránka je prázdná');
        const roles = h1.rows.map(r => r.role).sort();
        assert.deepEqual(roles, ['back', 'back', 'sold', 'sold', 'sold', 'sold']);
        assert.ok(h1.rows.every((r, i) => !i || h1.rows[i - 1].at >= r.at), 'nejnovější první');
        // Dražba bez příhozu propadne a vrátí se
        const empty = json(offer(id(1), { key: 'vejce2-a1', kind: 'egg', creature: 'vejce2', cls: 'bezne', price: { f: 10 }, mode: 'auction', days: 3 }));
        q(`update nest_market set ends_at = now() - interval '1 second' where id = '${empty.id}'`);
        assert.equal(json(as(id(1), `select nest_market_mine()`)).mine.find(m => m.id === empty.id).status, 'expired');
    });

    await t.test('připsání bez časového limitu: nepřevzatá cena i po 100 dnech, převzatá jen 60 dní', () => {
        q(`update nest_market set done_at = now() - interval '100 days', created_at = now() - interval '101 days' where id = '${auction.id}'`);
        assert.ok(json(as(id(1), `select nest_market_mine()`)).mine.some(m => m.id === auction.id), 'prodávající cenu ještě nepřevzal');
        assert.ok(json(as(id(5), `select nest_market_mine()`)).bought.some(m => m.id === auction.id), 'kupující výhru ještě nepřevzal');
        q(`update bonus_progress set data = jsonb_set(data, '{hnizdo,g}', '{"burza|${auction.id}": {"d": "2026-12-06", "f": 2205}}') where user_id = '${id(1)}'`);
        q(`update bonus_progress set data = jsonb_set(jsonb_set(data, '{hnizdo,g}', '{"burzak|${auction.id}": {"d": "2026-12-06"}}'), '{hnizdo,bz}', '{"${auction.id}": {"d": "2026-12-06", "f": 2205}}') where user_id = '${id(5)}'`);
        assert.ok(!json(as(id(1), `select nest_market_mine()`)).mine.some(m => m.id === auction.id));
        assert.ok(!json(as(id(5), `select nest_market_mine()`)).bought.some(m => m.id === auction.id));
        assert.equal(wallet(id(5)).f, 3000 - 2205, 'platba v bz se neodečte dvakrát');
    });

    await t.test('souběh: dvě koupě naráz, dva stejné příhozy naráz, příhozy jednoho hráče do dvou dražeb', async () => {
        nest(id(1), { base: { f: 100 }, c: { a: egg(), b: egg(), c: egg() } });
        const fixed = json(offer(id(1), { key: 'a-x1', kind: 'egg', creature: 'a', cls: 'bezne', price: { f: 100 } }));
        const both = await Promise.all([asAsync(id(2), `select nest_market_buy('${fixed.id}')`), asAsync(id(3), `select nest_market_buy('${fixed.id}')`)]);
        assert.equal(both.filter(r => r.status === 0).length, 1, both.map(r => r.stderr).join(' | '));
        assert.match(both.find(r => r.status !== 0).stderr, /někdo jiný/);
        const a1 = json(offer(id(1), { key: 'b-a1', kind: 'egg', creature: 'b', cls: 'bezne', price: { f: 100 }, mode: 'auction', days: 7 }));
        const a2 = json(offer(id(1), { key: 'c-a1', kind: 'egg', creature: 'c', cls: 'bezne', price: { f: 100 }, mode: 'auction', days: 7 }));
        const race = await Promise.all([asAsync(id(4), `select nest_market_bid('${a1.id}', 500)`), asAsync(id(2), `select nest_market_bid('${a1.id}', 500)`)]);
        assert.equal(race.filter(r => r.status === 0).length, 1, race.map(r => r.stderr).join(' | '));
        assert.match(race.find(r => r.status !== 0).stderr, /aspoň 525 peříček/);
        assert.equal(q(`select bid_f || ' ' || bids from nest_market where id = '${a1.id}'`), '500 1');
        // Hráč 6 (120 peříček) do dvou dražeb naráz: projde jen jeden příhoz
        const two = await Promise.all([asAsync(id(6), `select nest_market_bid('${a2.id}', 100)`), asAsync(id(6), `select nest_market_bid('${a2.id}', 100)`)]);
        assert.equal(two.filter(r => r.status === 0).length, 1);
        q(`update nest_market set bidder_id = null, bid_f = 0, bids = 0 where id = '${a2.id}'`);
        q(`delete from nest_market_bids where market_id = '${a2.id}'`);
        const split = await Promise.all([asAsync(id(6), `select nest_market_bid('${a2.id}', 100)`), asAsync(id(6), `select nest_market_bid('${a1.id}', 600)`)]);
        assert.ok(split.filter(r => r.status === 0).length <= 1, 'zůstatek se počítá postupně');
        assert.ok(wallet(id(6)).f >= 0);
    });

    await t.test('souběh příhozu a konce: dražbu drženou příhozem vyhodnocení přeskočí, příhoz po konci neprojde', async () => {
        nest(id(1), { base: { f: 100 }, c: { d: egg(), e: egg() } });
        const a = json(offer(id(1), { key: 'd-a1', kind: 'egg', creature: 'd', cls: 'bezne', price: { f: 50 }, mode: 'auction', days: 1 }));
        q(`update nest_market set ends_at = now() + interval '1 second', ends_first = now() + interval '1 second' where id = '${a.id}'`);
        // Příhoz drží řádek 2 s; mezitím konec uplyne a čtení (vyhodnocení) řádek přeskočí
        const slow = asAsync(id(2), `begin; select nest_market_bid('${a.id}', 50); select pg_sleep(2); commit;`);
        await new Promise(resolve => setTimeout(resolve, 1300));
        const reader = await asAsync(id(3), `select nest_market_mine()`);
        assert.equal(reader.status, 0, reader.stderr);
        assert.equal((await slow).status, 0);
        assert.equal(q(`select status || ' ' || bid_f from nest_market where id = '${a.id}'`), 'open 50', 'příhoz v poslední chvíli prodloužil dražbu');
        q(`update nest_market set ends_at = now() - interval '1 second' where id = '${a.id}'`);
        denied(as(id(3), `select nest_market_bid('${a.id}', 100)`), /Dražba už skončila/);
        ok(as(id(3), `select nest_market_list(null, 0)`));
        assert.equal(q(`select status || ' ' || buyer_id from nest_market where id = '${a.id}'`), `sold ${id(2)}`);
        // Mladý tvor v dražbě: vedoucí příhoz drží volné hnízdo
        nest(id(7), { base: { f: 1000 }, c: {} });
        nest(id(1), { base: { f: 100 }, c: { m1: youngOwl('sycek', { w: 'wait' }), m2: youngOwl('kalous', { w: 'nest' }) } });
        const y1 = json(offer(id(1), { key: 'm1-a1', kind: 'mlady', creature: 'm1', cls: 'bezne', price: { f: 10 }, mode: 'auction', days: 1 }));
        const y2 = json(offer(id(1), { key: 'm2-a1', kind: 'mlady', creature: 'm2', cls: 'bezne', price: { f: 10 }, mode: 'auction', days: 1 }));
        ok(as(id(7), `select nest_market_bid('${y1.id}', 10)`));
        denied(as(id(7), `select nest_market_bid('${y2.id}', 10)`), /volné hnízdo/);
        denied(as(id(2), `select nest_market_bid('${y2.id}', 10)`), /volné hnízdo/);
    });

    await t.test('souběh koupě a výměny (schéma 109): z jedněch peříček nejde ze dvou zařízení naráz koupit i nabídnout výměnu, v žádném pořadí', async () => {
        q(`insert into friendships (user_id, friend_id) values ('${id(7)}', '${id(8)}'); update friendships set status = 'accepted' where user_id = '${id(7)}'`);
        const swap = (key) => `select nest_swap_offer('${id(8)}', '${key}', '{"f": 60, "i": {}, "c": [], "k": []}'::jsonb, '{}'::jsonb);`;
        const slow = (sql) => asAsync(id(7), `begin; ${sql} select pg_sleep(1.2); commit;`);
        for (const [i, first] of ['koupě', 'výměna', 'příhoz'].entries()) {
            q(`update nest_market set status = 'cancelled' where status = 'open'; delete from nest_swaps where from_id = '${id(7)}'`);
            nest(id(7), { base: { f: 1000 }, c: {} });
            nest(id(7), { base: { f: 1100 - wallet(id(7)).f }, c: {} });   // dřívější koupě se od základu odečítají: k útratě je přesně 100
            assert.equal(wallet(id(7)).f, 100);
            nest(id(1), { base: { f: 0 }, c: { [`k${i}`]: egg() } });
            const o = json(offer(id(1), { key: `k${i}-s1`, kind: 'egg', creature: `k${i}`, cls: 'bezne', price: { f: 60 }, ...(first === 'příhoz' ? { mode: 'auction', days: 1 } : {}) }));
            const buy = first === 'příhoz' ? `select nest_market_bid('${o.id}', 60);` : `select nest_market_buy('${o.id}');`;
            const [x, y] = first === 'výměna' ? [swap(`klic-soubeh-${i}`), buy] : [buy, swap(`klic-soubeh-${i}`)];
            const running = slow(x);
            await new Promise(resolve => setTimeout(resolve, 500));
            const second = await asAsync(id(7), y);
            assert.equal((await running).status, 0, first);
            assert.notEqual(second.status, 0, `${first}: druhá platba ze stejných peříček projít nesmí`);
            assert.match(second.stderr, /peříček|V zásobě nemáš všechno/);
            assert.equal(wallet(id(7)).f, 40, `${first}: zbývá 40, ne -20`);
        }
    });

    await t.test('stavba po šesti krocích (blok 71): zůstatek odečte poloviční klíč jen bez hraničního, stejně jako aplikace; hnízdo stojí s hraničními klíči', () => {
        const start = { vetvicky: 300, mech: 200, vlna: 100 };
        const cases = [
            {},
            { 'lipa|1a': '2026-12-01' },
            { 'lipa|1a': '2026-12-01', 'lipa|1': '2026-12-02' },
            { 'lipa|1': '2026-12-02', 'lipa|2a': '2026-12-03' },
            { 'lipa|1a': '2026-12-01', 'lipa|1': '2026-12-01', 'lipa|2a': '2026-12-02', 'lipa|2': '2026-12-02', 'lipa|3a': '2026-12-03', 'lipa|3': '2026-12-03', 'skala|1a': '2026-12-04' },
            { 'lipa|1': '2026-12-01', 'lipa|2': '2026-12-02', 'lipa|3': '2026-12-03', 'skala|1': '2026-12-04', 'skala|2a': '2026-12-05' }
        ];
        for (const bd of cases) {
            nest(id(8), { base: { f: 0, i: start }, c: {}, bd });
            const state = Nest.parse({ v: Nest.VERSION, seed: 's', start: '2026-10-01', offer: { n: 0, next: '' }, c: {}, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: start, better: '' }, me: 'd', play: { d: '', n: 0 }, bd });
            const app = Nest.balance(state).items;
            const server = wallet(id(8)).i;
            for (const mat of Nest.MATERIALS) assert.equal(server[mat] || 0, app[mat] || 0, `${Object.keys(bd)}: ${mat}`);
        }
        // Poloviční klíč bez hraničního hnízdo nepostaví: dub obsazený, lípa rozestavěná = žádné volné hnízdo
        nest(id(8), { base: { f: 0, i: start }, c: { doma: youngOwl('sycek', { w: 'nest' }) }, bd: { 'lipa|1': '2026-12-01', 'lipa|2': '2026-12-02', 'lipa|3a': '2026-12-03' } });
        assert.equal(q(`select nest_market_house('${id(8)}', 'sycek')`), 'f');
        nest(id(8), { base: { f: 0, i: start }, c: { doma: youngOwl('sycek', { w: 'nest' }) }, bd: { 'lipa|1': '2026-12-01', 'lipa|2': '2026-12-02', 'lipa|3a': '2026-12-03', 'lipa|3': '2026-12-04' } });
        assert.equal(q(`select nest_market_house('${id(8)}', 'sycek')`), 't');
    });
});
