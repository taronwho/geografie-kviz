// Obsah dárků a nabídek od Mudrlanta (PostgreSQL 16, schéma 104 v supabase/schema.sql, docs/sovicka/34b-mudrlant.md): všechno, co hra má,
// jde darovat (předměty, druhy, barvy, styly karet, tvary a barvy vajec, skutečná vejce, balíčky karet). Přibude-li do hry něco nového
// a server to nezná, test spadne. Dál skutečné vejce druhu (re), karta v dospělosti u vejce v balíčku, tvorové v balíčku věcí, všech
// 12 balíčků karet v dárku i na Burze a karta z nového balíčku na Burze a ve výměně karet.
// Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Nest = require('../nest.js');
const { Cards } = Nest;

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_obsah_${process.pid}`;
const psql = (db, sql, file) => spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const as = (uid, sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`);
const json = (r) => { assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim().split('\n').pop()); };
const denied = (r, re) => { assert.notEqual(r.status, 0, `mělo selhat: ${r.stdout}`); assert.match(r.stderr, re); };
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const nest = (uid, h) => q(`insert into bonus_progress (user_id, data, updated_at) values ('${uid}', jsonb_build_object('hnizdo', ${lit(h)}), now() - interval '1 minute')
    on conflict (user_id) do update set data = excluded.data, updated_at = excluded.updated_at`);
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date());
const item = (kind, payload) => JSON.parse(q(`select nest_admin_item('${kind}', ${lit(payload)})`));
const box = (payload) => JSON.parse(q(`select nest_admin_box(${lit(payload)})`));
const grant = (uid, to, gift) => json(as(uid, `select dev_nest_grant('${to}', '${gift.kind}', ${lit(gift.payload)}, null, 'mudrlant');`));
const offer = (uid, o, price) => as(uid, `select dev_market_system_offer('${o.kind}', ${lit(o.payload)}, ${lit(price)}, 'fixed', null, null);`);
const claim = (uid, gid) => json(as(uid, `select nest_gift_claim('${gid}')`));
// Kontrola mnoha obsahů naráz: { klíč: chyba } jen u těch, které server odmítl
// (dlouhý dotaz jde přes vstup, na příkazovou řádku by se nevešel)
const long = (sql) => { const r = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', dbName, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1'], { encoding: 'utf8', input: sql, maxBuffer: 64 * 1024 * 1024 }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const refused = (fn, rows) => JSON.parse(long(`select coalesce(jsonb_object_agg(x.k, x.r ->> 'error') filter (where x.r ? 'error'), '{}') from (
    select r ->> 'k' as k, ${fn} as r from jsonb_array_elements(${lit(rows)}) r) x;`));

