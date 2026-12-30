// Dárek a nabídky od Mudrlanta v databázi (PostgreSQL 16, blok 60 v supabase/schema.sql, docs/sovicka/34b-mudrlant.md): katalog
// odpovídá nest.js a nest-cards.js, jen dev_admins, přísná kontrola obsahu od správce, dárek sobě i jinému hráči (schránka, přijetí,
// odmítnutí, stažení, limity, export), nabídky Mudrlanta na burze (seznam, koupě bez prodávajícího, dražba, vypršení, stažení,
// hráč je stáhnout nemůže, limity, historie) a opakované spuštění schématu. Spouští se jen když je dostupný psql a server
// (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_mudrlant_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const as = (uid, sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`);
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const json = (r) => JSON.parse(ok(r).stdout.trim().split('\n').pop());
const denied = (r, re) => { assert.notEqual(r.status, 0, `mělo selhat: ${r.stdout}`); if (re) assert.match(r.stderr, re); return r.stderr; };
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const str = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const nest = (uid, h) => q(`insert into bonus_progress (user_id, data, updated_at) values ('${uid}', jsonb_build_object('hnizdo', ${lit(h)}), now() - interval '1 minute')
    on conflict (user_id) do update set data = excluded.data, updated_at = excluded.updated_at`);
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date());

// Volání správce a hráčů
const grant = (uid, to, kind, payload, note = null) => as(uid, `select dev_nest_grant(${str(to)}, ${str(kind)}, ${lit(payload)}, ${str(note)});`);
const offer = (uid, kind, payload, price, mode = 'fixed', hours = null, note = null) =>
    as(uid, `select dev_market_system_offer(${str(kind)}, ${lit(payload)}, ${lit(price)}, ${str(mode)}, ${hours === null ? 'null' : hours}, ${str(note)});`);
const item = (kind, payload) => JSON.parse(q(`select nest_admin_item(${str(kind)}, ${lit(payload)})`));
const inbox = (uid) => json(as(uid, 'select nest_gift_inbox(1);')); // aplikace s vánoční scénou (blok 106)
const mine = (uid) => json(as(uid, 'select nest_market_mine();'));
const list = (uid, cls = null) => json(as(uid, `select nest_market_list(${str(cls)}, 0);`));
const wallet = (uid) => JSON.parse(q(`select nest_market_wallet('${uid}')`));

const fenix = { v: 1, c: { eg: { s: 'ohnive' }, sp: 'fenix', got: '2026-11-01', hatched: '2026-11-03', col: 'duhova', name: 'Fénix', card: 'zlato',
    kr: { s: { zlato: '2026-11-20' }, o: { e: 'm' }, b: [{ k: 'x', s: 'zlato', d: '2026-11-21' }] }, ke: { e: { d: '2026-11-03', s: 'mechove', t: 'bezna' } },
    dr: '2026-11-30', od: 'Někdo', w: 'nest', done: { hlad: '2026-12-01' }, ps: 3 } };
const vejce = { v: 1, c: { eg: { s: 'ovalne-kropenate', c: 'modra' } } };
const mlady = { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'sycek', hatched: today, gn: 10, done: { hlad: today } } };
const karta = { v: 1, k: { sp: 'kalous', s: 'zlato', c: 'mesicni', o: { e: 'm' } } };

