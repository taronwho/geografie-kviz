// Výměna čehokoliv mezi přáteli (PostgreSQL 16): blok 69 v supabase/schema.sql (docs/sovicka/44-vymena-cehokoliv.md). Nabídka balíčku
// (peříčka, předměty, tvorové, vejce, karty) za balíček, úschova (zůstatek, tvor a karta nejdou jinam), přijetí zapíše obě strany naráz
// a selže, když něco chybí (výměna pak zůstane nabídnutá), odmítnutí, zrušení a vypršení úschovu uvolní, limity, přátelé a RLS.
// Spouští se jen když je dostupný psql a server (viz tests/sql-security.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_nestsmena_${process.pid}`;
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
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now(), last_sign_in_at timestamptz);
${require('./sql-jmena.js')}
create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated, public;`;

const kr = (styles) => ({ s: Object.fromEntries(styles.map(s => [s, '2026-11-01'])), o: { e: 'm' } });
// A: 200 peříček, 6 mechu, 4 větvičky; dospělý kalous se 3 kartami, sýček s jednou kartou, vejce ve skladu, karta ve sbírce
const nestA = () => ({
    g: { 'start|1': { d: '2026-11-01', f: 200, i: { mech: 6, vetvicky: 4 } } },
    sb: { 'liga|2026-10#0': { sp: 'sycek', s: 'kronika', d: '2026-11-01' }, 'liga|2026-10#1': { sp: 'dracek', s: 'hologram', c: 'pulnocni', d: '2026-11-01' } },
    c: {
        kal: { sp: 'kalous', hatched: '2026-09-01', w: 'forest', col: 'puvodni', kr: kr(['list', 'akvarel', 'folie']) },
        solo: { sp: 'sycek', hatched: '2026-09-01', w: 'forest', kr: kr(['list']) },
        vejce: { eg: { s: 'ovalne-hladke', c: 'kremova' }, got: '2026-11-01', w: 'sklad' }
    }
});
// B: 50 peříček, 3 vlny; dospělý sýček s kartami, karta ve sbírce
const nestB = () => ({
    g: { 'start|1': { d: '2026-11-01', f: 50, i: { vlna: 3 } } },
    sb: { 'mistr|zemepis#2': { sp: 'kalous', s: 'mraz', d: '2026-11-02' } },
    c: { jeho: { sp: 'sycek', hatched: '2026-09-01', w: 'forest', col: 'puvodni', kr: kr(['list', 'vitraz']) } }
});
const saveNest = (uid, hn) => q(`insert into bonus_progress (user_id, data, rev, updated_at) values ('${uid}', ${lit({ hnizdo: hn })}, 1, now() - interval '1 minute')
    on conflict (user_id) do update set data = excluded.data, updated_at = now() - interval '1 minute'`);
const wallet = (uid) => JSON.parse(q(`select nest_market_wallet('${uid}')`));
const offer = (uid, to, key, give, want = {}) => asUser(uid, `select nest_swap_offer('${to}', '${key}', ${lit(give)}, ${lit(want)})`);

test('SQL: výměna čehokoliv mezi přáteli (blok 69)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(bootstrap);
    const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');
    for (let run = 0; run < 2; run++) { const r = psql(dbName, '', schema); assert.equal(r.status, 0, `schema.sql běh ${run + 1}: ${r.stderr}`); }
    assert.ok(Number(q('select schema_version()')) >= 69, 'výměna čehokoliv je od schématu 69');
    q(`insert into auth.users (id, email, raw_user_meta_data) values
        ('${A}', 'a@example.com', '{"full_name": "Alena"}'), ('${B}', 'b@example.com', '{"full_name": "Bohumil"}'), ('${C}', 'c@example.com', '{"full_name": "Cecil"}')`);
    q(`insert into friendships (user_id, friend_id, status) values ('${A}', '${B}', 'pending')`);
    q(`update friendships set status = 'accepted' where user_id = '${A}' and friend_id = '${B}'`);
    saveNest(A, nestA());
    saveNest(B, nestB());
    saveNest(C, nestA());

    const give = { f: 30, i: { mech: 2 }, c: [{ id: 'kal', key: 'kal-s1' }, { id: 'vejce', key: 'vejce-s1' }], k: [{ ref: 'sb:liga|2026-10#0', key: 'sb-k1' }] };
    const want = { f: 10, i: { vlna: 1 }, c: ['jeho'], k: ['sb:mistr|zemepis#2'] };
    let first = null;

    await t.test('nabídka: obsah tvorů a karet ze serveru, úschova v zůstatku, podruhé týž klíč vrátí tutéž nabídku', () => {
        assert.deepEqual(wallet(A), { f: 200, i: { mech: 6, vetvicky: 4 } });
        first = ok(offer(A, B, 'smena-1', give, want));
        assert.equal(first.status, 'offered');
        assert.equal(first.dup, false);
        assert.equal(first.from, 'Alena');
        assert.equal(first.give.f, 30);
        assert.deepEqual(first.give.c.map(c => [c.id, c.key, c.kind]), [['kal', 'kal-s1', 'tvor'], ['vejce', 'vejce-s1', 'egg']]);
        assert.equal(first.give.c[0].payload.c.sp, 'kalous');
        assert.deepEqual(first.give.k[0].payload, { v: 1, sp: 'sycek', s: 'kronika' });
        assert.deepEqual([first.want.f, first.want.i, first.want.c.map(c => c.id), first.want.k.map(k => k.ref)], [10, { vlna: 1 }, ['jeho'], ['sb:mistr|zemepis#2']]);
        assert.equal(first.want.c[0].payload.c.sp, 'sycek');
        assert.deepEqual(wallet(A), { f: 170, i: { mech: 4, vetvicky: 4 } });
        const again = ok(offer(A, B, 'smena-1', give, want));
        assert.equal(again.id, first.id);
        assert.equal(again.dup, true);
    });

    await t.test('úschova: tvor, karta tvora i karta ze sbírky nejdou darovat, vyměnit, prodat ani nabídnout podruhé', () => {
        denied(offer(A, B, 'smena-2', { c: [{ id: 'kal', key: 'kal-s2' }] }), /ve výměně s kamarádem/);
        denied(offer(A, B, 'smena-2', { k: [{ ref: 'sb:liga|2026-10#0', key: 'sb-k2' }] }), /ve výměně s kamarádem/);
        denied(asUser(A, `select nest_gift_send('${B}', 'dar-kal', 'kal')`), /ve výměně s kamarádem/);
        denied(asUser(A, `select nest_trade_offer('${B}', 'vym-kal', 'kal', null)`), /ve výměně s kamarádem/);
        denied(asUser(A, `select nest_card_offer('${B}', 'kv-sb', 'sb:liga|2026-10#0', null)`), /ve výměně s kamarádem/);
        assert.match(q(`select nest_card_busy('${A}', 'sb:liga|2026-10#0')`), /ve výměně s kamarádem/);
        assert.match(q(`select nest_market_item('${A}', 'kal', 'tvor') ->> 'error'`), /ve výměně s kamarádem/);
        // Peříčka v úschově nejdou utratit znovu: zbývá 170
        denied(offer(A, B, 'smena-3', { f: 171 }), /nemáš všechno/);
    });

    await t.test('pravidla balíčku: prázdný, cizí předmět, karta tvora s tvorem, všechny karty tvora, jen přátelé, cizí tvor v přání', () => {
        denied(offer(A, B, 'smena-4', {}), /aspoň jednu věc/);
        denied(offer(A, B, 'smena-4', { i: { zlato: 1 } }), /Neplatná výměna/);
        denied(offer(A, B, 'smena-4', { c: [{ id: 'solo', key: 's-1' }], k: [{ ref: 'kr:solo:list', key: 's-2' }] }), /i se všemi kartami/);
        denied(offer(A, B, 'smena-4', { k: [{ ref: 'kr:solo:list', key: 's-2' }] }), /aspoň jednu kartu|Poslední kartu/);
        denied(offer(C, A, 'smena-4', { f: 1 }), /jen s přáteli/);
        denied(offer(A, B, 'smena-4', { f: 1 }, { c: ['kal'] }), /tvor kamaráda se teď vyměnit nedá/);
        denied(offer(A, B, 'smena-4', { f: 1 }, { k: ['kr:jeho:list', 'kr:jeho:vitraz'] }), /karta kamaráda se teď vyměnit nedá/);
    });

    await t.test('přijetí: jen přesně to, co kamarád chce; chybějící věc výměnu nezapíše a nabídka zůstane', () => {
        denied(asUser(B, `select nest_swap_accept('${first.id}', ${lit({ c: [{ id: 'jeho', key: 'b-1' }] })})`), /přesně to, co kamarád chce/);
        denied(asUser(C, `select nest_swap_accept('${first.id}', ${lit({ c: [{ id: 'jeho', key: 'b-1' }], k: [{ ref: 'sb:mistr|zemepis#2', key: 'b-2' }] })})`), /neexistuje/);
        // B nemá vlnu: přijetí selže celé
        saveNest(B, { ...nestB(), g: { 'start|1': { d: '2026-11-01', f: 50 } } });
        denied(asUser(B, `select nest_swap_accept('${first.id}', ${lit({ c: [{ id: 'jeho', key: 'b-1' }], k: [{ ref: 'sb:mistr|zemepis#2', key: 'b-2' }] })})`), /nemáš všechno/);
        // B už tvora nemá
        saveNest(B, { ...nestB(), c: {} });
        denied(asUser(B, `select nest_swap_accept('${first.id}', ${lit({ c: [{ id: 'jeho', key: 'b-1' }], k: [{ ref: 'sb:mistr|zemepis#2', key: 'b-2' }] })})`), /není uložený v účtu/);
        assert.equal(q(`select status from nest_swaps where id = '${first.id}'`), 'offered');
        assert.equal(q(`select back is null from nest_swaps where id = '${first.id}'`), 't');
        saveNest(B, nestB());
    });

    await t.test('přijetí zapíše obě strany naráz, zůstatky obou se změní, podruhé vrátí týž výsledek', () => {
        const row = ok(asUser(B, `select nest_swap_accept('${first.id}', ${lit({ c: [{ id: 'jeho', key: 'b-1' }], k: [{ ref: 'sb:mistr|zemepis#2', key: 'b-2' }] })})`));
        assert.equal(row.status, 'accepted');
        assert.equal(row.back.f, 10);
        assert.deepEqual(row.back.i, { vlna: 1 });
        assert.deepEqual(row.back.c.map(c => [c.id, c.key, c.kind]), [['jeho', 'b-1', 'tvor']]);
        assert.deepEqual(row.back.k[0].payload, { v: 1, sp: 'kalous', s: 'mraz' });
        assert.ok(row.done_at);
        // Peníze drží výměna u obou (aplikace jim přijaté připíše pod pevným klíčem)
        assert.deepEqual(wallet(A), { f: 170, i: { mech: 4, vetvicky: 4 } });
        assert.deepEqual(wallet(B), { f: 40, i: { vlna: 2 } });
        const again = ok(asUser(B, `select nest_swap_accept('${first.id}', ${lit({ c: [{ id: 'jeho', key: 'b-1' }], k: [{ ref: 'sb:mistr|zemepis#2', key: 'b-2' }] })})`));
        assert.equal(again.status, 'accepted');
        denied(asUser(A, `select nest_swap_close('${first.id}')`), /už je hotová/);
        // Vyměněná karta ze sbírky už nejde nikam (ani když Hnízdo v účtu ještě nic neví)
        assert.match(q(`select nest_card_busy('${A}', 'sb:liga|2026-10#0')`), /odešla do výměny/);
        assert.match(q(`select nest_card_busy('${B}', 'sb:mistr|zemepis#2')`), /odešla do výměny/);
        // Tvor dávaný při přijetí, dokud se Hnízdo neuloží
        assert.match(q(`select nest_trade_item('${B}', 'jeho') ->> 'error'`), /není uložený v účtu/);
        const inbox = ok(asUser(B, 'select nest_swap_inbox()'));
        assert.equal(inbox.in.length, 0);
        assert.equal(inbox.acc.length, 1);
        const mine = ok(asUser(A, 'select nest_swap_inbox()'));
        assert.equal(mine.out.length, 1);
        assert.equal(mine.today, 1);
        assert.equal(mine.open, 0);
    });

    await t.test('odmítnutí a zrušení uvolní úschovu; vypršelá nabídka taky a přijmout ji nejde', () => {
        const before = wallet(A);
        const two = ok(offer(A, B, 'smena-5', { f: 50, c: [{ id: 'solo', key: 'solo-s5' }] }));
        assert.equal(wallet(A).f, before.f - 50);
        assert.match(q(`select nest_trade_item('${A}', 'solo') ->> 'error'`), /ve výměně s kamarádem/);
        assert.equal(ok(asUser(B, `select nest_swap_close('${two.id}')`)).status, 'declined');
        assert.deepEqual(wallet(A), before);
        assert.equal(q(`select nest_trade_item('${A}', 'solo') ? 'error'`), 'f');
        const three = ok(offer(A, B, 'smena-6', { i: { vetvicky: 4 } }));
        assert.equal(wallet(A).i.vetvicky, 0);
        assert.equal(ok(asUser(A, `select nest_swap_close('${three.id}')`)).status, 'cancelled');
        assert.equal(wallet(A).i.vetvicky, 4);
        // Limit 3 nabídky denně (smena-1, smena-5, smena-6)
        denied(offer(A, B, 'smena-7', { f: 1 }), /všechny 3 výměny/);
        q(`update nest_swaps set created_at = now() - interval '8 days' where offer_key in ('smena-5', 'smena-6') and from_id = '${A}'`);
        const four = ok(offer(A, B, 'smena-7', { f: 20 }));
        assert.equal(wallet(A).f, before.f - 20);
        q(`update nest_swaps set created_at = now() - interval '8 days' where id = '${four.id}'`);
        assert.deepEqual(wallet(A), before);
        const old = ok(asUser(B, 'select nest_swap_inbox()'));
        assert.equal(old.in.length, 0);
        assert.equal(ok(asUser(A, 'select nest_swap_inbox()')).out.find(r => r.id === four.id).status, 'expired');
        denied(asUser(B, `select nest_swap_accept('${four.id}', '{}'::jsonb)`), /už neplatí/);
    });

    await t.test('dárek (prázdné přání) a ochrana nabízejícího: přijetí selže, když nabízející mezitím utratil', () => {
        q(`update nest_swaps set created_at = now() - interval '2 days' where from_id = '${A}'`);
        const gift = ok(offer(A, B, 'smena-8', { f: 100 }));
        // A mezitím utratil peříčka jinde (Hnízdo v účtu má výdaj)
        saveNest(A, { ...nestA(), dev: { d1: { f: 150, b: {}, u: {} } } });
        denied(asUser(B, `select nest_swap_accept('${gift.id}', '{}'::jsonb)`), /nemá všechno, co nabízí/);
        assert.equal(q(`select status from nest_swaps where id = '${gift.id}'`), 'offered');
        saveNest(A, nestA());
        const done = ok(asUser(B, `select nest_swap_accept('${gift.id}', '{}'::jsonb)`));
        assert.equal(done.status, 'accepted');
        assert.deepEqual(done.back.c, []);
    });

    await t.test('RLS a práva: cizí hráč výměny nečte, tabulku nikdo nepíše, pomocné funkce volat nejde', () => {
        assert.equal(last(asUser(C, 'select count(*) from nest_swaps')), '0');
        assert.equal(Number(last(asUser(A, 'select count(*) from nest_swaps'))) > 0, true);
        denied(asUser(A, `insert into nest_swaps (from_id, to_id, offer_key, give, want) values ('${A}', '${B}', 'x', '{}', '{}')`), /permission denied/);
        denied(asUser(A, `update nest_swaps set status = 'accepted'`), /permission denied/);
        denied(asUser(A, `select nest_swap_take('${B}', '{"c": [], "k": []}'::jsonb)`), /permission denied/);
        denied(asUser(A, `select nest_market_wallet('${B}')`), /permission denied/);
        denied(asUser('', 'select nest_swap_inbox()'), /Přihlas se|permission denied/);
        const exported = ok(asUser(A, 'select export_my_data() -> \'hnizdo_vymeny_cehokoliv\''));
        assert.ok(exported.length >= 4);
    });
});