// Božské vejce ani tvora Mudrlant nedaruje a server je nezná (oddíl 180)
const READY = Nest.READY_IDS.filter(sp => !Nest.isDivineSp(sp));
const SHAPES = Object.keys(Nest.EGG_SHAPES).filter(s => !Nest.EGG_SHAPES[s].divine);
test('SQL: obsah dárků od Mudrlanta, všechno ze hry (schéma 104)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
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
    const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');
    const run = () => { const r = psql(dbName, '', schema); assert.equal(r.status, 0, r.stderr); };
    run();
    q(Array.from({ length: 4 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    q(`insert into dev_admins (user_id) values ('${id(1)}')`);
    q(`insert into friendships (user_id, friend_id, status) values ('${id(2)}', '${id(3)}', 'pending')`);
    q(`update friendships set status = 'accepted' where user_id = '${id(2)}' and friend_id = '${id(3)}'`);
    for (const n of [2, 3, 4]) nest(id(n), { base: { f: 9000 }, c: {} });

    await t.test('všechno, co hra má, server u dárku přijme: druhy a barvy, styly, vejce, předměty, balíčky karet', () => {
        // Seznamy musí být stejné: co přibude do hry, musí přibýt i sem (jinak dárek novou věc odmítne)
        const cat = JSON.parse(q('select nest_admin_catalog()'));
        const lists = {
            druhy: [Object.keys(cat.species), READY], 'tvary vajec': [Object.keys(cat.shapes), SHAPES], 'barvy vajec': [cat.egg_colors, Object.keys(Nest.EGG_COLORS)],
            'skutečná vejce': [cat.real, Nest.REAL_IDS], 'styly karet': [cat.styles, Cards.STYLE_IDS], 'styly karty vejce': [cat.egg_styles, Cards.EGG_STYLE_IDS],
            předměty: [JSON.parse(q('select to_jsonb(nest_admin_item_ids())')), Nest.ITEM_IDS], 'balíčky karet': [JSON.parse(q('select to_jsonb(nest_admin_pack_types())')), Nest.PACK_TYPES]
        };
        for (const [what, [server, app]] of Object.entries(lists)) assert.deepEqual([...server].sort(), [...app].sort(), what);
        const rows = [];
        const add = (form) => { const b = Nest.mudrlantBuild(form, today); rows.push({ k: JSON.stringify(form), kind: b.kind, p: b.payload }); return b; };
        for (const sp of READY) for (const col of Nest.colorsFor(sp)) {
            assert.equal(add({ kind: 'tvor', sp, col }).payload.c.col, col);
            add({ kind: 'karta', sp, col, card: 'list' });
            if (Nest.hasColors(sp)) assert.equal(add({ kind: 'mlady', sp, phase: 4, ac: col }).payload.c.col, col);
            if (Nest.hasColors(sp) && Nest.REAL_IDS.includes(sp)) assert.equal(add({ kind: 'egg', re: sp, ac: col }).payload.c.col, col, `${sp} ${col}`);
        }
        for (const s of SHAPES) for (const ec of Object.keys(Nest.EGG_COLORS)) add({ kind: 'egg', s, ec });
        for (const card of Cards.STYLE_IDS) { add({ kind: 'karta', sp: 'kalous', card }); add({ kind: 'egg', re: 'kos', dk: card }); add({ kind: 'tvor', sp: 'kalous', card }); }
        for (const re of Nest.REAL_IDS) for (const nt of Nest.MUDRLANT_PAINTS) add({ kind: 'egg', re, nt, ...Nest.mudrlantPaint(re) });
        assert.ok(rows.length > 2500);
        assert.deepEqual(refused(`nest_admin_item(r ->> 'kind', r -> 'p')`, rows), {});
        const boxes = [...Nest.ITEM_IDS.map(i => ({ i: { [i]: 99 } })), ...Nest.PACK_TYPES.map(p => ({ p: [p] }))].map(b => ({ k: JSON.stringify(b), p: Nest.boxBuild(b).payload }));
        assert.deepEqual(refused(`nest_admin_box(r -> 'p')`, boxes), {});
    });

    await t.test('skutečné vejce: doplnění, vzácnost, barva jen s jistým druhem, neplatné re odmítne', () => {
        const egg = (re, extra = {}) => item('egg', { v: 1, c: { eg: { s: 'ovalne-hladke', c: 'modra' }, re, ...extra } });
        const full = egg({ s: 'kos', t: 'bezne', f: 1 }, { col: 'mesicni', dk: 'zlato' });
        assert.deepEqual([full.cls, full.sp, full.payload.c.re, full.payload.c.col, full.payload.c.dk], ['bezne', '', { s: 'kos', t: 'bezne', n: 0, k: 0, p: 0, v: 0, f: 1 }, 'mesicni', 'zlato']);
        // Vzácnost podle vejce, ne podle nátěru; druh hráči neprozradí ani sloupec sp
        const rare = Nest.mudrlantBuild({ kind: 'egg', re: 'tukan', nt: 'nater', ...Nest.mudrlantPaint('tukan') }, today).payload;
        assert.equal(item('egg', rare).cls, 'vzacne');
        assert.equal(item('egg', rare).cls, Nest.marketClass(rare.c));
        for (const [re, extra, why] of [
            [{ s: 'dracek', t: 'super' }, {}, /Skutečné vejce/], [{ s: 'kos', t: 'vzacne' }, {}, /Skutečné vejce/], [{ s: 'nikdo', t: 'bezne' }, {}, /Skutečné vejce/], [{ s: 'kos' }, {}, /Skutečné vejce/],
            [{ s: 'kos', t: 'bezne', v: 2 }, {}, /Skutečné vejce/], [{ s: 'kos', t: 'bezne', f: 0 }, {}, /Skutečné vejce/], [{ s: 'kos', t: 'bezne', k: 1.5 }, {}, /Skutečné vejce/], [{ s: 'kos', t: 'bezne', x: 1 }, {}, /Skutečné vejce/],
            [{ s: 5, t: 'bezne' }, {}, /Skutečné vejce/], ['kos', {}, /Špatný typ/], [{ s: 'kos', t: 'bezne' }, { sp: 'vrabec' }, /nemůže mít druh/],
            [{ s: 'kos', t: 'bezne' }, { col: 'mesicni' }, /se známým druhem/], [{ s: 'pustik', t: 'bezne', f: 1 }, { col: 'mechova' }, /Barva mechova u druhu pustik není/],
            [{ s: 'kos', t: 'bezne' }, { eg: { s: 'supinate', c: 'modra' } }, /nemá skutečnou podobu/]
        ]) assert.match(egg(re, extra).error, why, JSON.stringify([re, extra]));
        // Hráč ho dostane přesně tak, jak ho správce poslal
        for (const nt of Nest.MUDRLANT_PAINTS) {
            const built = Nest.mudrlantBuild({ kind: 'egg', re: 'kos', nt, s: 'velke-hladke', ec: 'zlata', ac: 'ledova', dk: 'mraz' }, today);
            const got = Nest.giftRowIn(Nest.emptyState(), claim(id(4), grant(id(1), id(4), built).id), today);
            assert.ok(got.ok, got.reason);
            const c = got.state.c[got.id];
            assert.deepEqual([Nest.eggLook(c), c.col, c.dk, c.re.f, Nest.realPending(got.state).length], [Nest.eggLook(built.payload.c), 'ledova', 'mraz', 1, nt === 'hrac' ? 1 : 0], nt);
        }
    });

    await t.test('tvor ze zkušebního Hnízda se vším, co hra tvorovi zapíše, projde kontrolou', () => {
        const rows = Nest.SEND_KEYS.map(k => ({ k, p: { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kos', [k]: 'x' } } }));
        const unknown = Object.values(refused(`nest_admin_item('tvor', r -> 'p')`, rows)).filter(e => /Tvor nezná/.test(e));
        assert.deepEqual(unknown, [], 'všechny posílané vlastnosti server zná');
    });

    await t.test('balíček věcí: karta v dospělosti u vejce a tvorové (verze 3), kontrola jako u samostatného dárku', () => {
        const egg = Nest.mudrlantBuild({ kind: 'egg', re: 'tukan', ac: 'zlata', dk: 'supernova' }, today).payload.c;
        const adult = Nest.mudrlantBuild({ kind: 'tvor', sp: 'fenix', col: 'duhova', name: 'Žár', card: 'zlato' }, today).payload.c;
        const young = Nest.mudrlantBuild({ kind: 'mlady', sp: 'kalous', phase: 3, name: 'Ťuk', ac: 'mesicni', dk: 'nebe' }, today).payload.c;
        const built = Nest.boxBuild({ f: 5, e: [egg], t: [adult, young] });
        const res = box(built.payload);
        assert.equal(res.kind, 'balicek', res.error);
        assert.equal(res.payload.v, 3);
        assert.deepEqual(res.payload.b.t, [item('tvor', { v: 1, c: adult }).payload.c, item('mlady', { v: 1, c: young }).payload.c], 'jako samostatný dárek');
        assert.deepEqual(box(res.payload), res, 'podruhé beze změny');
        const many = { v: 3, b: { t: [adult, adult, adult] } };
        assert.equal(box(many).kind, 'balicek', 'tři dospělí se vejdou');
        for (const [payload, re] of [
            [{ v: 3, b: { t: [adult, adult, adult, adult] } }, /nejvýš 3/], [{ v: 3, b: { t: adult } }, /nejvýš 3/], [{ v: 2, b: { t: [adult] } }, /verze 3/], [{ v: 1, b: { f: 1, t: [adult] } }, /verze 3/],
            [{ v: 3, b: { t: [egg] } }, /Tvor v balíčku:/], [{ v: 3, b: { t: [{ ...adult, sp: 'nikdo' }] } }, /Tvor v balíčku:/], [{ v: 3, b: { t: [{ ...young, col: 'rubinova' }] } }, /Tvor v balíčku: Barva rubinova/],
            [{ v: 3, b: { t: [5] } }, /Tvor v balíčku:/], [{ v: 3, b: { t: [] } }, /prázdný/], [{ v: 5, b: { t: [adult] } }, /tvar/]
        ]) assert.match(box(payload).error || '', re, JSON.stringify(payload).slice(0, 100));
        assert.deepEqual(box({ v: 3, b: { f: 5 } }).payload, { v: 1, b: { f: 5 } }, 'bez tvorů nejnižší verze, kterou přečte i starší aplikace');
        // Dárek: vejce si barvu i kartu nese až do dospělosti, tvorové přijdou jako samostatný dárek
        const got = Nest.giftRowIn(Nest.emptyState(), claim(id(2), grant(id(1), id(2), built).id), today);
        assert.ok(got.ok, got.reason);
        const e = got.state.c[got.got.e[0].id];
        assert.deepEqual([e.col, e.dk, e.re.s], ['zlata', 'supernova', 'tukan']);
        assert.deepEqual(got.got.t.map(x => [got.state.c[x.id].name, got.state.c[x.id].w === 'forest']), [['Žár', true], ['Ťuk', false]]);
        // Burza: vystavení, hledání podle druhu tvora uvnitř, koupě
        const o = json(offer(id(1), built, { f: 50 }));
        const find = (body) => json(as(id(2), `select nest_market_find(null, 0, ${lit({ q: true, ...body })})`)).rows.map(r => r.id);
        assert.deepEqual([find({ sp: ['fenix'] }), find({ sp: ['sycek'] })], [[o.id], []]);
        assert.ok(Nest.marketView(o.payload, o.kind).box.t.length === 2);
        const bought = json(as(id(2), `select nest_market_buy('${o.id}')`));
        assert.equal(bought.status, 'sold');
        const r = Nest.reconcileMarket(Nest.emptyState(), json(as(id(2), 'select nest_market_mine()')), today);
        assert.deepEqual(Object.values(r.state.c).map(c => c.name).filter(Boolean).sort(), ['Žár', 'Ťuk'].sort());
        assert.equal(Object.values(r.state.c).find(c => c.re).re.v, 0, 'nátěr dál čeká na hráče i po koupi');
    });

    await t.test('všech 12 balíčků karet: dárek, Burza, hledání, karta z nového balíčku na Burze a ve výměně', () => {
        for (const p of Nest.PACK_TYPES) {
            const sent = grant(id(1), id(3), Nest.mudrlantGift({ kind: 'pack', pt: p }, today));
            const got = Nest.giftRowIn(Nest.emptyState(), claim(id(3), sent.id), today);
            assert.deepEqual(Nest.pendingPacks(got.state), [Nest.packGiftKey(p, sent.id, 0)], p);
            const o = json(offer(id(1), Nest.packBuild(p), { f: 10 }));
            assert.deepEqual([o.kind, Nest.marketView(o.payload, o.kind).title], ['pack', Nest.packTypeName(p)]);
        }
        const found = json(as(id(2), `select nest_market_find(null, 0, ${lit({ q: true, pt: Nest.PACK_TYPES })})`));
        assert.equal(found.total, 12, 'hledání vezme všech 12 typů naráz');
        assert.deepEqual(json(as(id(2), `select nest_market_find(null, 0, ${lit({ q: true, pt: ['cisty360'] })})`)).rows.map(r => r.payload.p.t), ['cisty360']);
        denied(offer(id(1), { kind: 'pack', payload: { v: 1, p: { t: 'drak' } } }, { f: 10 }), /Typ balíčku karet je liga, mistr/);
        denied(psql(dbName, `insert into nest_market (seller_id, system, offer_key, creature_id, kind, cls, payload, price) values (null, true, 'x', 'x', 'pack', 'karta', '{"v":1,"p":{"t":"drak"}}', '{"f":1}')`), /nest_market_pack/);
        // Otevřený Duhový balíček z dárku i z Burzy: karty z něj server zná jako každou jinou
        const gid = 'a1b2c3d4-0000-4000-8000-000000000001';
        const opened = [Nest.packGiftKey('cisty360', gid, 0), Nest.packMarketKey('platina', gid)];
        const day = Nest.addDays(today, -40);
        const sb = Object.fromEntries(opened.flatMap((key, i) => [0, 1].map(k => [`${key}#${k}`, { sp: ['kos', 'kalous', 'tukan', 'fenix'][i * 2 + k], s: 'mraz', d: day }])));
        assert.equal(Object.keys(Nest.parse({ ...Nest.emptyState(), sb }).sb).length, 4, 'aplikace klíče přijme');
        nest(id(2), { base: { f: 9000 }, c: {}, sb });
        nest(id(3), { base: { f: 9000 }, c: {}, sb: { 'liga|2026-10#0': { sp: 'sycek', s: 'les', d: day } } });
        const refs = json(as(id(3), `select nest_card_items('${id(2)}')`)).map(i => i.card).sort();
        assert.deepEqual(refs, Object.keys(sb).map(k => `sb:${k}`).sort(), 'kamarád vidí všechny karty');
        const trade = json(as(id(2), `select nest_card_offer('${id(3)}', 'novy-k1', 'sb:${opened[0]}#0', 'sb:liga|2026-10#0')`));
        assert.equal(json(as(id(3), `select nest_card_accept('${trade.id}', 'novy-k2', 'sb:liga|2026-10#0')`)).status, 'accepted');
        const sale = json(as(id(2), `select nest_market_offer('novy-m1', 'karta', null, ${lit({ sb: `${opened[1]}#0` })}, '{"f": 30}'::jsonb, null, 'fixed', null)`));
        assert.deepEqual([sale.kind, sale.payload.k.sp], ['karta', 'tukan']);
        assert.equal(json(as(id(3), `select nest_market_buy('${sale.id}')`)).status, 'sold');
    });

    await t.test('schéma jde spustit znovu i s novými nabídkami', () => {
        json(offer(id(1), Nest.boxBuild({ t: [Nest.mudrlantBuild({ kind: 'tvor', sp: 'kos' }, today).payload.c] }), { f: 20 }));
        const before = q('select count(*) from nest_market');
        run();
        assert.equal(q('select count(*) from nest_market'), before);
    });
});