// Božské vejce ani tvora Mudrlant nedaruje a server je nezná (oddíl 180)
const READY = Nest.SPECIES_IDS.filter(sp => Nest.isReadySp(sp) && !Nest.isDivineSp(sp));
const SHAPES = Object.keys(Nest.EGG_SHAPES).filter(s => !Nest.EGG_SHAPES[s].divine);
test('SQL: dárek a nabídky od Mudrlanta (blok 60)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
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
    q(Array.from({ length: 7 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    // 1 správce; 2 dostává dárky; 3 kupuje; 4 a 5 přihazují; 6 hráč bez práv; 7 má plnou schránku
    q(`insert into dev_admins (user_id) values ('${id(1)}')`);
    nest(id(1), { base: { f: 100 }, c: {} });
    nest(id(3), { base: { f: 5000 }, c: {} });
    nest(id(4), { base: { f: 3000 }, c: {} });
    nest(id(5), { base: { f: 3000 }, c: {} });

    await t.test('katalog odpovídá nest.js a nest-cards.js, vzácnost jako marketClass', () => {
        const cat = JSON.parse(q('select nest_admin_catalog()'));
        const ready = READY;
        assert.deepEqual(Object.keys(cat.species).sort(), [...ready].sort(), 'jen hotové druhy');
        for (const sp of ready) {
            const s = cat.species[sp];
            assert.equal(s.tier, Nest.SPECIES[sp].tier, `${sp}: vzácnost`);
            assert.equal(s.adult, Nest.growOf(sp)[5], `${sp}: práh dospělosti`);
            assert.deepEqual([...s.colors].sort(), [...Nest.colorsFor(sp)].sort(), `${sp}: barvy`);
            assert.equal(s.season, Boolean(Nest.SPECIES[sp].season), `${sp}: svátek`);
            assert.equal(s.legend, Nest.giftSpecial({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, hatched: '2027-01-10' }) === 'legend', `${sp}: legenda`);
        }
        assert.deepEqual(Object.keys(cat.shapes).sort(), [...SHAPES].sort(), 'tvary vajec');
        for (const [s, shape] of Object.entries(Nest.EGG_SHAPES).filter(([s]) => SHAPES.includes(s))) {
            assert.deepEqual([cat.shapes[s].tier, cat.shapes[s].sp || '', Boolean(cat.shapes[s].season), Boolean(cat.shapes[s].legend)],
                [shape.tier, shape.sp || '', Boolean(shape.season), Boolean(shape.legend)], `tvar ${s}`);
        }
        assert.deepEqual(cat.egg_colors, Object.keys(Nest.EGG_COLORS));
        assert.deepEqual(cat.styles, Cards.STYLE_IDS);
        assert.deepEqual(cat.egg_styles, Cards.EGG_STYLE_IDS);
        assert.deepEqual([...cat.real].sort(), [...Nest.REAL_IDS].sort(), 'druhy se skutečným vejcem');
        // Každý druh s každým běžným tvarem a super vejce se svým druhem: vzácnost vylíhlého tvora jako nest.js marketClass
        // (nevylíhnuté vejce řekne aplikace jen podle vzhledu, druh by prozradila, docs/sovicka/72-specialni-domovy.md)
        const pairs = [];
        for (const sp of ready) for (const s of SHAPES) if (!Nest.EGG_SHAPES[s].sp || Nest.EGG_SHAPES[s].sp === sp) pairs.push([sp, s]);
        // Po částech: celý seznam je delší, než kolik smí mít jeden argument příkazu (128 kB)
        const got = {};
        for (let i = 0; i < pairs.length; i += 1000) Object.assign(got, JSON.parse(q(`select jsonb_object_agg(x.sp || '|' || x.s, public.nest_admin_item('tvor', jsonb_build_object('v', 1, 'c',
            jsonb_build_object('eg', jsonb_build_object('s', x.s), 'sp', x.sp))) ->> 'cls') from (values ${pairs.slice(i, i + 1000).map(([sp, s]) => `('${sp}', '${s}')`).join(', ')}) as x (sp, s)`)));
        for (const [sp, s] of pairs) assert.equal(got[`${sp}|${s}`], Nest.marketClass({ eg: { s, c: 'kremova' }, sp, hatched: '2027-01-10' }), `${sp} z vejce ${s}`);
    });

    await t.test('obsah od správce přijme aplikace (giftView, marketView, cardFromPayload)', () => {
        for (const sp of READY) {
            const adult = item('tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp, col: Nest.colorsFor(sp).at(-1) } });
            assert.ok(!adult.error, `${sp}: ${adult.error}`);
            assert.equal((Nest.giftView(adult.payload) || {}).kind, 'tvor', `${sp}: dospělý jako dárek`);
            assert.equal((Nest.marketView(adult.payload, 'tvor') || {}).kind, 'tvor', `${sp}: dospělý na burze`);
            const young = item('mlady', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp, gn: 5 } });
            assert.equal((Nest.marketView(young.payload, 'mlady') || {}).kind, 'mlady', `${sp}: mladý na burze`);
            assert.ok(Nest.giftCreature(young.payload, true), `${sp}: mladý s young`);
            const card = item('karta', { v: 1, k: { sp, s: 'list', c: Nest.colorsFor(sp).at(-1) } });
            assert.deepEqual(Nest.cardFromPayload(card.payload), { sp, s: 'list', ...(Nest.colorsFor(sp).at(-1) !== 'puvodni' ? { c: Nest.colorsFor(sp).at(-1) } : {}) });
        }
        const egg = item('egg', vejce);
        assert.deepEqual([egg.kind, egg.cls, Nest.giftView(egg.payload).kind, egg.payload.c.w, egg.payload.c.hatched, egg.payload.c.sp], ['egg', 'vzacne', 'egg', 'sklad', '', '']);
        assert.equal(item('egg', { v: 1, c: { eg: { s: 'perite' } } }).payload.c.sp, 'hipogryf', 'super vejce zná svůj druh');
        const f = item('tvor', fenix);
        assert.deepEqual([f.cls, f.payload.c.gn, f.payload.c.w, f.payload.c.col, f.payload.c.name, f.payload.c.eg], ['legend', 70, 'forest', 'duhova', 'Fénix', { s: 'ohnive', c: 'kremova' }]);
        for (const key of ['dr', 'od', 'done', 'ps']) assert.ok(!(key in f.payload.c), `bez ${key}`);
        assert.ok(!('b' in f.payload.c.kr), 'karta tvora bez burzy');
        assert.deepEqual(item('mlady', mlady).payload.c.done, { hlad: today }, 'mladý si nese péči');
        assert.deepEqual(item('karta', { v: 1, k: { sp: 'sycek', s: 'list', c: 'puvodni', o: {} } }).payload, { v: 1, k: { sp: 'sycek', s: 'list' } });
    });

    await t.test('obsah z okna Od Mudrlanta a ze zkoušky (mudrlantBuild, mudrlantItem) server přijme', () => {
        const pass = (kind, payload, what) => { const r = item(kind, payload); assert.ok(!r.error, `${what}: ${r.error}`); assert.equal(r.kind, kind, what); return r; };
        for (const sp of READY) {
            const col = Nest.colorsFor(sp).at(-1);
            const pose = { e: 'm', ...(Nest.wingArt(sp, 5) ? { a: 'k' } : {}) };
            pass('tvor', Nest.mudrlantBuild({ kind: 'tvor', sp, col, name: 'Dárek', card: 'zlato', pose }, today).payload, `${sp} dospělý`);
            for (const phase of [1, 2, 3, 4]) pass('mlady', Nest.mudrlantBuild({ kind: 'mlady', sp, phase, card: 'list' }, today).payload, `${sp} mladý ve fázi ${phase}`);
            pass('karta', Nest.mudrlantBuild({ kind: 'karta', sp, col, card: 'zlato', pose }, today).payload, `${sp} karta`);
        }
        for (const s of SHAPES) pass('egg', Nest.mudrlantBuild({ kind: 'egg', s, ec: 'modra', sp: 'kalous' }, today).payload, `vejce ${s}`);
        // Zkušební Hnízdo z vývojářských nástrojů: dospělý s barvou, kartou a pózou, mladý v hnízdě, vejce ve skladu
        const ago = (n) => Nest.addDays(today, -n);
        const now = Date.now();
        let s = Nest.parse({ v: Nest.VERSION, seed: 'mudr', start: ago(100), offer: { n: 0, next: '' }, c: {}, x: {}, g: {}, dev: {}, sits: {},
            base: { before: '', f: 0, i: {}, better: '' }, me: 'dmudr', play: { d: '', n: 0 } });
        const step = (r, what) => { assert.ok(r.ok, `${what}: ${r.reason}`); s = r.state; };
        step(Nest.devEgg(s, today, { s: 'ovalne-kropenate', c: 'modra', sp: 'kalous' }, now), 'vejce');
        step(Nest.devPhase(s, today, 5, now), 'dospělý');
        const adultId = Object.keys(s.c).find(cid => s.c[cid].hatched);
        step(Nest.devColor(s, today, Nest.colorsFor('kalous').at(-1), now), 'barva');
        step(Nest.devCard(s, today, adultId, 'zlato', now), 'karta');
        step(Nest.devPose(s, today, adultId, { e: 'z' }, now), 'póza');
        step(Nest.devEgg(s, today, { s: 'ovalne-hladke', c: 'kremova', sp: 'sycek' }, now + 1), 'druhé vejce');
        step(Nest.devPhase(s, today, 2, now + 1), 'mladý');
        step(Nest.devGive(s, today, { eggs: [{ s: 'perite' }, { s: 'ovalne-hladke', c: 'modra' }] }, now + 2), 'vejce do skladu');
        const items = Nest.mudrlantItems(s);
        assert.deepEqual([...new Set(items.map(i => i.kind))].sort(), ['egg', 'karta', 'mlady', 'tvor']);
        for (const it of items) {
            const got = Nest.mudrlantItem(s, it.ref);
            assert.ok(got.ok, `${it.ref}: ${got.reason}`);
            pass(got.kind, got.payload, `zkouška ${it.ref}`);
        }
    });

    await t.test('pomocné funkce a tabulky hráč nevidí; bez dev_admins nic nepošle ani nevystaví', () => {
        for (const sql of [`select nest_admin_catalog()`, `select nest_admin_item('egg', ${lit(vejce)})`, `select nest_admin_check()`, `select nest_admin_day('"2026-01-01"')`,
            `select nest_admin_pose('{}')`, `select * from nest_admin_grants`, `select * from nest_market_mudrlant`]) {
            denied(as(id(6), sql), /permission denied/);
        }
        for (const sql of [`select dev_nest_grant('${id(6)}', 'egg', ${lit(vejce)}, null)`, `select dev_market_system_offer('egg', ${lit(vejce)}, '{"f": 10}', 'fixed', null, null)`,
            `select dev_nest_mudrlant()`, `select dev_nest_grant_cancel('${id(1)}')`, `select dev_market_system_cancel('${id(1)}')`]) {
            denied(as(id(6), sql), /dev_admins/);
            denied(as(null, sql), /dev_admins/);
            denied(psql(dbName, `set role anon; ${sql}`), /permission denied/);
        }
        assert.equal(q('select count(*) from nest_admin_grants'), '0');
        assert.equal(q('select count(*) from nest_market'), '0');
    });

    await t.test('neplatný obsah odmítne s českou větou', () => {
        const bad = [
            ['xyz', vejce, /Druh je egg/],
            ['egg', { v: 2, c: vejce.c }, /Obsah musí být/],
            ['egg', { v: 1, c: vejce.c, x: 1 }, /tvar \{ "v": 1, "c"/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'neznamy' } }, /nehotový druh: neznamy/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' } } }, /potřebuje druh/],
            ['egg', { v: 1, c: { eg: { s: 'hranate' } } }, /tvar vejce \(eg\.s\): hranate/],
            ['egg', { v: 1, c: { eg: { s: 'ovalne-hladke', c: 'cerna' } } }, /barva vejce/],
            ['tvor', { v: 1, c: { eg: { s: 'ohnive' }, sp: 'sycek' } }, /líhne jen fenix/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', gn: 10 } }, /aspoň 70/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'hyl', gn: 21 } }, /aspoň 22/],
            ['mlady', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', gn: 70 } }, /nejvýš 69/],
            ['egg', { v: 1, c: { eg: { s: 'ovalne-hladke' }, hatched: today } }, /hatched musí být prázdné/],
            ['egg', { v: 1, c: { eg: { s: 'ovalne-hladke' }, gn: 3 } }, /Vejce ještě neroste/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', col: 'duhova' } }, /Barva duhova u druhu kalous není/],
            // Blok 70: barva dospělého u vejce a mladého jen barva druhu, vejce jen se známým druhem
            ['mlady', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', col: 'duhova' } }, /Barva duhova u druhu kalous není/],
            ['egg', { v: 1, c: { eg: { s: 'ovalne-hladke' }, col: 'mesicni' } }, /jen se známým druhem/],
            ['egg', { v: 1, c: { eg: { s: 'supinate' }, col: 'mesicni' } }, /Barva mesicni u druhu dracek není/],
            ['egg', { v: 1, c: { eg: { s: 'ovalne-hladke' }, got: '2999-01-01' } }, /got: den/],
            ['egg', { v: 1, c: { eg: { s: 'ovalne-hladke' }, got: '2026-02-30' } }, /got: den/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', got: '2026-11-02', hatched: '2026-11-01' } }, /hatched: den/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', grown: ['2026-11-01', '2026-11-01'] } }, /grown: nejvýš 120/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', boost: ['den'] } }, /boost: nejvýš 120/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', gn: 70.5 } }, /gn: celé číslo/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', gn: '70' } }, /Špatný typ vlastnosti: gn/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', foo: 1 } }, /nezná vlastnost: foo/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', name: 'x'.repeat(17) } }, /Jméno/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', name: '<b>' } }, /Jméno/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', card: 'zlaty-ram' } }, /styl karty \(card\)/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', kr: { s: { 'zlaty-ram': '2026-11-01' } } } }, /Karta tvora \(kr\)/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', kr: { s: [] } } }, /Karta tvora \(kr\)/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', kr: { r: [{ k: 'd', s: 'mechove' }] } } }, /Karta tvora \(kr\)/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', kr: { r: ['list'] } } }, /Karta tvora \(kr\)/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', kr: { o: { e: 'x' } } } }, /Karta tvora \(kr\)/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', ke: { f1: { s: 'mechove' } } } }, /Karty navíc/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', ke: { e: { s: 'list', l: [{ s: 'nic' }] } } } }, /Karty navíc/],
            ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', ke: { g: { s: 'list' } } } }, /Karty navíc/],
            ['karta', { v: 1, k: { sp: 'neznamy', s: 'list' } }, /nehotový druh karty: neznamy/],
            ['karta', { v: 1, k: { sp: 'kalous', s: 'zlaty-ram' } }, /styl karty: zlaty-ram/],
            ['karta', { v: 1, k: { sp: 'kalous', s: 'list', c: 'duhova' } }, /Barva duhova u druhu kalous není/],
            ['karta', { v: 1, k: { sp: 'kalous', s: 'list', o: { e: 'x' } } }, /Póza karty/],
            ['karta', { v: 1, k: { sp: 'kalous', s: 'list', x: 1 } }, /Karta nezná vlastnost: x/],
            ['karta', { v: 1, c: vejce.c }, /Karta má tvar/],
            ['egg', { v: 1, c: { ...vejce.c, ln: { x: 'y'.repeat(17000) } } }, /16 kB/]
        ];
        for (const [kind, payload, re] of bad) denied(grant(id(1), id(2), kind, payload), re);
        denied(grant(id(1), id(2), 'egg', vejce, 'x'.repeat(201)), /Poznámka/);
        denied(grant(id(1), id(1).replace(/1$/, '9'), 'egg', vejce), /Příjemce neexistuje/);
        denied(grant(id(1), null, 'egg', vejce), /Příjemce neexistuje/);
        denied(offer(id(1), 'tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous', gn: 10 } }, { f: 10 }), /aspoň 70/);
        denied(offer(id(1), 'egg', vejce, { f: 0 }), /Neplatná cena/);
        denied(offer(id(1), 'egg', vejce, { f: 9 }, 'auction'), /aspoň na 10/);
        denied(offer(id(1), 'egg', vejce, { f: 10 }, 'auction', 337), /1 až 336 hodin/);
        denied(offer(id(1), 'egg', vejce, { f: 10 }, 'swap'), /fixed/);
        assert.equal(q('select count(*) from nest_admin_grants'), '0');
        assert.equal(q('select count(*) from nest_market'), '0');
    });

    let toSelf; let toOther;
    await t.test('dárek sobě i jinému hráči: ve schránce od Mudrlanta, přijetí jako u dárku od přítele', () => {
        toSelf = json(grant(id(1), id(1), 'tvor', fenix, 'Na zkoušku'));
        assert.deepEqual([toSelf.from, toSelf.from_id, toSelf.system, toSelf.kind, toSelf.status, toSelf.to_id, toSelf.note, toSelf.young],
            ['Mudrlant', null, true, 'tvor', 'sent', id(1), 'Na zkoušku', false]);
        assert.match(toSelf.creature, /^mudrlant-[0-9a-f]{12}$/);
        assert.deepEqual([toSelf.payload.c.w, toSelf.payload.c.gn, toSelf.payload.c.name], ['forest', 70, 'Fénix']);
        toOther = json(grant(id(1), id(2), 'egg', vejce, '  Vítej v Hnízdě!  '));
        assert.equal(toOther.note, 'Vítej v Hnízdě!');
        const box = inbox(id(2));
        assert.deepEqual(box.in.map(g => [g.id, g.from, g.system, g.note, g.from_avatar]), [[toOther.id, 'Mudrlant', true, 'Vítej v Hnízdě!', '🦉']]);
        assert.deepEqual([box.out, box.back, box.today], [[], [], 0], 'dárek od Mudrlanta se nepočítá do odeslaných');
        const admin = inbox(id(1));
        assert.deepEqual([admin.in.map(g => g.id), admin.out, admin.back], [[toSelf.id], [], []], 'správce ho nemá mezi odeslanými (aplikace by tvora odebrala)');
        // Cizí dárek nejde přijmout ani odmítnout
        denied(as(id(3), `select nest_gift_claim('${toOther.id}')`), /Dárek neexistuje/);
        denied(as(id(1), `select nest_gift_claim('${toOther.id}')`), /Dárek neexistuje/);
        denied(as(id(3), `select nest_gift_decline('${toOther.id}')`), /Dárek neexistuje/);
        // Přijetí (podruhé týž výsledek) a aplikace: vejce do skladu, od Mudrlanta
        const claimed = json(as(id(2), `select nest_gift_claim('${toOther.id}')`));
        assert.deepEqual([claimed.status, claimed.from], ['claimed', 'Mudrlant']);
        assert.equal(json(as(id(2), `select nest_gift_claim('${toOther.id}')`)).status, 'claimed');
        const after = inbox(id(2));
        assert.deepEqual([after.in, after.got.map(g => g.id)], [[], [toOther.id]]);
        const state = Nest.giftIn(Nest.emptyState(), { id: claimed.id, from: claimed.from, creature: claimed.creature, payload: claimed.payload }, today);
        assert.ok(state.ok, state.reason);
        assert.deepEqual([state.state.c[state.id].w, state.state.c[state.id].od, state.state.c[state.id].eg], ['sklad', 'Mudrlant', { s: 'ovalne-kropenate', c: 'modra' }]);
        const synced = Nest.reconcileGifts(Nest.emptyState(), after, today);
        assert.deepEqual(synced.got, [state.id], 'druhé zařízení si dárek doplní ze seznamu got');
        const self = json(as(id(1), `select nest_gift_claim('${toSelf.id}')`));
        const own = Nest.giftIn(Nest.emptyState(), { id: self.id, from: self.from, creature: self.creature, payload: self.payload }, today);
        assert.deepEqual([own.state.c[own.id].w, own.state.c[own.id].sp, own.state.c[own.id].col], ['forest', 'fenix', 'duhova']);
    });

    await t.test('odmítnutí, stažení správcem, přehled a export příjemce bez správce', () => {
        const declined = json(grant(id(1), id(2), 'mlady', mlady));
        assert.equal(declined.young, true);
        assert.equal(json(as(id(2), `select nest_gift_decline('${declined.id}')`)).status, 'declined');
        assert.equal(json(as(id(2), `select nest_gift_decline('${declined.id}')`)).status, 'declined');
        denied(as(id(2), `select nest_gift_claim('${declined.id}')`), /vyřízený/);
        denied(as(id(1), `select dev_nest_grant_cancel('${declined.id}')`), /vyřízený/);
        const cancelled = json(grant(id(1), id(2), 'karta', karta));
        assert.deepEqual(cancelled.payload, { v: 1, k: { sp: 'kalous', s: 'zlato', c: 'mesicni', o: { e: 'm' } } });
        assert.equal(inbox(id(2)).in.length, 1);
        assert.equal(json(as(id(1), `select dev_nest_grant_cancel('${cancelled.id}')`)).status, 'cancelled');
        assert.equal(json(as(id(1), `select dev_nest_grant_cancel('${cancelled.id}')`)).status, 'cancelled');
        assert.equal(inbox(id(2)).in.length, 0, 'stažený dárek ze schránky zmizí');
        denied(as(id(2), `select nest_gift_claim('${cancelled.id}')`), /vzal zpět/);
        denied(as(id(2), `select nest_gift_decline('${cancelled.id}')`), /vyřízený/);
        denied(as(id(1), `select dev_nest_grant_cancel('${toOther.id}')`), /vyřízený/);
        denied(as(id(1), `select dev_nest_grant_cancel('${id(5)}')`), /neexistuje/);
        const view = json(as(id(1), 'select dev_nest_mudrlant()'));
        assert.deepEqual(view.grants.map(g => [g.status, g.to, g.admin]).sort(), [['cancelled', 'Hráč 2', 'Hráč 1'], ['claimed', 'Hráč 1', 'Hráč 1'], ['claimed', 'Hráč 2', 'Hráč 1'], ['declined', 'Hráč 2', 'Hráč 1']]);
        assert.deepEqual([view.today_grants, view.limits.grants_day], [4, 50]);
        const data = json(as(id(2), 'select export_my_data()'));
        assert.equal(data.hnizdo_od_mudrlanta.length, 3);
        assert.ok(data.hnizdo_od_mudrlanta.every(g => g.to_id === id(2) && !('admin_id' in g)), 'jen moje dárky, bez správce');
        assert.ok(!JSON.stringify(data).includes(id(1)), 'id správce v exportu není');
    });

    await t.test('limity dárků: 50 denně na správce, 50 nevyzvednutých u příjemce', () => {
        q(`insert into nest_admin_grants (admin_id, to_id, creature_id, kind, payload)
            select '${id(1)}', '${id(7)}', 'mudrlant-x' || n, 'egg', ${lit(vejce)} from generate_series(1, 46) n`);
        assert.match(denied(grant(id(1), id(3), 'egg', vejce)), /50 dárků/);
        q(`update nest_admin_grants set created_at = now() - interval '2 days' where to_id = '${id(7)}'`);
        q(`insert into nest_admin_grants (admin_id, to_id, creature_id, kind, payload) select null, '${id(7)}', 'mudrlant-y' || n, 'egg', ${lit(vejce)} from generate_series(1, 4) n`);
        assert.match(denied(grant(id(1), id(7), 'egg', vejce)), /50 nevyzvednutých/);
        ok(grant(id(1), id(3), 'egg', vejce));
        q(`delete from nest_admin_grants where to_id in ('${id(7)}', '${id(3)}')`);
    });

    await t.test('nabídka Mudrlanta: v seznamu s prodávajícím Mudrlant, koupě bez prodávajícího, hráč ji nestáhne', () => {
        // Pevná cena od Mudrlanta je bez časového omezení (blok 63): platnost se u ní nebere
        const o = json(offer(id(1), 'tvor', fenix, { f: 100 }, 'fixed', 48, 'Na start burzy'));
        assert.deepEqual([o.seller, o.system, o.mine, o.cls, o.kind, o.mode, o.status, o.note, o.payload.c.name, o.payload.c.nameAt, 'key' in o],
            ['Mudrlant', true, false, 'legend', 'tvor', 'fixed', 'open', 'Na start burzy', 'Fénix', 0, false], 'jméno od správce zůstane (blok 68)');
        assert.equal(o.ends_at, null, 'pevná cena bez časového omezení');
        // Blok 68: rodné jméno (rn) od správce zůstane, rozpracované přejmenování (nz) ne; bez jména = prázdné jméno
        const rn = json(offer(id(1), 'tvor', { v: 1, c: { ...fenix.c, rn: 'Ohníček', nz: { n: 'Nový', d: '2026-12-07' } } }, { f: 100 }));
        assert.deepEqual([rn.payload.c.name, rn.payload.c.rn, 'nz' in rn.payload.c], ['Fénix', 'Ohníček', false]);
        assert.equal(json(as(id(1), `select dev_market_system_cancel('${rn.id}')`)).status, 'cancelled');
        const bare = json(offer(id(1), 'tvor', { v: 1, c: { ...fenix.c, name: '' } }, { f: 100 }));
        assert.deepEqual([bare.payload.c.name, bare.payload.c.nameAt, 'rn' in bare.payload.c], ['', 0, false]);
        assert.equal(json(as(id(1), `select dev_market_system_cancel('${bare.id}')`)).status, 'cancelled');
        // Do denních limitů a historie dalších kroků se tyhle dvě nepočítají
        q(`delete from nest_market where id in ('${rn.id}', '${bare.id}')`);
        const adminMine = mine(id(1));
        assert.deepEqual([adminMine.mine, adminMine.today, adminMine.open], [[], 0, 0], 'do limitů správce se nepočítá');
        for (const uid of [id(1), id(3), id(6)]) {
            const rows = list(uid).rows;
            assert.deepEqual(rows.map(r => [r.id, r.seller, r.system]), [[o.id, 'Mudrlant', true]], `seznam hráče ${uid}`);
        }
        assert.deepEqual(list(id(3), 'legend').rows.map(r => r.id), [o.id]);
        assert.deepEqual(list(id(3), 'bezne').rows, []);
        // Hráč (i správce) ji obyčejně stáhnout nemůže
        denied(as(id(6), `select nest_market_cancel('${o.id}')`), /Nabídka neexistuje/);
        denied(as(id(1), `select nest_market_cancel('${o.id}')`), /Nabídka neexistuje/);
        assert.equal(q(`select status from nest_market where id = '${o.id}'`), 'open');
        const bought = json(as(id(3), `select nest_market_buy('${o.id}')`));
        assert.deepEqual([bought.status, bought.seller, bought.system], ['sold', 'Mudrlant', true]);
        assert.equal(wallet(id(3)).f, 4900, 'kupující zaplatil');
        for (const uid of [id(1), id(2), id(3), id(4), id(5), id(6)]) assert.ok(!mine(uid).mine.some(r => r.id === o.id), 'peníze nikdo nedostane');
        const got = mine(id(3)).bought;
        assert.deepEqual(got.map(r => [r.id, r.seller]), [[o.id, 'Mudrlant']]);
        const r = Nest.marketBuy(Nest.emptyState(), got[0], today);
        assert.ok(r.ok, r.reason);
        assert.deepEqual([r.state.c[r.id].w, r.state.c[r.id].od, r.state.c[r.id].sp, r.state.bz[o.id].f], ['forest', 'Mudrlant', 'fenix', 100]);
        const history = json(as(id(3), 'select nest_market_history(0)'));
        assert.deepEqual(history.rows.map(h => [h.role, h.who]), [['bought', 'Mudrlant']]);
        assert.deepEqual(json(as(id(1), 'select nest_market_history(0)')).rows, [], 'správce v historii nic neprodal');
        const data = json(as(id(3), 'select export_my_data()'));
        assert.deepEqual(data.hnizdo_burza.map(k => [k.id, k.system, k.seller_id]), [[o.id, true, null]]);
        assert.ok(!JSON.stringify(data.hnizdo_burza).includes(id(1)), 'správce v exportu kupujícího není');
    });

    await t.test('karta a mladý tvor od Mudrlanta; pevná cena nepropadne, starší s platností ano', () => {
        const card = json(offer(id(1), 'karta', karta, { f: 50 }));
        assert.deepEqual([card.cls, card.creature, 'card' in card], ['karta', '', false]);
        const young = json(offer(id(1), 'mlady', mlady, { f: 20 }, 'fixed', 1));
        assert.equal(young.cls, 'bezne');
        assert.deepEqual(json(as(id(3), `select nest_market_buy('${card.id}')`)).payload, { v: 1, k: { sp: 'kalous', s: 'zlato', c: 'mesicni', o: { e: 'm' } } });
        const bought = mine(id(3)).bought.find(r => r.id === card.id);
        const r = Nest.marketBuy(Nest.emptyState(), bought, today);
        assert.deepEqual(r.state.sb[`burza|${card.id}`], { sp: 'kalous', s: 'zlato', c: 'mesicni', o: { e: 'm' }, d: today });
        assert.equal(young.ends_at, null);
        // Ani po měsíci nepropadne (pevná cena hráče by po 14 dnech propadla)
        q(`update nest_market set created_at = now() - interval '30 days' where id = '${young.id}'`);
        assert.ok(list(id(3)).rows.some(x => x.id === young.id), 'po měsíci pořád v seznamu');
        assert.equal(json(as(id(1), 'select dev_nest_mudrlant()')).offers.find(x => x.id === young.id).status, 'open');
        // Nabídka ze starší verze (před blokem 63) s platností propadne v ends_at
        q(`update nest_market set ends_at = now() - interval '1 minute' where id = '${young.id}'`);
        assert.ok(!list(id(3)).rows.some(x => x.id === young.id), 'propadlá není v seznamu');
        denied(as(id(3), `select nest_market_buy('${young.id}')`), /už neplatí/);
        const view = json(as(id(1), 'select dev_nest_mudrlant()'));
        assert.equal(view.offers.find(x => x.id === young.id).status, 'expired');
        assert.equal(view.offers.find(x => x.id === card.id).buyer, 'Hráč 3');
    });

    await t.test('dražba Mudrlanta: příhozy, vyhodnocení, stažení správcem i s příhozem', () => {
        const a = json(offer(id(1), 'egg', vejce, { f: 10 }, 'auction', 24));
        assert.deepEqual([a.mode, a.cls], ['auction', 'vzacne']);
        assert.ok(Math.abs(Date.parse(a.ends_at) - Date.now() - 24 * 3600e3) < 60e3);
        ok(as(id(4), `select nest_market_bid('${a.id}', 10)`));
        ok(as(id(5), `select nest_market_bid('${a.id}', 20)`));
        assert.equal(wallet(id(4)).f, 3000, 'přehozený má peříčka zpátky');
        assert.equal(wallet(id(5)).f, 2980, 'vedoucí má peříčka blokovaná');
        q(`update nest_market set ends_at = now() - interval '1 minute' where id = '${a.id}'`);
        const won = mine(id(5)).bought.find(r => r.id === a.id);
        assert.deepEqual([won.status, won.seller, won.price], ['sold', 'Mudrlant', { f: 20 }]);
        assert.deepEqual(json(as(id(5), 'select nest_market_history(0)')).rows.map(h => [h.role, h.who]), [['won', 'Mudrlant']]);
        assert.deepEqual(json(as(id(4), 'select nest_market_history(0)')).rows.map(h => [h.role, h.my_bid]), [['lost', 10]]);
        assert.equal(json(as(id(1), `select dev_market_system_cancel('${a.id}')`)).status, 'sold', 'prodanou stáhnout nejde');
        const b = json(offer(id(1), 'tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'kalous' } }, { f: 10 }, 'auction'));
        assert.ok(Math.abs(Date.parse(b.ends_at) - Date.now() - 72 * 3600e3) < 60e3, 'dražba bez platnosti 72 hodin');
        ok(as(id(4), `select nest_market_bid('${b.id}', 100)`));
        assert.equal(wallet(id(4)).f, 2900);
        denied(as(id(4), `select nest_market_cancel('${b.id}')`), /Nabídka neexistuje/);
        assert.equal(json(as(id(1), `select dev_market_system_cancel('${b.id}')`)).status, 'cancelled');
        assert.equal(json(as(id(1), `select dev_market_system_cancel('${b.id}')`)).status, 'cancelled');
        assert.equal(wallet(id(4)).f, 3000, 'stažená dražba uvolní příhoz');
        assert.deepEqual(mine(id(4)).bids.filter(r => r.id === b.id), []);
        denied(as(id(1), `select dev_market_system_cancel('${id(5)}')`), /Nabídka od Mudrlanta neexistuje/);
        assert.equal(q(`select cancelled_by from nest_market_mudrlant where market_id = '${b.id}'`), id(1));
    });

    await t.test('limity nabídek: 50 denně na správce, 200 živých nabídek Mudrlanta', () => {
        q(`insert into nest_market (seller_id, system, offer_key, creature_id, kind, cls, payload, price, price_f, status, mode, ends_at)
            select null, true, 'mudrlant-z' || n, 'mudrlant-z' || n, 'egg', 'bezne', ${lit(vejce)}, '{"f": 1}', 1, 'cancelled', 'fixed', now() + interval '1 day'
            from generate_series(1, 200) n`);
        q(`insert into nest_market_mudrlant (market_id, admin_id) select id, '${id(1)}' from nest_market where offer_key like 'mudrlant-z%' limit 45`);
        assert.equal(json(as(id(1), 'select dev_nest_mudrlant()')).today_offers, 50);
        denied(offer(id(1), 'egg', vejce, { f: 10 }), /50 nabídek/);
        q(`delete from nest_market_mudrlant where market_id in (select id from nest_market where offer_key like 'mudrlant-z%')`);
        q(`update nest_market set status = 'open' where offer_key like 'mudrlant-z%'`);
        denied(offer(id(1), 'egg', vejce, { f: 10 }), /200 nabídek/);
        q(`update nest_market set ends_at = now() - interval '1 minute' where offer_key like 'mudrlant-z%'`);
        ok(offer(id(1), 'egg', vejce, { f: 10 }));
        q(`delete from nest_market where offer_key like 'mudrlant-z%'`);
    });

    await t.test('balíček od Mudrlanta (blok 64): katalog předmětů jako nest.js, kontrola obsahu, přijetí do zásoby Hnízda', () => {
        const need = /const REQUIRED_SCHEMA = (\d+);/.exec(require('node:fs').readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'))[1];
        assert.ok(Number(need) >= 64, 'balíček je od schématu 64');
        assert.equal(q('select schema_version()'), need);
        assert.deepEqual(JSON.parse(q(`select to_jsonb(nest_admin_item_ids())`)).sort(), [...Nest.ITEM_IDS].sort(), 'stejné předměty jako ITEMS v nest.js');
        denied(as(id(2), `select nest_admin_item_ids()`), /permission denied/);
        denied(as(id(2), `select nest_admin_box('{}')`), /permission denied/);
        // Cena nabídky od Mudrlanta z jakýchkoli předmětů Hnízda (nest_market_price podle stejného katalogu), nejvýš 6 druhů
        const anyPrice = { f: 20, i: { sala: 1, hvezdicky: 1, brouci: 30, 'caj-s-medem': 2, mech: 15, 'teply-kamen': 1 } };
        denied(offer(id(1), 'egg', vejce, { i: { ...anyPrice.i, vlna: 1 } }), /Neplatná cena/);
        const anyOffer = json(offer(id(1), 'egg', vejce, anyPrice));
        assert.deepEqual(anyOffer.price, anyPrice);
        ok(as(id(1), `select dev_market_system_cancel('${anyOffer.id}')`));
        const box = (payload) => JSON.parse(q(`select nest_admin_box(${lit(payload)})`));
        // Obsah z okna Od Mudrlanta (boxBuild, Překvapení) server přijme beze změny
        for (const raw of [{ f: 25, i: { vitaminy: 2, brouci: 5 } }, { i: { lekarnicka: 1 } }, { f: 10000 }]) {
            const built = Nest.boxBuild(raw);
            assert.deepEqual(box(built.payload), { kind: 'balicek', payload: built.payload });
        }
        for (let n = 0; n < 20; n++) { const built = Nest.boxBuild(Nest.boxSurprise()); assert.deepEqual(box(built.payload).payload, built.payload); }
        assert.deepEqual(box({ v: 1, b: { f: 0, i: { mak: 3 } } }).payload, { v: 1, b: { i: { mak: 3 } } }, 'nulová peříčka pryč');
        const bad = [
            [{ v: 5, b: { f: 1 } }, /tvar/], [{ v: 1, b: { f: 1 }, x: 1 }, /tvar/], [{ v: 1, b: [] }, /tvar/], [{ v: 1, b: { f: 1, c: {} } }, /jen peříčka/],
            [{ v: 1, b: { f: 10001 } }, /0 až 10000/], [{ v: 1, b: { f: -1 } }, /0 až 10000/], [{ v: 1, b: { f: 1.5 } }, /0 až 10000/], [{ v: 1, b: { f: '5' } }, /0 až 10000/],
            [{ v: 1, b: { i: { drak: 1 } } }, /drak v Hnízdě není/], [{ v: 1, b: { i: { mak: 0 } } }, /1 až 99/], [{ v: 1, b: { i: { mak: 100 } } }, /1 až 99/],
            [{ v: 1, b: { i: { mak: 2.5 } } }, /1 až 99/], [{ v: 1, b: { i: [] } }, /objekt/], [{ v: 1, b: {} }, /prázdný/], [{ v: 1, b: { f: 0, i: {} } }, /prázdný/],
            [{ v: 1, b: { i: Object.fromEntries(Nest.ITEM_IDS.slice(0, 13).map(k => [k, 1])) } }, /nejvýš 12/]
        ];
        for (const [payload, re] of bad) assert.match(box(payload).error, re, JSON.stringify(payload));
        denied(grant(id(1), id(2), 'balicek', { v: 1, b: { i: { drak: 1 } } }), /drak v Hnízdě není/);
        denied(grant(id(6), id(2), 'balicek', { v: 1, b: { f: 5 } }), /dev_admins/);
        // Poslání, schránka, přijetí a aplikace: věci do zásoby, druhé přijetí nic nepřidá
        const sent = json(grant(id(1), id(2), 'balicek', { v: 1, b: { f: 40, i: { vitaminy: 3, 'zlaty-pamlsek': 1 } } }, 'Na zimu'));
        assert.deepEqual([sent.kind, sent.system, sent.note, sent.payload], ['balicek', true, 'Na zimu', { v: 1, b: { f: 40, i: { vitaminy: 3, 'zlaty-pamlsek': 1 } } }]);
        const waiting = inbox(id(2)).in.find(g => g.id === sent.id);
        assert.deepEqual([waiting.kind, waiting.from], ['balicek', 'Mudrlant']);
        const view = Nest.giftRowView(waiting);
        assert.deepEqual([view.kind, view.title], ['balicek', 'Balíček od Mudrlanta']);
        const claimed = json(as(id(2), `select nest_gift_claim('${sent.id}')`));
        assert.equal(claimed.status, 'claimed');
        const got = Nest.giftRowIn(Nest.emptyState(), claimed, today);
        assert.ok(got.ok && got.fresh, got.reason);
        const stock = Nest.stockOf(got.state);
        assert.deepEqual([stock.items.vitaminy, stock.items['zlaty-pamlsek'], stock.feathers, got.got.f], [3, 1, 40, 40]);
        assert.equal(Nest.giftRowIn(got.state, claimed, today).fresh, false, 'podruhé nic');
        const synced = Nest.reconcileGifts(Nest.emptyState(), inbox(id(2)), today);
        assert.equal(Nest.stockOf(synced.state).items.vitaminy, 3, 'druhé zařízení si balíček doplní');
        // Stažení nevyzvednutého balíčku
        const other = json(grant(id(1), id(2), 'balicek', { v: 1, b: { f: 5 } }));
        assert.equal(json(as(id(1), `select dev_nest_grant_cancel('${other.id}')`)).status, 'cancelled');
    });

    await t.test('balíček s vejci, kartami a balíčky karet (blok 67): kontrola obsahu, verze 2, přijetí v aplikaci', () => {
        const need = /const REQUIRED_SCHEMA = (\d+);/.exec(require('node:fs').readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'))[1];
        assert.ok(Number(need) >= 67, 'vejce a karty v balíčku jsou od schématu 67');
        assert.equal(q('select schema_version()'), need);
        assert.deepEqual(JSON.parse(q(`select to_jsonb(nest_admin_pack_types())`)), Nest.PACK_TYPES, 'stejné typy jako nest-balicky.js');
        denied(as(id(2), `select nest_admin_pack_types()`), /permission denied/);
        denied(as(id(2), `select nest_admin_pack('{}')`), /permission denied/);
        const box = (payload) => JSON.parse(q(`select nest_admin_box(${lit(payload)})`));
        const egg1 = Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra' }, today).payload.c;
        const egg2 = Nest.mudrlantBuild({ kind: 'egg', s: 'supinate', ec: 'kremova' }, today).payload.c;
        const egg3 = Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-hladke', sp: 'kalous' }, today).payload.c;
        const card1 = Nest.mudrlantBuild({ kind: 'karta', sp: 'kalous', card: 'zlato', col: 'mesicni', pose: { e: 'm' } }, today).payload.k;
        const card2 = Nest.mudrlantBuild({ kind: 'karta', sp: 'sycek', card: Nest.Cards.STYLE_IDS[0] }, today).payload.k;
        // Obsah z okna Od Mudrlanta (boxBuild se záložkami Vejce, Karty, Balíčky) server přijme; vejce doplní jako dárek vejce
        // (nest_admin_item), karty, typy, předměty a peříčka nechá beze změny a aplikace jeho obsah přečte
        for (const raw of [{ f: 50, i: { vitaminy: 2 }, e: [egg1, egg2], k: [card1], p: ['liga'] }, { e: [egg1, egg1, egg2, egg3, egg3] }, { k: [card1, card2, card1, card2, card1] },
            { p: ['serie', 'zlata', 'dnes-serie'] }, { p: ['cistyk', 'cisty360', 'platina'] }, { ...Nest.boxSurprise(), e: [egg3], k: [card2], p: ['mistr'] }]) {
            const built = Nest.boxBuild(raw);
            assert.equal(built.payload.v, 2);
            const res = box(built.payload);
            assert.equal(res.kind, 'balicek');
            const { e: eggs = [], ...rest } = res.payload.b;
            const { e: sentEggs = [], ...sentRest } = built.payload.b;
            assert.deepEqual([res.payload.v, rest], [2, sentRest], JSON.stringify(raw));
            assert.deepEqual(eggs, sentEggs.map(c => item('egg', { v: 1, c }).payload.c), 'vejce jako dárek vejce');
            const seen = Nest.boxOf(res.payload);
            assert.ok(seen, 'aplikace obsah ze serveru přečte');
            assert.deepEqual([seen.e.length, seen.k, seen.p], [sentEggs.length, rest.k || [], rest.p || []]);
            assert.deepEqual(box(res.payload), res, 'podruhé beze změny');
        }
        // Verze 2 bez vajec a karet server vrátí jako verzi 1 (starší aplikace ji přečte)
        assert.deepEqual(box({ v: 2, b: { f: 5 } }).payload, { v: 1, b: { f: 5 } });
        const bad = [
            [{ v: 1, b: { f: 1, e: [egg1] } }, /verze 2/], [{ v: 2, b: { e: egg1 } }, /pole, nejvýš 5/], [{ v: 2, b: { e: [egg1, egg1, egg1, egg1, egg1, egg1] } }, /nejvýš 5/],
            [{ v: 2, b: { e: [{ ...egg1, hatched: today }] } }, /Vejce v balíčku:/], [{ v: 2, b: { e: [{ eg: { s: 'drak', c: 'modra' } }] } }, /Vejce v balíčku:/],
            [{ v: 2, b: { k: [card1, card1, card1, card1, card1, card1] } }, /Karty v balíčku jsou pole, nejvýš 5/], [{ v: 2, b: { k: [{ sp: 'kalous', s: 'drak' }] } }, /Karta v balíčku:/],
            [{ v: 2, b: { k: [{ ...card1, x: 1 }] } }, /Karta v balíčku:/], [{ v: 2, b: { p: ['drak'] } }, /Typ balíčku karet/], [{ v: 2, b: { p: [1] } }, /Typ balíčku karet/],
            [{ v: 2, b: { p: ['liga', 'liga', 'liga', 'liga'] } }, /nejvýš 3/], [{ v: 2, b: { e: [], k: [], p: [] } }, /prázdný/], [{ v: 2, b: { f: 1, x: [] } }, /jen peříčka/],
            [{ v: 2, b: { f: 1, k: [{ ...card1, pad: 'x'.repeat(9000) }] } }, /tvar/]
        ];
        for (const [payload, re] of bad) assert.match(box(payload).error, re, JSON.stringify(payload).slice(0, 120));
        // Neplatná vejce, karty a typy (i prázdný balíček) odmítne i aplikace: takový balíček nepřečte vůbec, nic se nepřijme napůl
        for (const [payload] of bad.filter(([pl]) => pl.v === 2 && (pl.b.e || pl.b.k || pl.b.p) && !(pl.b.k && pl.b.k.some(k => k.x || k.pad)))) {
            assert.equal(Nest.boxOf(payload), null, JSON.stringify(payload).slice(0, 120));
        }
        denied(grant(id(1), id(2), 'balicek', { v: 2, b: { p: ['drak'] } }), /Typ balíčku karet/);
        denied(grant(id(6), id(2), 'balicek', Nest.boxBuild({ e: [egg1] }).payload), /dev_admins/);
        // Poslání, schránka, přijetí: vejce do skladu, karty do Sbírky karet, balíček karet do Hnízda; podruhé nic
        const payload = Nest.boxBuild({ f: 20, i: { vitaminy: 1 }, e: [egg1, egg3], k: [card1], p: ['zlata'] }).payload;
        const sent = json(grant(id(1), id(2), 'balicek', payload, 'Vejce a karty'));
        assert.deepEqual([sent.kind, sent.payload], ['balicek', box(payload).payload], 'uložený obsah jako po kontrole');
        const waiting = inbox(id(2)).in.find(g => g.id === sent.id);
        assert.equal(Nest.giftRowView(waiting).text, '1 věc, 2 vejce, 1 karta, 1 balíček karet a 20 peříček');
        const claimed = json(as(id(2), `select nest_gift_claim('${sent.id}')`));
        const got = Nest.giftRowIn(Nest.emptyState(), claimed, today);
        assert.ok(got.ok && got.fresh, got.reason);
        assert.deepEqual(got.got.e.map(e => [got.state.c[e.id].w, got.state.c[e.id].sp || '']), [['sklad', ''], ['sklad', 'kalous']]);
        assert.deepEqual(got.state.sb[Nest.boxCardKey(sent.id, 0)], { ...card1, d: today });
        assert.deepEqual(Nest.pendingPacks(got.state), [Nest.packGiftKey('zlata', sent.id, 0)]);
        assert.equal(Nest.giftRowIn(got.state, claimed, today).fresh, false, 'podruhé nic');
        const synced = Nest.reconcileGifts(Nest.emptyState(), inbox(id(2)), today);
        assert.deepEqual(Nest.pendingPacks(synced.state), [Nest.packGiftKey('zlata', sent.id, 0)], 'druhé zařízení si balíček doplní');
    });

    await t.test('balíček karet od Mudrlanta na Burze (blok 67): jen správce, koupě, dražba, hráč ho nevystaví', () => {
        const pack = (payload) => JSON.parse(q(`select nest_admin_pack(${lit(payload)})`));
        for (const t of Nest.PACK_TYPES) assert.deepEqual(pack(Nest.packBuild(t).payload), { kind: 'pack', cls: 'karta', payload: { v: 1, p: { t } } });
        for (const [payload, re] of [[{ v: 1, p: { t: 'drak' } }, /Typ balíčku karet/], [{ v: 2, p: { t: 'liga' } }, /tvar/], [{ v: 1, p: { t: 'liga', x: 1 } }, /tvar/],
            [{ v: 1, p: 'liga' }, /tvar/], [{ v: 1, p: { t: 1 } }, /Typ balíčku karet/], [{ v: 1, c: {}, p: { t: 'liga' } }, /tvar/]]) assert.match(pack(payload).error, re, JSON.stringify(payload));
        denied(offer(id(6), 'pack', Nest.packBuild('liga').payload, { f: 40 }), /dev_admins/);
        denied(offer(id(1), 'pack', { v: 1, p: { t: 'drak' } }, { f: 40 }), /Typ balíčku karet/);
        // Pevná cena: v seznamu (i ve filtru Karty), koupě odečte cenu, aplikace z ní udělá balíček karet v Hnízdě
        const o = json(offer(id(1), 'pack', Nest.packBuild('serie').payload, { f: 40, i: { mech: 2 } }, 'fixed', null, 'Balíček na zkoušku'));
        assert.deepEqual([o.kind, o.cls, o.seller, o.system, o.payload, o.ends_at, 'card' in o], ['pack', 'karta', 'Mudrlant', true, { v: 1, p: { t: 'serie' } }, null, false]);
        assert.equal(q(`select card is null from nest_market where id = '${o.id}'`), 't');
        assert.deepEqual(Nest.marketView(o.payload, o.kind), { kind: 'pack', cls: 'karta', pack: 'serie', title: 'Červený balíček', special: '' });
        assert.ok(list(id(4), 'karta').rows.some(r => r.id === o.id), 've filtru Karty');
        assert.ok(!list(id(4), 'super').rows.some(r => r.id === o.id));
        nest(id(4), { base: { f: 3000, i: { mech: 5 } }, c: {} });
        const before = wallet(id(4));
        const bought = json(as(id(4), `select nest_market_buy('${o.id}')`));
        assert.deepEqual([bought.status, bought.kind], ['sold', 'pack']);
        const after = wallet(id(4));
        assert.equal(before.f - after.f, 40, 'kupující zaplatil peříčka');
        denied(as(id(5), `select nest_market_buy('${o.id}')`), /koupil někdo jiný/);
        const row = mine(id(4)).bought.find(r => r.id === o.id);
        assert.deepEqual([row.kind, row.payload], ['pack', { v: 1, p: { t: 'serie' } }]);
        const r = Nest.reconcileMarket(Nest.emptyState(), mine(id(4)), today);
        const key = `serie|burza-${o.id.replace(/-/g, '')}`;
        assert.ok(Nest.pendingPacks(r.state).includes(key), 'balíček karet čeká v Hnízdě');
        assert.equal(Nest.packView(r.state, key).from, 'Z Burzy');
        assert.equal(Nest.reconcileMarket(r.state, mine(id(4)), today).changed, false, 'podruhé nic');
        assert.deepEqual(json(as(id(4), 'select nest_market_history(0)')).rows.filter(h => h.id === o.id).map(h => [h.role, h.who, h.kind]), [['bought', 'Mudrlant', 'pack']]);
        // Dražba: příhoz, vyhodnocení, vítěz dostane balíček
        const a = json(offer(id(1), 'pack', Nest.packBuild('zlata').payload, { f: 10 }, 'auction', 24));
        assert.deepEqual([a.kind, a.mode], ['pack', 'auction']);
        ok(as(id(5), `select nest_market_bid('${a.id}', 15)`));
        q(`update nest_market set ends_at = now() - interval '1 minute' where id = '${a.id}'`);
        const won = mine(id(5)).bought.find(x => x.id === a.id);
        assert.deepEqual([won.status, won.kind, won.price], ['sold', 'pack', { f: 15 }]);
        const w = Nest.reconcileMarket(Nest.emptyState(), mine(id(5)), today);
        assert.ok(Nest.pendingPacks(w.state).includes(`zlata|burza-${a.id.replace(/-/g, '')}`));
        // Hráč balíček karet nevystaví; tabulka ho bez Mudrlanta a s neznámým typem nepřijme
        denied(as(id(2), `select nest_market_offer('hrac-pack', 'pack', 'mudrlant-x', null, '{"f": 30}', 'karta', 'fixed', null)`));
        denied(psql(dbName, `insert into nest_market (seller_id, system, offer_key, creature_id, kind, cls, payload, price) values (null, true, 'x', 'x', 'pack', 'karta', '{"v":1,"p":{"t":"drak"}}', '{"f":1}')`), /nest_market_pack/);
        denied(psql(dbName, `insert into nest_market (seller_id, system, offer_key, creature_id, kind, cls, payload, price) values ('${id(2)}', false, 'x', 'x', 'pack', 'karta', '{"v":1,"p":{"t":"liga"}}', '{"f":1}')`), /nest_market_pack/);
        denied(psql(dbName, `insert into nest_market (seller_id, system, offer_key, creature_id, kind, cls, payload, price) values (null, true, 'x', 'x', 'pack', 'super', '{"v":1,"p":{"t":"liga"}}', '{"f":1}')`), /nest_market_shape/);
        // Otevřená nabídka balíčku zůstane pro opakované spuštění schématu (blok 58 musí 'pack' pustit)
        json(offer(id(1), 'pack', Nest.packBuild('mistr').payload, { f: 25 }));
    });

    // Blok 68: balíček věcí od Mudrlanta na Burze (i překvapení) a úprava vystavených nabídek
    const Filtr = require('../nest-burza-filtr-ui.js');
    const find = (uid, text, cls = null) => json(as(uid, `select nest_market_find(${str(cls)}, 0, ${lit({ q: true, ...Filtr.findOf(Nest, text) })})`));
    const edit = (uid, o) => as(uid, `select dev_market_system_edit(${str(o.id)}::uuid, ${o.rev === undefined ? 'null' : o.rev}, ${str(o.kind)}, ${o.payload ? lit(o.payload) : 'null'},
        ${o.price ? lit(o.price) : 'null'}, ${str(o.mode)}, ${o.hours === undefined ? 'null' : o.hours}, ${o.note === undefined ? 'null' : str(o.note)})`);
    const later = (uid, sql) => new Promise((resolve) => {
        const p = require('node:child_process').spawn('psql', args(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false); ${sql}`));
        let stdout = ''; let stderr = '';
        p.stdout.on('data', d => { stdout += d; }); p.stderr.on('data', d => { stderr += d; });
        p.on('close', status => resolve({ status, stdout, stderr }));
    });
    // Počká, až souběžné spojení drží zámek a spí (pg_sleep v téže transakci)
    const sleeping = async () => {
        for (let n = 0; n < 100; n++) {
            if (q(`select count(*) from pg_stat_activity where datname = current_database() and wait_event = 'PgSleep'`) === '1') return;
            await new Promise(r => setTimeout(r, 50));
        }
        assert.fail('souběžné spojení nezačalo');
    };
    const MASK = { v: 1, s: 1 };
    const fenixEgg = Nest.mudrlantBuild({ kind: 'egg', s: 'ohnive', ec: 'kremova' }, today).payload.c;
    const fenixCard = Nest.mudrlantBuild({ kind: 'karta', sp: 'fenix', card: 'zlato' }, today).payload.k;

    await t.test('balíček věcí od Mudrlanta na Burze (blok 68): překvapení skryté v seznamu, hledání, příhozech i historii; koupě a rozbalení', () => {
        q(`update nest_market_mudrlant set created_at = created_at - interval '2 days'`); // denní limit správce (50) pro další testy
        const surprise = Nest.boxBuild({ f: 30, i: { vitaminy: 1 }, e: [fenixEgg], k: [fenixCard], p: ['liga'] }, true).payload;
        const plain = Nest.boxBuild({ i: { 'zlaty-pamlsek': 2 }, e: [fenixEgg], k: [fenixCard], p: ['mistr'] }).payload;
        assert.equal(surprise.s, 1);
        denied(offer(id(6), 'balicek', surprise, { f: 50 }), /dev_admins/);
        denied(offer(id(1), 'balicek', { ...surprise, s: 2 }, { f: 50 }), /Balíček překvapení/);
        denied(offer(id(1), 'balicek', { v: 2, b: { p: ['drak'] }, s: 1 }, { f: 50 }), /Typ balíčku karet/);
        denied(offer(id(1), 'balicek', { v: 2, b: {} }, { f: 50 }), /prázdný/);
        // Správce dostane celý obsah (vystavení i přehled), vejce upravené jako dárek vejce (nest_admin_box)
        const s = json(offer(id(1), 'balicek', surprise, { f: 50 }, 'fixed', null, 'Překvapení'));
        const full = { ...JSON.parse(q(`select nest_admin_box(${lit({ v: 2, b: surprise.b })})`)).payload, s: 1 };
        assert.deepEqual([s.kind, s.cls, s.seller, s.system, s.rev, s.note, s.payload], ['balicek', 'balicek', 'Mudrlant', true, 0, 'Překvapení', full]);
        assert.equal(q(`select card is null from nest_market where id = '${s.id}'`), 't');
        assert.deepEqual(json(as(id(1), 'select dev_nest_mudrlant()')).offers.find(r => r.id === s.id).payload, full, 'přehled správce má celý obsah');
        const p = json(offer(id(1), 'balicek', plain, { f: 40, i: { vitaminy: 1 } }));
        assert.equal(p.payload.s, undefined, 'bez překvapení bez s');
        // Hráč: překvapení jen jako { v: 1, s: 1 }, balíček bez překvapení celý (i správce, když prochází Burzu jako hráč)
        for (const uid of [id(6), id(1)]) {
            const rows = list(uid).rows;
            assert.deepEqual(rows.find(r => r.id === s.id).payload, MASK);
            assert.deepEqual(rows.find(r => r.id === p.id).payload, p.payload);
        }
        const view = Nest.marketView(MASK, 'balicek');
        assert.deepEqual([view.kind, view.surprise, view.box, view.title], ['balicek', true, null, 'Balíček překvapení']);
        assert.equal(Nest.marketView(p.payload, 'balicek').box.e.length, 1, 'obsah balíčku bez překvapení je vidět');
        // Filtr vzácnosti balíček nehledá (je jen ve Vše), vzácnost 'balicek' server nebere
        for (const cls of ['bezne', 'vzacne', 'super', 'season', 'legend', 'karta']) assert.ok(!list(id(6), cls).rows.some(r => [s.id, p.id].includes(r.id)), cls);
        denied(as(id(6), `select nest_market_list('balicek', 0)`), /Neplatná vzácnost/);
        denied(as(id(6), `select nest_market_find('balicek', 0, '{}')`), /Neplatná vzácnost/);
        // Hledání: fénix ani ohnivé vejce, vitamíny, typ balíčku karet překvapení nenajde, balíček bez překvapení podle obsahu ano
        const ids = (text) => find(id(6), text).rows.map(r => r.id);
        for (const text of ['fénix', 'ohnivé', 'vínový', 'zlatý pamlsek']) {
            assert.ok(!ids(text).includes(s.id), `${text}: překvapení podle obsahu ne`);
        }
        for (const text of ['fénix', 'ohnivé', 'zelený', 'zlatý pamlsek']) assert.ok(ids(text).includes(p.id), `${text}: balíček bez překvapení podle obsahu`);
        assert.ok(ids('vitamíny').includes(p.id), 'předmět v ceně');
        assert.ok(!ids('vitamíny').includes(s.id), 'předmět v překvapení ne');
        assert.deepEqual([ids('překvapení').includes(s.id), ids('překvapení').includes(p.id)], [true, false]);
        assert.deepEqual([ids('balíček').includes(s.id), ids('balíček').includes(p.id), ids('věcí').includes(s.id)], [true, true, true]);
        for (const r of find(id(6), 'balíček').rows.filter(r => r.id === s.id)) assert.deepEqual(r.payload, MASK, 'hledání obsah neukáže');
        // Přímo z tabulky hráč nabídku nepřečte (RLS: jen prodávající a kupující), přehled správce nedostane
        assert.equal(ok(as(id(6), `select count(*) from nest_market where id = '${s.id}'`)).stdout.trim().split('\n').pop(), '0');
        denied(as(id(6), 'select dev_nest_mudrlant()'), /dev_admins/);
        denied(as(id(6), `select nest_market_shown(m, '${id(6)}') from nest_market m limit 1`), /permission denied/);
        // Koupě: atomicky odečte cenu, kupující dostane celý obsah, peníze nikdo nedostane
        nest(id(3), { base: { f: 5000 }, c: {} });
        const before = wallet(id(3));
        const bought = json(as(id(3), `select nest_market_buy('${s.id}', 0)`));
        assert.deepEqual([bought.status, bought.kind, bought.payload], ['sold', 'balicek', full]);
        assert.equal(before.f - wallet(id(3)).f, 50);
        denied(as(id(5), `select nest_market_buy('${s.id}', 0)`), /koupil někdo jiný/);
        assert.deepEqual(json(as(id(3), `select nest_market_buy('${s.id}', 0)`)).payload, full, 'podruhé stejná odpověď');
        assert.deepEqual(mine(id(3)).bought.find(r => r.id === s.id).payload, full);
        assert.deepEqual(json(as(id(3), 'select nest_market_history(0)')).rows.find(h => h.id === s.id).payload, full);
        assert.ok(!list(id(6)).rows.some(r => r.id === s.id), 'prodaná nabídka zmizí');
        // Aplikace: obsah do Hnízda pod klíčem burzak|<id> (vejce, karta, balíček karet, věci, peříčka), podruhé nic, druhé zařízení doplní
        const got = Nest.marketBuy(Nest.emptyState(), bought, today);
        assert.ok(got.ok && got.fresh, got.reason);
        assert.ok(got.state.g[`burzak|${s.id}`], 'klíč odměny');
        assert.deepEqual(got.state.bz[s.id], { d: today, f: 50 });
        assert.deepEqual([got.got.e.length, got.got.k.length, got.got.p.length, got.got.f, got.got.i], [1, 1, 1, 30, { vitaminy: 1 }]);
        assert.deepEqual(Object.values(got.state.c).map(c => [c.w, c.eg.s]), [['sklad', 'ohnive']]);
        assert.deepEqual(got.state.sb[Nest.boxCardKey(s.id, 0)], { ...fenixCard, d: today });
        assert.deepEqual(Nest.pendingPacks(got.state), [Nest.packGiftKey('liga', s.id, 0, 'burza')]);
        assert.equal(Nest.packView(got.state, Nest.packGiftKey('liga', s.id, 0, 'burza')).from, 'Z Burzy');
        assert.equal(Nest.marketBuy(got.state, bought, today).fresh, false, 'podruhé nic');
        const synced = Nest.reconcileMarket(Nest.emptyState(), mine(id(3)), today);
        assert.ok(synced.changed);
        assert.deepEqual(synced.boxes.filter(b => b.id === s.id).map(b => [b.mode, b.surprise, b.got.e.length]), [['fixed', true, 1]]);
        assert.equal(Nest.reconcileMarket(synced.state, mine(id(3)), today).changed, false);
        // Hráč balíček dál neprodá, tabulka ho bez Mudrlanta, s card či s neplatným příznakem nepřijme
        denied(as(id(3), `select nest_market_offer('hrac-box', 'balicek', 'mudrlant-x', null, '{"f": 30}', 'balicek', 'fixed', null)`));
        const ins = (seller, system, payload, cls = 'balicek', card = null) => psql(dbName, `insert into nest_market (seller_id, system, offer_key, creature_id, kind, cls, payload, price, card)
            values (${str(seller)}, ${system}, 'x', 'x', 'balicek', '${cls}', ${lit(payload)}, '{"f":1}', ${card ? lit(card) : 'null'})`);
        denied(ins(id(2), false, plain), /nest_market_box/);
        denied(ins(null, true, { ...plain, s: 2 }), /nest_market_box/);
        denied(ins(null, true, { v: 4, b: {} }), /nest_market_box/);
        denied(ins(null, true, plain, 'balicek', { m: 1 }), /nest_market_box/);
        denied(ins(null, true, plain, 'super'), /nest_market_shape/);
    });

    await t.test('dražba balíčku překvapení (blok 68): příhozy a prohraná dražba obsah neukážou, vítěz ho dostane celý', () => {
        const surprise = Nest.boxBuild({ f: 15, e: [fenixEgg], k: [fenixCard] }, true).payload;
        const a = json(offer(id(1), 'balicek', surprise, { f: 20 }, 'auction', 24));
        nest(id(4), { base: { f: 3000 }, c: {} });
        nest(id(5), { base: { f: 3000 }, c: {} });
        assert.deepEqual(json(as(id(4), `select nest_market_bid('${a.id}', 20, 0)`)).payload, MASK);
        assert.deepEqual(mine(id(4)).bids.find(r => r.id === a.id).payload, MASK, 'moje příhozy');
        assert.deepEqual(json(as(id(5), `select nest_market_bid('${a.id}', 30)`)).payload, MASK, 'starší aplikace přihodí do neupravené dražby');
        q(`update nest_market set ends_at = now() - interval '1 minute' where id = '${a.id}'`);
        const won = mine(id(5)).bought.find(r => r.id === a.id);
        assert.deepEqual([won.status, won.mode, won.price, won.payload.s, won.payload.b.e.length], ['sold', 'auction', { f: 30 }, 1, 1]);
        assert.deepEqual(json(as(id(5), 'select nest_market_history(0)')).rows.find(h => h.id === a.id).role, 'won');
        const lost = json(as(id(4), 'select nest_market_history(0)')).rows.find(h => h.id === a.id);
        assert.deepEqual([lost.role, lost.payload], ['lost', MASK], 'prohraná dražba obsah neukáže');
        assert.ok(!mine(id(4)).bought.some(r => r.id === a.id));
        // Vyhraná dražba: aplikace obsah připíše hned při srovnání (reconcileMarket) a vrátí ho pro okno rozbalení, podruhé nic
        const r = Nest.reconcileMarket(Nest.emptyState(), mine(id(5)), today);
        const box = r.boxes.find(b => b.id === a.id);
        assert.deepEqual([box.mode, box.surprise, box.got.e.length, box.got.k.length, box.got.f], ['auction', true, 1, 1, 15]);
        assert.ok(r.state.g[`burzak|${a.id}`]);
        const again = Nest.reconcileMarket(r.state, mine(id(5)), today);
        assert.deepEqual([again.changed, again.boxes.length], [false, 0]);
    });

    await t.test('úprava nabídky Mudrlanta (blok 68): na místě, jen správce, verze, dražba s příhozem jen poznámka', () => {
        denied(edit(id(1), { id: id(99), rev: 0, note: 'x' }), /neexistuje/);
        const e = json(offer(id(1), 'egg', vejce, { f: 30 }, 'fixed', null, 'Vejce'));
        denied(edit(id(6), { id: e.id, rev: 0, note: 'x' }), /dev_admins/);
        denied(edit(id(1), { id: e.id, rev: 0 }), /Není co změnit/);
        // Jen poznámka: verze zůstane, přehled ví, kdo a kdy upravil
        const n1 = json(edit(id(1), { id: e.id, rev: 0, note: '  Nová poznámka ' }));
        assert.deepEqual([n1.id, n1.rev, n1.note, n1.kind, n1.price], [e.id, 0, 'Nová poznámka', 'egg', { f: 30 }]);
        const row = () => json(as(id(1), 'select dev_nest_mudrlant()')).offers.find(r => r.id === e.id);
        assert.deepEqual([row().editor, row().edits, row().note, typeof row().edited_at], ['Hráč 1', 1, 'Nová poznámka', 'string']);
        // Obsah a cena: stejné id, nový druh i vzácnost, verze + 1, jméno tvora se nepřenáší, poznámka zůstane
        const n2 = json(edit(id(1), { id: e.id, rev: 0, kind: 'tvor', payload: fenix, price: { f: 60 } }));
        assert.deepEqual([n2.id, n2.kind, n2.cls, n2.rev, n2.price, n2.payload.c.name, n2.note, n2.mode, n2.ends_at], [e.id, 'tvor', 'legend', 1, { f: 60 }, 'Fénix', 'Nová poznámka', 'fixed', null], 'jméno od správce zůstane i po úpravě (blok 68)');
        assert.equal(row().edits, 2);
        assert.equal(q(`select count(*) from nest_market where id = '${e.id}'`), '1');
        denied(edit(id(1), { id: e.id, rev: 0, note: 'x' }), /mezitím změnila/);
        denied(edit(id(1), { id: e.id, rev: 1, price: { f: 10 } }), /druh, obsah i cenu/);
        denied(edit(id(1), { id: e.id, rev: 1, kind: 'tvor', payload: { v: 1, c: { eg: { s: 'drak' }, sp: 'kalous' } }, price: { f: 10 } }));
        denied(edit(id(1), { id: e.id, rev: 1, kind: 'egg', payload: vejce, price: { f: 0 } }), /Neplatná cena/);
        denied(edit(id(1), { id: e.id, rev: 1, kind: 'egg', payload: vejce, price: { f: 30 }, hours: 24 }), /jen u dražby/);
        denied(edit(id(1), { id: e.id, rev: 1, kind: 'egg', payload: vejce, price: { f: 5 }, mode: 'auction' }), /aspoň na 10/);
        denied(edit(id(1), { id: e.id, rev: 1, kind: 'pack', payload: { v: 1, p: { t: 'drak' } }, price: { f: 30 } }), /Typ balíčku karet/);
        assert.equal(q(`select rev || kind from nest_market where id = '${e.id}'`), '1tvor', 'odmítnutá úprava nic nezmění');
        // Pevná cena → dražba (72 hodin), délka dražby od teď, karta s card, balíček překvapení skrytý hráčům
        const n3 = json(edit(id(1), { id: e.id, rev: 1, kind: 'egg', payload: vejce, price: { f: 20 }, mode: 'auction' }));
        const hours = (row) => (Date.parse(row.ends_at) - Date.now()) / 3600000;
        assert.deepEqual([n3.mode, n3.rev, n3.cls], ['auction', 2, 'vzacne']);
        assert.ok(hours(n3) > 71.9 && hours(n3) <= 72);
        const n4 = json(edit(id(1), { id: e.id, rev: 2, kind: 'egg', payload: vejce, price: { f: 25 }, hours: 5 }));
        assert.ok(hours(n4) > 4.9 && hours(n4) <= 5, 'nová délka');
        const n5 = json(edit(id(1), { id: e.id, rev: 3, kind: 'egg', payload: vejce, price: { f: 25 } }));
        assert.equal(n5.ends_at, n4.ends_at, 'bez délky konec zůstane');
        const n6 = json(edit(id(1), { id: e.id, rev: 4, kind: 'karta', payload: karta, price: { f: 25 } }));
        assert.deepEqual([n6.kind, n6.cls, q(`select card from nest_market where id = '${e.id}'`)], ['karta', 'karta', '{"m": 1}']);
        const box = Nest.boxBuild({ f: 5, e: [fenixEgg] }, true).payload;
        const n7 = json(edit(id(1), { id: e.id, rev: 5, kind: 'balicek', payload: box, price: { f: 25 } }));
        assert.deepEqual([n7.kind, n7.cls, n7.rev, n7.payload.s, q(`select card is null from nest_market where id = '${e.id}'`)], ['balicek', 'balicek', 6, 1, 't']);
        assert.deepEqual(list(id(6)).rows.find(r => r.id === e.id).payload, MASK, 'po úpravě na překvapení hráč obsah nevidí');
        const n8 = json(edit(id(1), { id: e.id, rev: 6, kind: 'balicek', payload: { ...box, s: 0 }, price: { f: 25 } }));
        assert.equal(n8.payload.s, undefined, 'překvapení jde vypnout');
        assert.deepEqual(list(id(6)).rows.find(r => r.id === e.id).payload, n8.payload);
        // Příhoz se starou verzí neprojde, starší aplikace do upravené dražby nepřihodí
        denied(as(id(4), `select nest_market_bid('${e.id}', 25, 6)`), /^ERROR:\s+Nabídka se mezitím změnila\.$/m);
        denied(as(id(4), `select nest_market_bid('${e.id}', 25)`), /Obnov aplikaci/);
        denied(as(id(4), `select nest_market_buy('${e.id}', 6)`), /mezitím změnila/);
        assert.equal(json(as(id(4), `select nest_market_bid('${e.id}', 25, 7)`)).bids, 1);
        // Dražba s příhozem: obsah, cenu, druh ani délku změnit nejde, poznámku ano (verze zůstane)
        denied(edit(id(1), { id: e.id, rev: 7, kind: 'balicek', payload: box, price: { f: 30 } }), /jen poznámka/);
        denied(edit(id(1), { id: e.id, rev: 7, kind: 'balicek', payload: n8.payload, price: { f: 25 }, mode: 'fixed' }), /jen poznámka/);
        const n9 = json(edit(id(1), { id: e.id, rev: 7, note: 'Už je příhoz' }));
        assert.deepEqual([n9.rev, n9.note, n9.bids, n9.price], [7, 'Už je příhoz', 1, { f: 25 }]);
        assert.equal(row().edits, 9, 'devět úprav (odmítnuté se nepočítají)');
        // Stažená ani prodaná nabídka upravit nejde
        ok(as(id(1), `select dev_market_system_cancel('${e.id}')`));
        denied(edit(id(1), { id: e.id, rev: 7, note: 'x' }), /Prodanou, staženou/);
        const sold = json(offer(id(1), 'egg', vejce, { f: 11 }));
        ok(as(id(5), `select nest_market_buy('${sold.id}', 0)`));
        denied(edit(id(1), { id: sold.id, rev: 0, note: 'x' }), /Prodanou, staženou/);
        // Skončená dražba (čeká na vyhodnocení) taky ne
        const ended = json(offer(id(1), 'egg', vejce, { f: 10 }, 'auction', 1));
        q(`update nest_market set ends_at = now() - interval '1 minute' where id = '${ended.id}'`);
        denied(edit(id(1), { id: ended.id, rev: 0, note: 'x' }), /Prodanou, staženou/);
        // Nabídku hráče správce neupraví
        nest(id(2), { base: { f: 0 }, c: { vejce2: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: '2026-11-01', hatched: '', w: 'sklad' } } });
        const pl = json(as(id(2), `select nest_market_offer('hrac-2', 'egg', 'vejce2', null, '{"f": 30}', 'bezne', 'fixed', null)`));
        denied(edit(id(1), { id: pl.id, rev: 0, note: 'x' }), /Mudrlanta neexistuje/);
        ok(as(id(2), `select nest_market_cancel('${pl.id}')`));
        denied(psql(dbName, `update nest_market set rev = 1 where id = '${pl.id}'`), /nest_market_rev/);
    });

    await t.test('koupě s verzí (blok 68): stará verze i starší aplikace upravenou nabídku nekoupí; souběh úpravy a koupě', async () => {
        nest(id(5), { base: { f: 3000 }, c: {} });
        const o = json(offer(id(1), 'egg', vejce, { f: 25 }));
        const seen = list(id(5)).rows.find(r => r.id === o.id);
        assert.equal(seen.rev, 0);
        ok(edit(id(1), { id: o.id, rev: 0, kind: 'egg', payload: vejce, price: { f: 80 } }));
        const before = wallet(id(5));
        denied(as(id(5), `select nest_market_buy('${o.id}', 0)`), /^ERROR:\s+Nabídka se mezitím změnila\.$/m);
        denied(as(id(5), `select nest_market_buy('${o.id}')`), /Nabídka se mezitím změnila\. Obnov aplikaci/);
        assert.deepEqual(wallet(id(5)), before, 'nic nezaplatil');
        assert.equal(q(`select status from nest_market where id = '${o.id}'`), 'open');
        const b = json(as(id(5), `select nest_market_buy('${o.id}', 1)`));
        assert.deepEqual([b.status, b.price, b.rev], ['sold', { f: 80 }, 1]);
        assert.equal(before.f - wallet(id(5)).f, 80);
        // Neupravenou nabídku koupí i starší aplikace (bez p_rev)
        const plain = json(offer(id(1), 'egg', vejce, { f: 12 }));
        assert.equal(json(as(id(5), `select nest_market_buy('${plain.id}')`)).status, 'sold');
        // Souběh: úprava drží řádek, koupě počká a pak selže na nové verzi (nekoupí za starou cenu)
        const c = json(offer(id(1), 'egg', vejce, { f: 20 }));
        const editing = later(id(1), `select dev_market_system_edit('${c.id}', 0, 'egg', ${lit(vejce)}, '{"f": 90}', null, null, null); select pg_sleep(1.2);`);
        await sleeping();
        denied(as(id(4), `select nest_market_buy('${c.id}', 0)`), /mezitím změnila/);
        ok(await editing);
        assert.deepEqual(JSON.parse(q(`select jsonb_build_array(status, rev, price) from nest_market where id = '${c.id}'`)), ['open', 1, { f: 90 }]);
        // Souběh: koupě drží řádek, úprava počká a pak selže (prodanou upravit nejde), kupující zaplatil starou cenu
        nest(id(4), { base: { f: 3000 }, c: {} });
        const d = json(offer(id(1), 'egg', vejce, { f: 21 }));
        const w4 = wallet(id(4));
        const buying = later(id(4), `select nest_market_buy('${d.id}', 0); select pg_sleep(1.2);`);
        await sleeping();
        denied(edit(id(1), { id: d.id, rev: 0, kind: 'egg', payload: vejce, price: { f: 99 } }), /Prodanou, staženou/);
        ok(await buying);
        assert.deepEqual(JSON.parse(q(`select jsonb_build_array(status, rev, price) from nest_market where id = '${d.id}'`)), ['sold', 0, { f: 21 }]);
        assert.equal(w4.f - wallet(id(4)).f, 21);
        // Otevřená upravená nabídka balíčku zůstane pro opakované spuštění schématu
        const keep = json(offer(id(1), 'balicek', Nest.boxBuild({ f: 5 }, true).payload, { f: 25 }));
        ok(edit(id(1), { id: keep.id, rev: 0, kind: 'balicek', payload: Nest.boxBuild({ f: 6, e: [fenixEgg] }, true).payload, price: { f: 26 } }));
    });

    await t.test('barva dospělého u vejce a mladého tvora (blok 70): server ji přijme, karta tvora ji nese až v dospělosti', () => {
        const need = /const REQUIRED_SCHEMA = (\d+);/.exec(require('node:fs').readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'))[1];
        assert.ok(Number(need) >= 70, 'barva dospělého je od schématu 70');
        assert.equal(q('select schema_version()'), need);
        // Skládačka z okna Od Mudrlanta: každý hotový druh s barvami, vejce i mladý
        for (const sp of READY) {
            const ac = Nest.colorsFor(sp).at(-1);
            const shape = Object.keys(Nest.EGG_SHAPES).find(x => Nest.EGG_SHAPES[x].sp === sp) || 'ovalne-hladke';
            const e = item('egg', Nest.mudrlantBuild({ kind: 'egg', s: shape, ec: 'modra', sp: Nest.EGG_SHAPES[shape].sp ? '' : sp, ac }, today).payload);
            assert.deepEqual([e.error, e.payload.c.sp, e.payload.c.col], [undefined, sp, ac], `${sp} vejce`);
            const y = item('mlady', Nest.mudrlantBuild({ kind: 'mlady', sp, phase: 2, ac }, today).payload);
            assert.deepEqual([y.error, y.payload.c.col], [undefined, ac], `${sp} mladý`);
            assert.equal(Nest.giftCreature(y.payload, true).col, ac, 'aplikace barvu přijme');
        }
        // Dárek s barvou dojde a v aplikaci je to vejce s barvou do dospělosti
        const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'supinate', ec: 'kremova', ac: 'kostliva' }, today).payload;
        const sent = json(grant(id(1), id(2), 'egg', egg));
        const row = inbox(id(2)).in.find(g => g.id === sent.id);
        assert.equal(Nest.giftRowView(row).c.col, 'kostliva');
        assert.equal(json(as(id(1), `select dev_nest_grant_cancel('${sent.id}')`)).status, 'cancelled');
        // Karta mladého tvora z Hnízda v účtu: barvu ještě nemá (nest_grown_col), dospělý ano
        const kr = { s: { list: '2026-11-20', zlato: '2026-11-21' } };
        const young = { eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', got: '2026-11-01', hatched: '2026-11-03', gn: 30, grown: [], boost: [], col: 'kostliva', w: 'nest', kr };
        nest(id(6), { base: { f: 0 }, c: { mlady: young, dospely: { ...young, gn: 60, grown: Array.from({ length: 10 }, (_, i) => Nest.addDays('2026-11-01', i)), adult: '2026-11-20', w: 'forest' } } });
        assert.equal(q(`select coalesce(nest_grown_col(${lit(young)}), 'nic')`), 'nic');
        assert.equal(q(`select nest_grown_col(${lit({ ...young, gn: 70 })})`), 'kostliva');
        assert.equal(q(`select coalesce(nest_grown_col(${lit({ ...young, sp: 'hyl', gn: 22 })}), 'nic')`), 'kostliva', 'práh druhu (hýl 22)');
        assert.deepEqual(JSON.parse(q(`select nest_market_card('${id(6)}', '{"c": "mlady", "s": "list"}')`)).payload.k, { sp: 'dracek', s: 'list' });
        assert.deepEqual(JSON.parse(q(`select nest_market_card('${id(6)}', '{"c": "dospely", "s": "list"}')`)).payload.k, { sp: 'dracek', s: 'list', c: 'kostliva' });
        assert.deepEqual(JSON.parse(q(`select nest_card_item('${id(6)}', 'kr:mlady:list')`)).payload, { v: 1, sp: 'dracek', s: 'list' });
        assert.deepEqual(JSON.parse(q(`select nest_card_item('${id(6)}', 'kr:dospely:list')`)).payload, { v: 1, sp: 'dracek', s: 'list', c: 'kostliva' });
        denied(as(id(6), `select nest_grown_col('{}')`), /permission denied/);
    });

    await t.test('karta v dospělosti u vejce a mladého tvora (blok 72): každý styl karty tvora, dospělý ne, neznámý styl ne', () => {
        const need = /const REQUIRED_SCHEMA = (\d+);/.exec(require('node:fs').readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'))[1];
        assert.ok(Number(need) >= 72, 'karta v dospělosti je od schématu 72');
        // Skládačka z okna Od Mudrlanta: všechny styly karet tvorů u vejce (i bez druhu) a mladého
        for (const dk of Cards.STYLE_IDS) {
            const e = item('egg', Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-hladke', ec: 'modra', dk }, today).payload);
            assert.deepEqual([e.error, e.payload.c.dk], [undefined, dk], `${dk} vejce`);
            const y = item('mlady', Nest.mudrlantBuild({ kind: 'mlady', sp: 'kalous', phase: 3, dk, card: 'les' }, today).payload);
            assert.deepEqual([y.error, y.payload.c.dk, y.payload.c.card], [undefined, dk, 'les'], `${dk} mladý`);
            assert.equal(Nest.giftCreature(y.payload, true).dk, dk, 'aplikace kartu přijme');
        }
        // Dospělý kartu v dospělosti nedostane (kartu už má), neznámý styl ani styl karty vejce ne
        const adult = Nest.mudrlantBuild({ kind: 'tvor', sp: 'kalous', col: 'puvodni' }, today).payload;
        assert.match(item('tvor', { ...adult, c: { ...adult.c, dk: 'zlato' } }).error, /jen vejci a mladému tvorovi/);
        const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-hladke', ec: 'modra' }, today).payload;
        assert.match(item('egg', { ...egg, c: { ...egg.c, dk: 'nic' } }).error, /Neznámý styl karty v dospělosti/);
        const eggStyle = Cards.EGG_STYLE_IDS.find(s => !Cards.isCardStyle(s));
        assert.match(item('egg', { ...egg, c: { ...egg.c, dk: eggStyle } }).error, /Neznámý styl karty v dospělosti/);
        assert.match(item('egg', { ...egg, c: { ...egg.c, dk: 5 } }).error || '', /./, 'jiný typ než text ne');
        // Server ji přijme i u vejce v balíčku (každé vejce ověří nest_admin_item jako dárek vejce); okno Mudrlanta ji u Balíčku nenabízí
        const boxed = Nest.boxBuild({ e: [Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-hladke', ec: 'modra', dk: 'zlato' }, today).payload.c] });
        assert.equal(JSON.parse(q(`select nest_admin_box(${lit(boxed.payload)})`)).payload.b.e[0].dk, 'zlato');
        const badBox = { v: 2, b: { e: [{ ...boxed.payload.b.e[0], dk: 'nic' }] } };
        assert.match(JSON.parse(q(`select nest_admin_box(${lit(badBox)})`)).error, /Neznámý styl karty v dospělosti/);
        // Dárek s kartou v dospělosti dojde a v aplikaci ji vejce nese
        const sent = json(grant(id(1), id(2), 'egg', Nest.mudrlantBuild({ kind: 'egg', s: 'supinate', ec: 'kremova', dk: 'zlato' }, today).payload));
        const row = inbox(id(2)).in.find(g => g.id === sent.id);
        assert.equal(Nest.presetCard(Nest.giftRowView(row).c), 'zlato');
        assert.equal(json(as(id(1), `select dev_nest_grant_cancel('${sent.id}')`)).status, 'cancelled');
    });

    await t.test('póza karty v dospělosti u vejce a mladého tvora (schéma 120): platná póza i obyčejná, dospělý ne, neznámá ne', () => {
        const need = /const REQUIRED_SCHEMA = (\d+);/.exec(require('node:fs').readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'))[1];
        assert.ok(Number(need) >= 120, 'póza karty v dospělosti je od schématu 120');
        for (const dp of [{}, { e: 'm' }, { e: 'z', a: 'k', f: 1 }, { a: 's', z: 1, t: 1 }, { a: 'v' }]) {
            const e = item('egg', Nest.mudrlantBuild({ kind: 'egg', re: 'kos', nt: 'hrac', dp }, today).payload);
            assert.deepEqual([e.error, e.payload.c.dp], [undefined, dp], `${JSON.stringify(dp)} vejce`);
            const y = item('mlady', Nest.mudrlantBuild({ kind: 'mlady', sp: 'kalous', phase: 3, dp }, today).payload);
            assert.deepEqual([y.error, y.payload.c.dp], [undefined, dp], `${JSON.stringify(dp)} mladý`);
            assert.deepEqual(Nest.giftCreature(y.payload, true).dp, dp, 'aplikace pózu přijme');
        }
        assert.equal('dp' in item('egg', Nest.mudrlantBuild({ kind: 'egg', re: 'kos', nt: 'hrac' }, today).payload).payload.c, false, 'náhodná se neposílá');
        const adult = Nest.mudrlantBuild({ kind: 'tvor', sp: 'kalous', col: 'puvodni' }, today).payload;
        assert.match(item('tvor', { ...adult, c: { ...adult.c, dp: { e: 'm' } } }).error, /jen vejci a mladému tvorovi/);
        const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-hladke', ec: 'modra' }, today).payload;
        for (const dp of [{ e: 'x' }, { a: 'm' }, { f: 2 }, { q: 1 }]) assert.match(item('egg', { ...egg, c: { ...egg.c, dp } }).error, /Póza karty v dospělosti/, JSON.stringify(dp));
        for (const dp of ['m', null, [1]]) assert.match(item('egg', { ...egg, c: { ...egg.c, dp } }).error, /Špatný typ vlastnosti: dp/);
        const boxed = Nest.boxBuild({ e: [Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-hladke', ec: 'modra', dp: { e: 'm' } }, today).payload.c] });
        assert.deepEqual(JSON.parse(q(`select nest_admin_box(${lit(boxed.payload)})`)).payload.b.e[0].dp, { e: 'm' });
        const sent = json(grant(id(1), id(2), 'egg', Nest.mudrlantBuild({ kind: 'egg', s: 'supinate', ec: 'kremova', dp: { a: 'k' } }, today).payload));
        assert.deepEqual(Nest.presetPose(Nest.giftRowView(inbox(id(2)).in.find(g => g.id === sent.id)).c), { a: 'k' });
        assert.equal(json(as(id(1), `select dev_nest_grant_cancel('${sent.id}')`)).status, 'cancelled');
    });

    await t.test('vzhled dárku (blok 70): seznam obalů jako nest-obaly.js, obal u dárku a ve schránce, neznámý obal server odmítne', () => {
        assert.deepEqual(JSON.parse(q('select to_jsonb(nest_admin_wraps())')), Nest.WRAP_IDS);
        // Starší aplikace (4 parametry): Obyčejný obal
        const plain = json(grant(id(1), id(2), 'egg', vejce, 'Bez obalu'));
        assert.equal(plain.wrap, 'mudrlant');
        // Každý obal projde a schránka ho vrátí
        const sent = Nest.WRAP_IDS.map(w => json(as(id(1), `select dev_nest_grant(${str(id(2))}, 'egg', ${lit(vejce)}, 'Obal', ${str(w)});`)));
        assert.deepEqual(sent.map(g => g.wrap), Nest.WRAP_IDS);
        const rows = inbox(id(2)).in;
        assert.deepEqual(sent.map(g => rows.find(r => r.id === g.id).wrap), Nest.WRAP_IDS);
        assert.equal(rows.find(r => r.id === plain.id).wrap, 'mudrlant');
        // Prázdný obal = Obyčejný; neznámý odmítne a nic nepošle; hráč bez dev_admins nic nepošle
        assert.equal(json(as(id(1), `select dev_nest_grant(${str(id(2))}, 'egg', ${lit(vejce)}, null, '');`)).wrap, 'mudrlant');
        const count = q('select count(*) from nest_admin_grants');
        denied(as(id(1), `select dev_nest_grant(${str(id(2))}, 'egg', ${lit(vejce)}, null, 'podzim');`), /Neznámý vzhled dárku \(podzim\)/);
        denied(as(id(6), `select dev_nest_grant(${str(id(2))}, 'egg', ${lit(vejce)}, null, 'vanoce');`), /dev_admins/);
        assert.equal(q('select count(*) from nest_admin_grants'), count);
        denied(psql(dbName, `update nest_admin_grants set wrap = 'Vánoce' where id = '${plain.id}'`), /nest_admin_grants_wrap/);
        denied(as(id(6), 'select nest_admin_wraps()'), /permission denied/);
        // Úklid: dárky na zkoušku zpátky (limit nevyzvednutých)
        for (const g of [plain, ...sent]) assert.equal(json(as(id(1), `select dev_nest_grant_cancel('${g.id}')`)).status, 'cancelled');
        q(`delete from nest_admin_grants where to_id = '${id(2)}' and note in ('Obal', '') and status = 'sent'`);
    });

    await t.test('schéma jde spustit znovu: dárky i nabídky Mudrlanta zůstanou, burza hráčů běží dál', () => {
        // Živá pevná cena ze starší verze (s platností) přijde po spuštění schématu o časové omezení (blok 63), propadlá zůstane propadlá
        const old = json(offer(id(1), 'egg', vejce, { f: 15 }));
        const gone = json(offer(id(1), 'egg', vejce, { f: 16 }));
        q(`update nest_market set ends_at = now() + interval '2 days', ends_first = now() + interval '2 days' where id = '${old.id}'`);
        q(`update nest_market set ends_at = now() - interval '2 days', ends_first = now() - interval '2 days' where id = '${gone.id}'`);
        const before = q(`select (select count(*) from nest_admin_grants) || '/' || (select count(*) from nest_market where system) || '/' || (select count(*) from nest_market_mudrlant)`);
        ok(psql(dbName, '', path.join(__dirname, '..', 'supabase', 'schema.sql')));
        assert.equal(q(`select (select count(*) from nest_admin_grants) || '/' || (select count(*) from nest_market where system) || '/' || (select count(*) from nest_market_mudrlant)`), before);
        assert.equal(q(`select coalesce(ends_at::text, 'bez') from nest_market where id = '${old.id}'`), 'bez', 'živá pevná cena je teď bez omezení');
        assert.notEqual(q(`select coalesce(ends_at::text, 'bez') from nest_market where id = '${gone.id}'`), 'bez', 'propadlá se neoživí');
        assert.ok(list(id(6)).rows.some(r => r.id === old.id));
        assert.ok(!list(id(6)).rows.some(r => r.id === gone.id));
        assert.ok(Number(q(`select schema_version()`)) >= 60, 'schéma s dárky od Mudrlanta (60) nebo novější');
        assert.equal(list(id(6)).rows[0].seller, 'Mudrlant');
        // Nabídka hráče se dál chová postaru (prodávající ji stáhne, v seznamu má své jméno)
        nest(id(2), { base: { f: 0 }, c: { vejce: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: '2026-11-01', hatched: '', w: 'sklad' } } });
        const p = json(as(id(2), `select nest_market_offer('hrac-1', 'egg', 'vejce', null, '{"f": 30}', 'bezne', 'fixed', null)`));
        assert.deepEqual([p.seller, p.mine, 'system' in p], ['Hráč 2', true, false]);
        assert.ok(list(id(6)).total >= 2);
        assert.equal(json(as(id(2), `select nest_market_cancel('${p.id}')`)).status, 'cancelled');
        denied(as(id(6), `insert into nest_market (seller_id, system, offer_key, creature_id, kind, cls, payload, price) values (null, true, 'x', 'x', 'egg', 'bezne', '{}', '{"f":1}')`), /permission denied/);
        denied(psql(dbName, `insert into nest_market (seller_id, system, offer_key, creature_id, kind, cls, payload, price) values ('${id(2)}', true, 'x', 'x', 'egg', 'bezne', '{}', '{"f":1}')`), /nest_market_system/);
    });
});

// social.js (bez databáze): volání dev_* funkcí, čištění odpovědí a srozumitelné chyby (404 bez bloku 60, účet mimo dev_admins,
// česká věta ze serveru projde)
test('social.js: dárek a nabídky od Mudrlanta', async () => {
    const calls = [];
    let reply = null;
    global.self = { MUDRLANT_CONFIG: { supabaseUrl: 'https://proj.supabase.co', supabaseAnonKey: 'anon' }, MudrlantAuth: { accessToken: async () => 'tok' } };
    global.fetch = async (url, options) => {
        const name = String(url).split('/rpc/')[1];
        calls.push({ name, body: options.body ? JSON.parse(options.body) : null });
        const [status, body] = reply(name);
        return { ok: status < 300, status, json: async () => body, text: async () => (body === null ? '' : JSON.stringify(body)) };
    };
    const file = require.resolve('../social.js');
    delete require.cache[file];
    const Social = require(file);
    const GID = '11111111-2222-4333-8444-555555555555';
    try {
        reply = () => [200, { id: GID, key: 'mudrlant-abc', creature: 'mudrlant-abc', kind: 'karta', status: 'sent', from: 'Mudrlant', from_id: null, system: true,
            note: 'Vítej', young: false, to: 'Hráč 2', to_id: id(2), payload: karta }];
        const g = await Social.devNestGrant({ to: id(2), kind: 'karta', payload: karta, note: '  Vítej\n v Hnízdě ' });
        assert.deepEqual(calls.pop(), { name: 'dev_nest_grant', body: { p_to: id(2), p_kind: 'karta', p_payload: karta, p_note: 'Vítej v Hnízdě', p_wrap: 'mudrlant' } });
        assert.deepEqual([g.id, g.kind, g.from, g.system, g.note, 'young' in g, g.wrap], [GID, 'karta', 'Mudrlant', true, 'Vítej', false, 'mudrlant']);
        // Vzhled dárku (blok 70): obal jde na server, nesmyslný tvar jako Obyčejný
        await Social.devNestGrant({ to: id(2), kind: 'karta', payload: karta, wrap: 'vanoce' });
        assert.equal(calls.pop().body.p_wrap, 'vanoce');
        await Social.devNestGrant({ to: id(2), kind: 'karta', payload: karta, wrap: 'Vánoce!' });
        assert.equal(calls.pop().body.p_wrap, 'mudrlant');
        // Odložené doručení (schéma 104): p_when jen u naplánovaného, vrátí se i den a čas; nesmyslný den na server nejde a starší
        // databáze (funkce s p_when tam není) řekne, že plánovat neumí, dárek hned ale poslat jde
        reply = () => [200, { id: GID, key: 'mudrlant-abc', creature: 'mudrlant-abc', kind: 'karta', status: 'sent', from: 'Mudrlant', from_id: null, system: true, note: '', to: 'Hráč 2', to_id: id(2), payload: karta, planned: true, when: '2026-12-24T18:00' }];
        const later = await Social.devNestGrant({ to: id(2), kind: 'karta', payload: karta, when: '2026-12-24T18:00' });
        assert.equal(calls.pop().body.p_when, '2026-12-24T18:00');
        assert.deepEqual([later.planned, later.when], [true, '2026-12-24T18:00']);
        await assert.rejects(Social.devNestGrant({ to: id(2), kind: 'karta', payload: karta, when: 'zítra večer' }), /Vyber den a čas/);
        assert.equal(calls.length, 0, 'nesmyslný den a čas na server nejde');
        reply = () => [404, { message: 'Could not find the function' }];
        await assert.rejects(Social.devNestGrant({ to: id(2), kind: 'karta', payload: karta, when: '2026-12-24T18:00' }), /Naplánovat dárek databáze zatím neumí\. Pošli ho hned/);
        calls.length = 0;
        await assert.rejects(Social.devNestGrant({ to: id(2), kind: 'drak', payload: karta }), /Neplatný obsah/);
        await assert.rejects(Social.devNestGrant({ to: 'x y', kind: 'egg', payload: vejce }), /Neplatný hráč/);
        assert.equal(calls.length, 0, 'neplatný vstup na server nejde');
        reply = () => [400, { message: 'Barva duhova u druhu kalous není.' }];
        await assert.rejects(Social.devNestGrant({ to: id(2), kind: 'tvor', payload: fenix }), /Barva duhova u druhu kalous není/);
        reply = () => [403, { message: 'Dárky a nabídky od Mudrlanta smí posílat jen účet v dev_admins (viz docs/SUPABASE.md).' }];
        await assert.rejects(Social.devNestGrant({ to: id(2), kind: 'egg', payload: vejce }), /není v dev_admins/);
        reply = () => [404, { message: 'Could not find the function' }];
        await assert.rejects(Social.devMarketSystemCancel(GID), /spusť znovu supabase\/schema\.sql/);
        calls.length = 0;
        reply = () => [200, { id: GID, creature: 'mudrlant-abc', kind: 'tvor', cls: 'super', mode: 'auction', ends_at: '2026-12-09T10:00:00Z', status: 'open',
            price: { f: 10 }, payload: fenix, seller: 'Mudrlant', system: true, mine: false, note: 'Start' }];
        const o = await Social.devMarketSystemOffer({ kind: 'tvor', payload: fenix, price: { f: 10, i: { mech: 0 } }, mode: 'auction', hours: 24, note: 'Start' });
        assert.deepEqual(calls.pop(), { name: 'dev_market_system_offer', body: { p_kind: 'tvor', p_payload: fenix, p_price: { f: 10 }, p_mode: 'auction', p_hours: 24, p_note: 'Start' } });
        assert.deepEqual([o.seller, o.mode, o.cls, o.mine], ['Mudrlant', 'auction', 'super', false]);
        await Social.devMarketSystemOffer({ kind: 'egg', payload: vejce, price: { f: 30 } });
        assert.deepEqual(calls.pop().body, { p_kind: 'egg', p_payload: vejce, p_price: { f: 30 }, p_mode: 'fixed', p_hours: null, p_note: '' });
        // Pevná cena: platnost se neposílá (je bez časového omezení)
        await Social.devMarketSystemOffer({ kind: 'egg', payload: vejce, price: { f: 30 }, hours: 24 });
        assert.equal(calls.pop().body.p_hours, null);
        await assert.rejects(Social.devMarketSystemOffer({ kind: 'egg', payload: vejce, price: { f: 30 }, hours: 400 }), /1 až 336 hodin/);
        reply = () => [200, { grants: [{ id: GID, kind: 'egg', status: 'cancelled', from: 'Mudrlant', system: true, note: '', to: 'Hráč 2', admin: 'Hráč 1', payload: vejce }],
            offers: [{ id: GID, kind: 'egg', cls: 'vzacne', status: 'sold', seller: 'Mudrlant', system: true, price: { f: 30 }, payload: vejce, note: 'x', admin: 'Hráč 1', buyer: 'Hráč 3' }],
            today_grants: 1, today_offers: 2, open_offers: 0, limits: { grants_day: 50, pending: 50, offers_day: 50, offers_open: 200 } }];
        const view = await Social.devNestMudrlant();
        assert.deepEqual([view.grants[0].status, view.grants[0].admin, view.offers[0].status, view.offers[0].buyer, view.offers[0].note, view.today_offers, view.limits.offers_open],
            ['cancelled', 'Hráč 1', 'sold', 'Hráč 3', 'x', 2, 200]);
        // Schránka: dárek od Mudrlanta si nese system a poznámku, dárek od přítele ne
        reply = () => [200, { in: [{ id: GID, kind: 'mlady', status: 'sent', from: 'Mudrlant', system: true, note: 'Ahoj', young: true, payload: mlady, wrap: 'novy-rok' },
            { id: GID.replace('1111', '2222'), kind: 'egg', status: 'sent', from: 'Kamarád', from_id: id(4), payload: vejce, wrap: 'vanoce' }], got: [], out: [], back: [], today: 0, limit: 3 }];
        const box = await Social.nestGiftInbox();
        assert.deepEqual(box.in.map(r => [r.kind, r.from, r.system, r.note, r.young, r.wrap]), [['mlady', 'Mudrlant', true, 'Ahoj', true, 'novy-rok'], ['egg', 'Kamarád', undefined, undefined, undefined, undefined]]);
        // Blok 68: balíček věcí na Burzu, úprava nabídky (s obsahem i jen poznámka), verze při koupi a příhozu, hledání překvapení
        calls.length = 0;
        const boxPayload = Nest.boxBuild({ f: 5, e: [Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra' }, today).payload.c] }, true).payload;
        reply = () => [200, { id: GID, creature: 'mudrlant-abc', kind: 'balicek', cls: 'balicek', mode: 'fixed', ends_at: null, status: 'open', price: { f: 40 },
            payload: boxPayload, seller: 'Mudrlant', system: true, mine: false, rev: 3, note: 'Upraveno' }];
        const b = await Social.devMarketSystemOffer({ kind: 'balicek', payload: boxPayload, price: { f: 40 } });
        assert.deepEqual([calls.pop().body.p_kind, b.kind, b.cls, b.rev], ['balicek', 'balicek', 'balicek', 3]);
        const e = await Social.devMarketSystemEdit({ id: GID, rev: 2, kind: 'balicek', payload: boxPayload, price: { f: 40, i: { mech: 0 } }, mode: 'auction', hours: 0, note: ' Upraveno ' });
        assert.deepEqual(calls.pop(), { name: 'dev_market_system_edit', body: { p_id: GID, p_rev: 2, p_kind: 'balicek', p_payload: boxPayload, p_price: { f: 40 }, p_mode: 'auction', p_hours: null, p_note: 'Upraveno' } });
        assert.deepEqual([e.id, e.rev, e.note, e.kind], [GID, 3, 'Upraveno', 'balicek']);
        await Social.devMarketSystemEdit({ id: GID, rev: 3, kind: 'egg', payload: vejce, price: { f: 40 }, mode: 'auction', hours: 24 });
        assert.equal(calls.pop().body.p_hours, 24);
        await Social.devMarketSystemEdit({ id: GID, rev: 3, kind: 'egg', payload: vejce, price: { f: 40 }, mode: 'fixed', hours: 24 });
        assert.equal(calls.pop().body.p_hours, null, 'pevná cena bez délky');
        await Social.devMarketSystemEdit({ id: GID, rev: 3, note: 'Jen poznámka' });
        assert.deepEqual(calls.pop().body, { p_id: GID, p_rev: 3, p_kind: null, p_payload: null, p_price: null, p_mode: null, p_hours: null, p_note: 'Jen poznámka' });
        await assert.rejects(Social.devMarketSystemEdit({ id: GID, note: 'x' }), /Neplatná nabídka/);
        await assert.rejects(Social.devMarketSystemEdit({ id: GID, rev: 0, kind: 'drak', payload: vejce, price: { f: 1 } }), /Neplatný obsah/);
        await assert.rejects(Social.devMarketSystemEdit({ id: GID, rev: 0, kind: 'egg', payload: vejce, price: { f: 1 }, mode: 'auction', hours: 400 }), /1 až 336/);
        assert.equal(calls.length, 0, 'neplatná úprava na server nejde');
        reply = () => [400, { message: 'Nabídka se mezitím změnila. Načti přehled znovu.' }];
        await assert.rejects(Social.devMarketSystemEdit({ id: GID, rev: 0, note: 'x' }), /mezitím změnila/);
        // Hráč: koupě a příhoz s verzí (bez verze postaru), věta ze serveru projde
        calls.length = 0;
        reply = () => [200, { id: GID, kind: 'balicek', cls: 'balicek', mode: 'fixed', status: 'sold', price: { f: 40 }, payload: boxPayload, seller: 'Mudrlant', system: true, rev: 3 }];
        await Social.nestMarketBuy(GID, 3);
        assert.deepEqual(calls.pop().body, { p_id: GID, p_rev: 3 });
        await Social.nestMarketBuy(GID);
        assert.deepEqual(calls.pop().body, { p_id: GID }, 'řádek bez verze (starší databáze)');
        await Social.nestMarketBid(GID, 50, 0);
        assert.deepEqual(calls.pop().body, { p_id: GID, p_amount: 50, p_rev: 0 });
        await Social.nestMarketBid(GID, 50, -1);
        assert.deepEqual(calls.pop().body, { p_id: GID, p_amount: 50 });
        reply = () => [400, { message: 'Nabídka se mezitím změnila.' }];
        await assert.rejects(Social.nestMarketBuy(GID, 0), /: Nabídka se mezitím změnila\.$/);
        // Hledání: bs = balíčky překvapení, nejvýš 6 druhů nabídky
        reply = () => [200, { rows: [{ id: GID, kind: 'balicek', cls: 'balicek', mode: 'fixed', status: 'open', price: { f: 40 }, payload: { v: 1, s: 1 }, seller: 'Mudrlant', system: true, rev: 0 }], total: 1, size: 20 }];
        const found = await Social.nestMarketList({ find: { q: true, sp: [], eg: [], i: [], k: ['egg', 'tvor', 'mlady', 'karta', 'pack', 'balicek', 'navic'], pt: [], bs: true } });
        const sent = calls.pop();
        assert.deepEqual([sent.name, sent.body.p_find.bs, sent.body.p_find.k], ['nest_market_find', true, ['egg', 'tvor', 'mlady', 'karta', 'pack', 'balicek']]);
        assert.deepEqual([found.rows[0].kind, found.rows[0].cls, found.rows[0].payload, found.rows[0].rev], ['balicek', 'balicek', { v: 1, s: 1 }, 0]);
        await Social.nestMarketList({ find: { q: true, sp: ['fenix'], eg: [], i: [], k: [], pt: [], bs: 'ano' } });
        assert.equal('bs' in calls.pop().body.p_find, false, 'bs jen true');
        // Hráč balíček věcí nevystaví
        await assert.rejects(Social.nestMarketOffer({ key: 'hrac-box', kind: 'balicek', creature: 'mudrlant-x', price: { f: 30 }, cls: 'bezne' }), /Neplatná nabídka/);
    } finally {
        delete global.self; delete global.fetch; delete require.cache[file];
    }
});
