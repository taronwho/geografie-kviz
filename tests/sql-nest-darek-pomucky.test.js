// Ochrana série a pomůcky v dárku od Mudrlanta v databázi (PostgreSQL 16, blok 105 v supabase/schema.sql, docs/sovicka/34b-mudrlant.md):
// obsah balíčku verze 4, přijetí připíše pomůcky do zásoby a ochranu do odměn účtu právě jednou (i dvakrát, i ze dvou zařízení naráz), co se
// nevejde, zůstane ve schránce, naplánovaný dárek, upozornění na telefon, zápis odměn ze zařízení, které o dárku neví (keep_rewards_dar),
// Burza, starší dárky, přístup a opakovaná aktualizace. Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync, spawn } = require('node:child_process');
const Nest = require('../nest.js');
const Rewards = require('../rewards.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_darek_pomucky_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const asSql = (uid, sql) => `set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`;
const as = (uid, sql) => psql(dbName, asSql(uid, sql));
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const json = (r) => JSON.parse(ok(r).stdout.trim().split('\n').pop());
const denied = (r, re) => { assert.notEqual(r.status, 0, `mělo selhat: ${r.stdout}`); if (re) assert.match(r.stderr, re); return r.stderr; };
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const ADMIN = id(1);
const u = (tools, rest = {}) => ({ v: 4, b: { ...rest, u: tools } });
const sendTo = (to, payload, { note = 'Pro radost', wrap = 'vanoce' } = {}) => as(ADMIN, `select dev_nest_grant('${to}', 'balicek', ${lit(payload)}, '${note}', '${wrap}');`);
const inbox = (uid) => json(as(uid, 'select nest_gift_inbox(1);')); // aplikace s vánoční scénou (blok 106)
const claimSql = (gid) => `select nest_gift_claim('${gid}');`;
const claim = (uid, gid) => as(uid, claimSql(gid));
const stock = (uid) => JSON.parse(q(`select coalesce(jsonb_object_agg(kind, count) filter (where count > 0), '{}'::jsonb) from player_items where user_id = '${uid}'`));
const rewards = (uid) => JSON.parse(q(`select coalesce(rewards, 'null'::jsonb) from profiles where id = '${uid}'`));
const setRewards = (uid, value) => q(`update profiles set rewards = ${value === null ? 'null' : lit(value)} where id = '${uid}'`);
const setStock = (uid, kind, count) => q(`insert into player_items (user_id, kind, count) values ('${uid}', '${kind}', ${count}) on conflict (user_id, kind) do update set count = excluded.count`);
const push = (uid) => q(`select count(*) from nest_gift_push_items() where user_id = '${uid}'`);
const wait = (uid, sql) => new Promise(resolve => {
    const p = spawn('psql', args(dbName, asSql(uid, sql)));
    let out = ''; let err = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
    p.on('close', status => resolve({ status, stdout: out, stderr: err }));
});

test('SQL: ochrana série a pomůcky v dárku od Mudrlanta (blok 105)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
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
    q(Array.from({ length: 20 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    q(`insert into dev_admins (user_id) values ('${ADMIN}'); update profiles set push_hnizdo = true`);

    await t.test('obsah: pomůcky a ochrana mají verzi 4, počet nejvýš strop, neznámý druh a starší verze neprojdou', () => {
        const box = (payload) => JSON.parse(q(`select nest_admin_box(${lit(payload)})`));
        assert.deepEqual(box(u({ serie: 2, fifty: 1 })), { kind: 'balicek', payload: { v: 4, b: { u: { serie: 2, fifty: 1 } } } });
        assert.deepEqual(box(u({ heart: 1 }, { f: 50, i: { vitaminy: 2 }, p: ['liga'] })).payload, { v: 4, b: { f: 50, i: { vitaminy: 2 }, p: ['liga'], u: { heart: 1 } } });
        // Bez pomůcek zůstávají verze jako dřív, ať dárek vidí i starší aplikace
        assert.equal(box({ v: 4, b: { f: 5 } }).payload.v, 1);
        assert.equal(box({ v: 4, b: { p: ['liga'], u: {} } }).payload.v, 2);
        assert.match(box({ v: 3, b: { u: { serie: 1 } } }).error, /jen v balíčku verze 4/);
        assert.match(box(u({ xp: 1 })).error, /Pomůcka xp ve hře není\./);
        assert.match(box(u({ serie: 3 })).error, /1 až 2/);
        assert.match(box(u({ extra_move: 2 })).error, /1 až 1/);
        for (const bad of [0, -1, 1.5, '1', null]) assert.match(box(u({ fifty: bad })).error, /Počet u pomůcky fifty je 1 až 2/, String(bad));
        assert.match(box({ v: 4, b: { u: [] } }).error, /objekt/);
        assert.match(box({ v: 4, b: { u: {} } }).error, /prázdný/);
        // Stropy se drží stropů hry a obrázků v aplikaci
        for (const kind of ['extra_move', 'fifty', 'chain_rescue', 'revive', 'double_hit', 'freeze', 'heart', 'free_hint', 'attempt']) assert.equal(q(`select nest_pomucka_cap('${kind}') = player_item_cap('${kind}')`), 't', kind);
        assert.equal(q("select nest_pomucka_cap('serie')"), String(Rewards.MAX_FREEZES));
        // Na Burzu nejdou, obyčejný balíček dál ano
        denied(as(ADMIN, `select dev_market_system_offer('balicek', ${lit(u({ fifty: 1 }))}, '{"f": 50}'::jsonb, 'fixed', 0, '');`), /jdou jen darovat, na Burzu ne/);
        ok(as(ADMIN, `select dev_market_system_offer('balicek', '{"v": 1, "b": {"f": 10}}'::jsonb, '{"i": {"vitaminy": 1}}'::jsonb, 'fixed', 0, '');`));
        denied(as(id(2), `select dev_nest_grant('${id(3)}', 'balicek', ${lit(u({ fifty: 1 }))}, '', 'mudrlant');`), /dev_admins/);
    });

    await t.test('vejde se: přijetí připíše pomůcky i ochranu jednou, ani opakovaně, ani ze dvou zařízení naráz se nezapočítá znovu', async () => {
        const me = id(2);
        const g = json(sendTo(me, u({ serie: 1, fifty: 2, attempt: 1 })));
        const row = inbox(me).in[0];
        assert.deepEqual([row.id, row.full, row.stuck, row.rest, row.wrap], [g.id, {}, false, undefined, 'vanoce']);
        assert.equal(push(me), '1');
        const both = await Promise.all([wait(me, claimSql(g.id)), wait(me, claimSql(g.id)), wait(me, claimSql(g.id))]);
        for (const r of both) { const j = json(r); assert.deepEqual([j.status, j.payload, j.left], ['claimed', u({ serie: 1, fifty: 2, attempt: 1 }), undefined]); }
        assert.deepEqual(stock(me), { fifty: 2, attempt: 1 });
        const r = rewards(me);
        assert.deepEqual([r.freezes, r.dar, r.v], [1, 1, 1]);
        assert.ok(Math.abs(r.freezesAt - Date.now()) < 60000, 'čas změny v ms jako v aplikaci');
        assert.deepEqual(json(claim(me, g.id)).payload, u({ serie: 1, fifty: 2, attempt: 1 }));
        assert.deepEqual([stock(me), rewards(me)], [{ fifty: 2, attempt: 1 }, r]);
        assert.deepEqual([inbox(me).in.length, inbox(me).got.length, push(me)], [0, 1, '0']);
        assert.equal(q(`select count(*) from player_item_grants where user_id = '${me}' and key like 'gift:${g.id}:%' and granted`), '3');
        // Odměny, které hráč měl, zůstaly
        const keep = { ...Rewards.payload(Rewards.parse({})), freezes: 0, freezesAt: 4102444800000, earned: ['q:2026-12-01'], diplomas: { zemepis: '2026-12-01' } };
        setRewards(id(3), keep);
        json(claim(id(3), json(sendTo(id(3), u({ serie: 2 }))).id));
        const after = rewards(id(3));
        assert.deepEqual([after.freezes, after.dar, after.earned, after.diplomas], [2, 2, keep.earned, keep.diplomas]);
        assert.equal(after.freezesAt, 4102444800001, 'hodiny telefonu napřed: změna je i tak novější');
        assert.deepEqual(Rewards.merge(Rewards.parse(keep), after).freezes, 2);
    });

    await t.test('nevejde se nic: dárek se nepřijme, čeká celý a schránka to ví, po použití jde přijmout', () => {
        const me = id(4);
        setRewards(me, { v: 1, freezes: 2, freezesAt: 1000 });
        setStock(me, 'heart', 1);
        const g = json(sendTo(me, u({ serie: 1 })));
        const h = json(sendTo(me, u({ heart: 1 })));
        const both = json(sendTo(me, u({ serie: 2, heart: 1 })));
        const at = (x) => inbox(me).in.find(row => row.id === x.id);
        assert.deepEqual([at(g).full, at(g).stuck], [{ serie: 1 }, true]);
        assert.deepEqual([at(h).full, at(h).stuck], [{ heart: 1 }, true]);
        assert.deepEqual([at(both).full, at(both).stuck], [{ serie: 2, heart: 1 }, true]);
        denied(claim(me, g.id), /Ochrany série máš plné\. Dárek počká ve schránce\./);
        denied(claim(me, h.id), /Pomůcky máš plné\. Dárek počká ve schránce\./);
        denied(claim(me, both.id), /Pomůcky i ochrany série máš plné\. Dárek počká ve schránce\./);
        assert.deepEqual([inbox(me).in.length, inbox(me).got.length], [3, 0]);
        assert.equal(q(`select count(*) from player_item_grants where user_id = '${me}'`), '0', 'nic nezůstalo zapsané');
        assert.deepEqual(rewards(me), { v: 1, freezes: 2, freezesAt: 1000 });
        setStock(me, 'heart', 0);
        assert.deepEqual([at(h).full, at(h).stuck], [{}, false]);
        assert.equal(json(claim(me, h.id)).status, 'claimed');
        assert.deepEqual(stock(me), { heart: 1 });
        // Odmítnout jde i dárek, který se nevejde
        assert.equal(json(as(me, `select nest_gift_decline('${g.id}');`)).status, 'declined');
    });

    await t.test('vejde se část: přijde, co se vešlo, zbytek čeká jako nový dárek se stejným obalem a poznámkou', () => {
        const me = id(5);
        setRewards(me, { v: 1, freezes: 1, freezesAt: 1000 });
        setStock(me, 'fifty', 2);
        const today = json(as(ADMIN, 'select dev_nest_mudrlant();')).today_grants;
        const g = json(sendTo(me, u({ serie: 2, fifty: 1, revive: 2 }, { f: 40 })));
        assert.deepEqual([inbox(me).in[0].full, inbox(me).in[0].stuck], [{ serie: 1, fifty: 1 }, false]);
        const row = json(claim(me, g.id));
        assert.deepEqual([row.id, row.status, row.payload], [g.id, 'claimed', u({ serie: 1, revive: 2 }, { f: 40 })]);
        const left = row.left;
        assert.deepEqual([left.payload, left.status, left.rest, left.stuck, left.full, left.wrap, left.note, left.kind], [u({ serie: 1, fifty: 1 }), 'sent', true, true, { serie: 1, fifty: 1 }, 'vanoce', 'Pro radost', 'balicek']);
        assert.match(left.key, /^mudrlant-[0-9a-f]{12}$/);
        assert.deepEqual([stock(me), rewards(me).freezes, rewards(me).dar], [{ fifty: 2, revive: 2 }, 2, 1]);
        const box = inbox(me);
        assert.deepEqual([box.in.map(r => r.id), box.got.map(r => r.id)], [[left.id], [g.id]]);
        assert.equal(push(me), '0', 'zbytek telefon neohlašuje');
        // Podruhé (druhé zařízení, ztracená odpověď): stejný výsledek, žádný další zbytek
        const again = json(claim(me, g.id));
        assert.deepEqual([again.payload, again.left], [row.payload, undefined]);
        assert.equal(q(`select count(*) from nest_admin_grants where to_id = '${me}'`), '2');
        // Přehled správce zbytek ukazuje, denní limit ho nepočítá podruhé
        const over = json(as(ADMIN, 'select dev_nest_mudrlant();'));
        assert.equal(over.today_grants, today + 1);
        assert.equal(over.grants.find(r => r.id === left.id).rest, true);
        // Uvolnilo se místo jen pro 50/50: zase část, zbytek je dál jeden
        setStock(me, 'fifty', 1);
        const second = json(claim(me, left.id));
        assert.deepEqual([second.payload, second.left.payload], [u({ fifty: 1 }), u({ serie: 1 })]);
        assert.deepEqual([stock(me).fifty, inbox(me).in.length], [2, 1]);
        setRewards(me, { ...rewards(me), freezes: 1, freezesAt: Date.now() + 5000 });
        assert.equal(json(claim(me, second.left.id)).left, undefined);
        assert.deepEqual([rewards(me).freezes, rewards(me).dar, inbox(me).in.length], [2, 2, 0]);
        // V balíčku je i něco jiného: přijme se, i když se z pomůcek nevešlo nic
        const f = json(sendTo(me, u({ fifty: 1 }, { f: 10 })));
        assert.deepEqual([inbox(me).in[0].full, inbox(me).in[0].stuck], [{ fifty: 1 }, false]);
        const mixed = json(claim(me, f.id));
        assert.deepEqual([mixed.payload, mixed.left.payload], [{ v: 4, b: { f: 10 } }, u({ fifty: 1 })]);
        // Správce může zbytek vzít zpět
        assert.equal(json(as(ADMIN, `select dev_nest_grant_cancel('${mixed.left.id}');`)).status, 'cancelled');
        assert.equal(inbox(me).in.length, 0);
        denied(claim(me, mixed.left.id), /vzal zpět/);
    });

    await t.test('naplánovaný dárek: do doručení o něm hráč neví, zbytek drží čas doručení', () => {
        const me = id(6);
        const g = json(as(ADMIN, `select dev_nest_grant('${me}', 'balicek', ${lit(u({ extra_move: 1, serie: 1 }))}, '', 'vanoce', to_char((now() + interval '2 hours') at time zone 'Europe/Prague', 'YYYY-MM-DD"T"HH24:MI'));`));
        assert.equal(g.planned, true);
        assert.equal(inbox(me).in.length, 0);
        denied(claim(me, g.id), /neexistuje/);
        assert.deepEqual([stock(me), rewards(me)], [{}, null]);
        q(`update nest_admin_grants set deliver_at = now() - interval '5 minutes' where id = '${g.id}'`);
        setStock(me, 'extra_move', 1);
        const row = json(claim(me, g.id));
        assert.deepEqual([row.payload, row.left.payload, row.left.created_at], [u({ serie: 1 }), u({ extra_move: 1 }), row.created_at]);
        assert.deepEqual(rewards(me).freezes, 1);
    });

    await t.test('zápis odměn ze zařízení, které o dárku neví: ochrana se neztratí ani nepřičte dvakrát', () => {
        const me = id(7);
        const save = (value) => ok(as(me, `update profiles set rewards = ${lit(value)} where id = '${me}';`));
        const base = Rewards.payload(Rewards.parse({}));
        save({ ...base, freezes: 1, freezesAt: 5000 });
        assert.deepEqual([rewards(me).freezes, rewards(me).dar || 0], [1, 0]);
        const g = json(sendTo(me, u({ serie: 1 })));
        json(claim(me, g.id));
        const at = rewards(me).freezesAt;
        assert.deepEqual([rewards(me).freezes, rewards(me).dar], [2, 1]);
        // Zařízení s novou aplikací mezitím ochranu použilo a uložilo stav bez dárku
        save({ ...base, freezes: 0, freezesAt: at + 10, dar: 0 });
        assert.deepEqual([rewards(me).freezes, rewards(me).dar, rewards(me).freezesAt], [1, 1, at + 10]);
        // Podruhé stejný zápis: pořád jen jedna darovaná ochrana
        save({ ...base, freezes: 0, freezesAt: at + 10, dar: 0 });
        assert.deepEqual([rewards(me).freezes, rewards(me).dar], [1, 1]);
        // Zařízení, které dárek zná, zapisuje přesně
        save({ ...base, freezes: 0, freezesAt: at + 20, dar: 1 });
        assert.deepEqual([rewards(me).freezes, rewards(me).dar], [0, 1]);
        // Starší aplikace pole dar neposílá: počet má z účtu, dar zůstane
        save({ ...base, dar: undefined, freezes: 2, freezesAt: at + 30 });
        assert.deepEqual([rewards(me).freezes, rewards(me).dar], [2, 1]);
        // Starší aplikace s počtem starším než v účtu (zápis se s dárkem minul): platí počet z účtu
        save({ ...base, dar: undefined, freezes: 0, freezesAt: at });
        assert.deepEqual([rewards(me).freezes, rewards(me).dar, rewards(me).freezesAt], [2, 1, at + 30]);
        // Bez dárku se nic nemění a mazání projde
        const other = id(8);
        ok(as(other, `update profiles set rewards = ${lit({ ...base, dar: undefined, freezes: 1, freezesAt: 7 })} where id = '${other}';`));
        assert.deepEqual([rewards(other).freezes, rewards(other).dar], [1, undefined]);
        setRewards(me, null);
        assert.equal(rewards(me), null);
    });

    await t.test('starší dárky, cizí hráč a přístup: beze změny', () => {
        const me = id(9);
        const old = json(sendTo(me, { v: 1, b: { f: 25 } }));
        const egg = json(as(ADMIN, `select dev_nest_grant('${me}', 'egg', ${lit(Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra' }, '2026-12-24').payload)}, '', 'mudrlant');`));
        for (const row of inbox(me).in) assert.deepEqual([row.full, row.stuck, row.rest], [undefined, undefined, undefined]);
        assert.deepEqual(json(claim(me, old.id)).payload, { v: 1, b: { f: 25 } });
        assert.equal(json(claim(me, egg.id)).status, 'claimed');
        assert.deepEqual([stock(me), rewards(me)], [{}, null]);
        const g = json(sendTo(me, u({ fifty: 1 })));
        denied(claim(id(10), g.id), /neexistuje/);
        denied(as('', claimSql(g.id)), /permission denied|Přihlas se/);
        for (const call of [`nest_pomucky_in('${me}', '${g.id}', '{"fifty": 2}'::jsonb)`, `nest_pomucky_over('${me}', '{"fifty": 2}'::jsonb)`, "nest_pomucka_cap('serie')", "nest_serie_have('{}'::jsonb)", "nest_serie_dar('{}'::jsonb)"]) denied(as(me, `select ${call};`), /permission denied/);
        assert.deepEqual(stock(me), {});
    });

    await t.test('opakovaná aktualizace nic nezmění, dárky i zbytky zůstanou', () => {
        const me = id(11);
        setStock(me, 'fifty', 1);
        const row = json(claim(me, json(sendTo(me, u({ fifty: 2 }))).id));
        const before = [stock(me), inbox(me)];
        ok(psql(dbName, '', supabase('aktualizace-104-na-105.sql')));
        ok(psql(dbName, '', supabase('schema.sql')));
        assert.deepEqual([stock(me), inbox(me)], before);
        assert.deepEqual(row.left.payload, u({ fifty: 1 }));
        assert.ok(Number(q('select schema_version()')) >= 105);
    });
});
