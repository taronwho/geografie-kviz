// Výměna karet v Hnízdě (PostgreSQL 16): blok 59 v supabase/schema.sql (docs/SOVICKA.md oddíl 33b, zatím nenasazený). Obsah karty bere
// server z Hnízda v účtu, poslední karta tvora nejde, karta v nabídce nejde podruhé, přání, přijetí jinou kartou, opakované přijetí,
// jedna karta do dvou výměn, odmítnutí a zrušení, limit 3 denně, karta z výměny 30 dní, blokovaný hráč a RLS; karta na burze
// (blok 58) nejde do výměny a karta ve výměně nejde na burzu.
// Spouští se jen když je dostupný psql a server (viz tests/sql-security.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_nestkarty_${process.pid}`;
const psql = (db, sql, file) => spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])], { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';
const C = '33333333-3333-3333-3333-333333333333';
const asUser = (uid, sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`);
const last = (result) => result.stdout.trim().split('\n').pop();
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return JSON.parse(last(r)); };
const denied = (r, re) => { assert.notEqual(r.status, 0, 'mělo selhat'); if (re) assert.match(r.stderr, re); return r.stderr; };
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;

const bootstrap = `
do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated, public;`;

const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' });
const kr = (styles) => ({ s: Object.fromEntries(styles.map(s => [s, '2026-11-01'])), o: { e: 'm' } });
const nestA = () => ({
    sb: { 'liga|2026-10#0': { sp: 'sycek', s: 'kronika', d: '2026-11-01' }, 'liga|2026-10#1': { sp: 'dracek', s: 'hologram', c: 'pulnocni', d: '2026-11-01' } },
    c: {
        kal: { sp: 'kalous', hatched: '2026-09-01', w: 'forest', col: 'puvodni', kr: kr(['list', 'akvarel', 'folie']) },
        solo: { sp: 'sycek', hatched: '2026-09-01', w: 'forest', kr: kr(['list']) },
        pryc: { sp: 'sycek', hatched: '2026-09-01', w: 'memory', end: 'gift', kr: kr(['list', 'mraz']) }
    }
});
const nestB = () => ({
    sb: { 'mistr|zemepis#2': { sp: 'kalous', s: 'mraz', d: '2026-11-02' }, 'vymk|0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10#0': { sp: 'sycek', s: 'list', d: today, z: 1 } },
    c: { jeho: { sp: 'sycek', hatched: '2026-09-01', w: 'nest', col: 'puvodni', kr: kr(['list', 'vitraz']) } }
});
const saveNest = (uid, hn) => q(`insert into bonus_progress (user_id, data, rev, updated_at) values ('${uid}', ${lit({ hnizdo: hn })}, 1, now() - interval '1 minute')
    on conflict (user_id) do update set data = excluded.data, updated_at = now() - interval '1 minute'`);

test('SQL: výměna karet v Hnízdě (blok 59)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(bootstrap);
    const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');
    for (let run = 0; run < 2; run++) { const r = psql(dbName, '', schema); assert.equal(r.status, 0, `schema.sql běh ${run + 1}: ${r.stderr}`); }
    q(`insert into auth.users (id, email, raw_user_meta_data) values
        ('${A}', 'a@example.com', '{"full_name": "Alena"}'), ('${B}', 'b@example.com', '{"full_name": "Bohumil"}'), ('${C}', 'c@example.com', '{"full_name": "Cecil"}')`);
    q(`insert into friendships (user_id, friend_id, status) values ('${A}', '${B}', 'pending')`);
    q(`update friendships set status = 'accepted' where user_id = '${A}' and friend_id = '${B}'`);
    saveNest(A, nestA());
    saveNest(B, nestB());
    saveNest(C, nestA());

    let offerId = '';
    await t.test('karty přítele: sbírka i karty tvorů, ne poslední karta, ne vzpomínka, ne čerstvá karta z výměny; jen přátelé', () => {
        const items = ok(asUser(B, `select nest_card_items('${A}')`));
        const refs = items.map(i => i.card).sort();
        assert.deepEqual(refs, ['kr:kal:akvarel', 'kr:kal:folie', 'kr:kal:list', 'sb:liga|2026-10#0', 'sb:liga|2026-10#1']);
        const holo = items.find(i => i.card === 'sb:liga|2026-10#1').payload;
        assert.deepEqual(holo, { v: 1, sp: 'dracek', s: 'hologram', c: 'pulnocni' });
        assert.deepEqual(items.find(i => i.card === 'kr:kal:folie').payload, { v: 1, sp: 'kalous', s: 'folie', o: { e: 'm' } });
        const bItems = ok(asUser(A, `select nest_card_items('${B}')`)).map(i => i.card).sort();
        assert.deepEqual(bItems, ['kr:jeho:list', 'kr:jeho:vitraz', 'sb:mistr|zemepis#2']);
        denied(asUser(C, `select nest_card_items('${A}')`), /jen s přáteli/);
        denied(psql(dbName, `set role anon; select nest_card_items('${A}')`));
    });

    await t.test('nabídka: obsah ze serveru, poslední karta ne, dvakrát stejný klíč vrátí původní, karta podruhé ne', () => {
        denied(asUser(A, `select nest_card_offer('${B}', 'solo-k1', 'kr:solo:list', null)`), /Poslední kartu tvora/);
        denied(asUser(A, `select nest_card_offer('${B}', 'pryc-k1', 'kr:pryc:mraz', null)`), /není uložená/);
        denied(asUser(A, `select nest_card_offer('${B}', 'nic-k1', 'kr:kal:mraz', null)`), /není uložená/);
        denied(asUser(A, `select nest_card_offer('${C}', 'kal-k1', 'kr:kal:folie', null)`), /jen s přáteli/);
        denied(asUser(A, `select nest_card_offer('${B}', 'x', 'sb:ne platne', null)`), /Neplatná výměna/);
        denied(asUser(A, `select nest_card_offer('${B}', 'kal-k1', 'kr:kal:folie', 'sb:vymk|0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10#0')`), /kamaráda se teď vyměnit nedá/);
        const row = ok(asUser(A, `select nest_card_offer('${B}', 'kal-k1', 'kr:kal:folie', 'kr:jeho:vitraz')`));
        assert.equal(row.status, 'offered');
        assert.equal(row.dup, false);
        assert.deepEqual(row.payload, { v: 1, sp: 'kalous', s: 'folie', o: { e: 'm' } });
        assert.equal(row.want, 'kr:jeho:vitraz');
        offerId = row.id;
        const dup = ok(asUser(A, `select nest_card_offer('${B}', 'kal-k1', 'kr:kal:folie', null)`));
        assert.equal(dup.dup, true);
        assert.equal(dup.id, offerId);
        denied(asUser(A, `select nest_card_offer('${B}', 'kal-k2', 'kr:kal:folie', null)`), /už je v nabídce/);
    });

    await t.test('přijetí: jen přání, jen příjemce, atomicky obě strany; podruhé stejný výsledek', () => {
        denied(asUser(C, `select nest_card_accept('${offerId}', 'j-k1', 'kr:jeho:list')`), /neexistuje/);
        denied(asUser(B, `select nest_card_accept('${offerId}', 'j-k1', 'kr:jeho:list')`), /jinou kartu/);
        const acc = ok(asUser(B, `select nest_card_accept('${offerId}', 'j-k1', 'kr:jeho:vitraz')`));
        assert.equal(acc.status, 'accepted');
        assert.equal(acc.back_card, 'kr:jeho:vitraz');
        assert.deepEqual(acc.back_payload, { v: 1, sp: 'sycek', s: 'vitraz', o: { e: 'm' } });
        assert.equal(ok(asUser(B, `select nest_card_accept('${offerId}', 'j-k1', 'kr:jeho:vitraz')`)).status, 'accepted');
        denied(asUser(B, `select nest_card_accept('${offerId}', 'j-k2', 'kr:jeho:vitraz')`), /neplatí/);
        denied(asUser(A, `select nest_card_close('${offerId}')`), /hotová/);
        // Karta, která odešla, jde z jiné nabídky ven, dokud se Hnízdo neuloží (kopie v účtu je starší)
        denied(asUser(B, `select nest_card_offer('${A}', 'jeho-v', 'kr:jeho:vitraz', null)`), /není uložená/);
    });

    await t.test('jedna karta nejde do dvou výměn: přijetí kartou, která je v mé nabídce', () => {
        const mine = ok(asUser(B, `select nest_card_offer('${A}', 'mist-k1', 'sb:mistr|zemepis#2', null)`));
        const other = ok(asUser(A, `select nest_card_offer('${B}', 'liga-k1', 'sb:liga|2026-10#0', null)`));
        denied(asUser(B, `select nest_card_accept('${other.id}', 'mist-k2', 'sb:mistr|zemepis#2')`), /v nabídce/);
        // Zrušení vlastní nabídky kartu uvolní (aplikace ji vrátí)
        assert.equal(ok(asUser(B, `select nest_card_close('${mine.id}')`)).status, 'cancelled');
        // Hnízdo B v účtu pořád kartu má a úschova kx má návrat: jde ji dát
        saveNest(B, { ...nestB(), kx: { 'mist-k1': { r: 'mistr|zemepis#2', d: today, b: 1 } } });
        const acc = ok(asUser(B, `select nest_card_accept('${other.id}', 'mist-k2', 'sb:mistr|zemepis#2')`));
        assert.equal(acc.status, 'accepted');
        assert.deepEqual(acc.back_payload, { v: 1, sp: 'kalous', s: 'mraz' });
        // Vyměněnou kartu ze sbírky už znovu nabídnout nejde, ani když ji Hnízdo v účtu omylem pořád má
        saveNest(B, nestB());
        denied(asUser(B, `select nest_card_offer('${A}', 'mist-k3', 'sb:mistr|zemepis#2', null)`), /vyměněná/);
        // Karta v úschově podle Hnízda (kx bez návratu) také ne
        saveNest(A, { ...nestA(), kx: { 'x-k': { r: 'liga|2026-10#1', d: today } } });
        denied(asUser(A, `select nest_card_offer('${B}', 'liga-k5', 'sb:liga|2026-10#1', null)`), /vyměněná nebo v nabídce/);
        saveNest(A, nestA());
    });

    await t.test('odmítnutí, přehled, limit 3 denně, karta z výměny 30 dní, blokovaný hráč a RLS', () => {
        denied(asUser(B, `select nest_card_offer('${A}', 'vym-k', 'sb:vymk|0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10#0', null)`), /30 dnech/);
        const third = ok(asUser(A, `select nest_card_offer('${B}', 'liga-k3', 'sb:liga|2026-10#1', null)`));
        assert.equal(ok(asUser(B, `select nest_card_close('${third.id}')`)).status, 'declined');
        const inbox = ok(asUser(A, `select nest_card_inbox()`));
        assert.equal(inbox.today, 3);
        assert.equal(inbox.limit, 3);
        assert.deepEqual(inbox.out.map(r => r.status).sort(), ['accepted', 'accepted', 'declined']);
        denied(asUser(A, `select nest_card_offer('${B}', 'kal-k9', 'kr:kal:list', null)`), /všechny 3 výměny karet/);
        const bIn = ok(asUser(B, `select nest_card_inbox()`));
        assert.equal(bIn.acc.length, 2);
        assert.equal(bIn.in.length, 0);
        // RLS: tabulku čtou jen oba hráči, zapisovat nejde
        assert.equal(last(asUser(C, 'select count(*) from nest_card_trades')), '0');
        assert.equal(last(asUser(A, 'select count(*) from nest_card_trades')), '4');
        denied(asUser(A, `insert into nest_card_trades (from_id, to_id, offer_key, card, payload) values ('${A}', '${B}', 'x', 'kr:kal:list', '{}')`));
        denied(asUser(A, `update nest_card_trades set status = 'cancelled'`));
        denied(asUser(A, `select nest_card_item('${A}', 'kr:kal:list')`));
        // Prošlá nabídka: expired a přijmout nejde
        q(`update nest_card_trades set created_at = now() - interval '8 days', status = 'offered', back_key = null, back_card = null, back_payload = null, done_at = null where offer_key = 'liga-k3'`);
        assert.equal(ok(asUser(A, `select nest_card_inbox()`)).out.find(r => r.key === 'liga-k3').status, 'expired');
        denied(asUser(B, `select nest_card_accept('${third.id}', 'x-k', 'kr:jeho:list')`), /neplatí/);
        // Blokování: nabídka od blokovaného se neukáže a nejde přijmout
        q(`update nest_card_trades set created_at = now() where offer_key = 'liga-k3'`);
        q(`insert into player_blocks (blocker, blocked) values ('${B}', '${A}')`);
        assert.equal(ok(asUser(B, `select nest_card_inbox()`)).in.length, 0);
        denied(asUser(B, `select nest_card_accept('${third.id}', 'x-k', 'kr:jeho:list')`), /neexistuje/);
    });

    await t.test('karta na burze nejde do výměny a karta ve výměně nejde na burzu (bloky 58 a 59)', () => {
        const D = '44444444-4444-4444-4444-444444444444';
        const E = '55555555-5555-5555-5555-555555555555';
        q(`insert into auth.users (id, email, raw_user_meta_data) values ('${D}', 'd@example.com', '{"full_name": "Dana"}'), ('${E}', 'e@example.com', '{"full_name": "Emil"}')`);
        q(`insert into friendships (user_id, friend_id, status) values ('${D}', '${E}', 'pending')`);
        q(`update friendships set status = 'accepted' where user_id = '${D}' and friend_id = '${E}'`);
        const nestD = () => ({
            sb: { 'liga|2026-10#0': { sp: 'sycek', s: 'kronika', d: '2026-11-01' }, 'liga|2026-10#1': { sp: 'dracek', s: 'list', d: '2026-11-01' },
                'liga|2026-10#2': { sp: 'kalous', s: 'mraz', d: '2026-11-01' } },
            c: { kal: { sp: 'kalous', hatched: '2026-09-01', w: 'forest', col: 'puvodni', kr: kr(['list', 'akvarel', 'folie', 'mraz']) } }
        });
        saveNest(D, nestD());
        saveNest(E, nestB());
        const market = (key, card) => asUser(D, `select nest_market_offer('${key}', 'karta', null, ${lit(card)}, ${lit({ f: 50 })}, null, 'fixed', null)`);
        // Na burze: karta ze sbírky i karta tvora; do výměny pak nejdou (ani jako přání kamaráda)
        const onMarket = ok(market('d-m1', { sb: 'liga|2026-10#0' }));
        ok(market('d-m2', { c: 'kal', s: 'folie' }));
        denied(asUser(D, `select nest_card_offer('${E}', 'd-k1', 'sb:liga|2026-10#0', null)`), /na burze/);
        denied(asUser(D, `select nest_card_offer('${E}', 'd-k2', 'kr:kal:folie', null)`), /na burze/);
        denied(asUser(E, `select nest_card_offer('${D}', 'e-k1', 'kr:jeho:list', 'sb:liga|2026-10#0')`), /kamaráda se teď vyměnit nedá/);
        const offered = ok(asUser(E, `select nest_card_items('${D}')`)).map(i => i.card);
        assert.ok(!offered.includes('sb:liga|2026-10#0') && !offered.includes('kr:kal:folie'), 'karty na burze kamarád nevidí');
        // Úschova burzy podle Hnízda v účtu (sbb bez návratu) také
        saveNest(D, { ...nestD(), sbb: { 'liga|2026-10#2': { k: 'd-m9', d: today } } });
        denied(asUser(D, `select nest_card_offer('${E}', 'd-k3', 'sb:liga|2026-10#2', null)`), /na burze/);
        saveNest(D, nestD());
        // Ve výměně: karta tvora i karta ze sbírky na burzu nejdou
        ok(asUser(D, `select nest_card_offer('${E}', 'd-k4', 'kr:kal:akvarel', null)`));
        const sbTrade = ok(asUser(D, `select nest_card_offer('${E}', 'd-k5', 'sb:liga|2026-10#1', null)`));
        denied(market('d-m3', { c: 'kal', s: 'akvarel' }), /ve výměně/);
        denied(market('d-m4', { sb: 'liga|2026-10#1' }), /ve výměně/);
        // Úschova výměny podle Hnízda v účtu (kx bez návratu b) také
        saveNest(D, { ...nestD(), kx: { 'd-k8': { r: 'liga|2026-10#2', d: today } } });
        denied(market('d-m5', { sb: 'liga|2026-10#2' }), /výměny/);
        saveNest(D, nestD());
        // Zrušená výměna kartu uvolní pro burzu, stažená nabídka z burzy kartu uvolní pro výměnu
        assert.equal(ok(asUser(D, `select nest_card_close('${sbTrade.id}')`)).status, 'cancelled');
        q(`update nest_market set created_at = created_at - interval '1 day'`);
        ok(market('d-m6', { sb: 'liga|2026-10#1' }));
        ok(asUser(D, `select nest_market_cancel('${onMarket.id}')`));
        ok(asUser(D, `select nest_card_offer('${E}', 'd-k6', 'sb:liga|2026-10#0', null)`));
        denied(asUser(D, `select nest_card_busy('${D}', 'sb:liga|2026-10#0')`));
    });
});
