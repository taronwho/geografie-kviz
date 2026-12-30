// Hledání a Jen co si můžu dovolit na Burze v databázi (PostgreSQL 16, blok 66 v supabase/schema.sql, nest_market_find): hledaný text přeložený
// aplikací (nest-burza-filtr-ui.js queryOf) na druhy tvorů a karet, vejce podle názvu (tvor ve vejci se neprozradí), předměty v ceně
// a druh nabídky; Jen co si můžu dovolit podle zásoby z aplikace (pevná cena celá, dražba nejmenší další příhoz, vedoucí dražba zůstává);
// total po filtru, stránky po 20, vlastní a blokované nabídky ne, cizí vstup v p_find neublíží, anon ne. Blok 67: balíček karet
// od Mudrlanta podle slova balíček (k 'pack') a názvu typu (pt). Blok 70: druh nabídky (t) a styly karet vybrané vzácnosti (ks) platí
// A ZÁROVEŇ s hledáním, vzácností i Jen co si můžu dovolit; výsledek má "t": true.
// Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Nest = require('../nest.js');
const Filtr = require('../nest-burza-filtr-ui.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_burza_filtr_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const wrap = (uid, sql) => `set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`;
const as = (uid, sql) => psql(dbName, wrap(uid, sql));
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const json = (r) => JSON.parse(ok(r).stdout.trim().split('\n').pop());
const denied = (r, re) => { assert.notEqual(r.status, 0, `mělo selhat: ${r.stdout}`); if (re) assert.match(r.stderr, re); return r.stderr; };
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const offer = (uid, o) => {
    q(`update nest_market set created_at = created_at - interval '1 day' where created_at > now() - interval '1 hour'`);
    return json(as(uid, `select nest_market_offer('${o.key}', '${o.kind}', ${o.creature ? `'${o.creature}'` : 'null'}, ${o.card ? lit(o.card) : 'null'}, ${lit(o.price)}, ${o.cls ? `'${o.cls}'` : 'null'}, '${o.mode || 'fixed'}', ${o.days || 'null'});`));
};
const nest = (uid, h) => q(`insert into bonus_progress (user_id, data, updated_at) values ('${uid}', jsonb_build_object('hnizdo', ${lit(h)}), now() - interval '1 minute')
    on conflict (user_id) do update set data = excluded.data, updated_at = excluded.updated_at`);
const find = (uid, f, cls = null, page = 0) => json(as(uid, `select nest_market_find(${cls ? `'${cls}'` : 'null'}, ${page}, ${f === null ? 'null' : lit(f)})`));
const keys = (res) => res.rows.map(r => (r.kind === 'balicek' ? 'balicek' : r.kind === 'pack' ? `pack:${r.payload.p.t}` : r.kind === 'karta' ? `karta:${r.payload.k.sp}` : r.kind === 'egg' ? `${r.payload.c.eg.s}~${r.payload.c.eg.c}` : r.payload.c.sp)).sort();
// Hledání jako v aplikaci: text → seznamy id
const text = (s) => ({ q: true, ...Filtr.findOf(Nest, s) });

const adult = (sp, extra = {}) => ({ sp, hatched: '2026-09-01', w: 'forest', adult: '2026-11-01', name: 'Hůhů', ...extra });
const egg = (s, c, extra = {}) => ({ sp: 'dracek', hatched: '', w: 'sklad', eg: { s, c }, ...extra });

test('SQL: hledání a Jen co si můžu dovolit na Burze (blok 66)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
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
    ok(psql(dbName, '', path.join(__dirname, '..', 'supabase', 'schema.sql')));
    assert.ok(Number(q('select schema_version()')) >= 66, 'hledání je od schématu 66');
    q(Array.from({ length: 5 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    // 1 a 4 prodávají (nejvýš 5 nabídek najednou); 2 hledá; 3 přihazuje; 5 má 23 kalousů na Burze (stránky)
    nest(id(1), { base: { f: 100 }, c: {
        kal: adult('kalous'), pus: adult('pustik'), syc: adult('sycek'), dra: egg('ovalne-hladke', 'zlata'), sup: egg('supinate', 'kremova')
    } });
    nest(id(4), { base: { f: 100 }, c: {
        krem: egg('ovalne-kropenate', 'kremova'), karty: adult('palena', { kr: { s: { 'zlaty-ram': '2026-10-01', 'modra-noc': '2026-10-05' } } })
    } });
    nest(id(2), { base: { f: 100, i: { vetvicky: 5 } }, c: {} });
    nest(id(3), { base: { f: 5000 }, c: {} });
    const o = {
        kal: offer(id(1), { key: 'kal-x1', kind: 'tvor', creature: 'kal', cls: 'bezne', price: { f: 80 } }),
        pus: offer(id(1), { key: 'pus-x1', kind: 'tvor', creature: 'pus', cls: 'bezne', price: { f: 50, i: { vetvicky: 10 } } }),
        syc: offer(id(1), { key: 'syc-a1', kind: 'tvor', creature: 'syc', cls: 'bezne', price: { f: 60 }, mode: 'auction', days: 3 }),
        dra: offer(id(1), { key: 'dra-x1', kind: 'egg', creature: 'dra', cls: 'bezne', price: { f: 500 } }),
        sup: offer(id(1), { key: 'sup-x1', kind: 'egg', creature: 'sup', cls: 'super', price: { i: { vetvicky: 3 } } }),
        krem: offer(id(4), { key: 'krem-x1', kind: 'egg', creature: 'krem', cls: 'vzacne', price: { f: 20 } }),
        karta: offer(id(4), { key: 'karty-k1', kind: 'karta', card: { c: 'karty', s: 'zlaty-ram' }, price: { f: 30 } })
    };

    await t.test('bez filtru stejně jako nest_market_list; anon a nepřihlášený ne', () => {
        const all = find(id(2), null);
        assert.deepEqual([all.total, all.size, all.rows.length], [7, 20, 7]);
        assert.deepEqual(all.rows.map(r => r.id), json(as(id(2), 'select nest_market_list(null, 0)')).rows.map(r => r.id));
        assert.deepEqual(find(id(2), {}).total, 7);
        const own = find(id(1), null);
        assert.deepEqual([own.total, own.rows.some(r => r.mine)], [2, false], 'vlastní nabídky ne');
        denied(psql(dbName, `set role anon; select nest_market_find(null, 0, null)`), /permission denied/);
        denied(as(null, 'select nest_market_find(null, 0, null)'), /Přihlas se/);
        denied(as(id(2), `select nest_market_ids('["a"]', 1)`), /permission denied/);
        denied(as(id(2), `select nest_market_find(null, 0, '[1]')`), /Neplatné hledání/);
        denied(as(id(2), `select nest_market_find('nic', 0, null)`), /Neplatná vzácnost/);
    });

    await t.test('hledání podle druhu, vejce, karty, předmětu a druhu nabídky (text přeložený aplikací)', () => {
        assert.deepEqual(keys(find(id(2), text('KALOUS'))), ['kalous']);
        assert.deepEqual(keys(find(id(2), text('pustik'))), ['pustik']);
        // Karta podle druhu (Sova pálená), vejce jen podle názvu: druh dracek uvnitř vejce se neprozradí
        assert.deepEqual(keys(find(id(2), text('palena'))), ['karta:palena']);
        assert.deepEqual(keys(find(id(2), text('dráček'))), []);
        assert.deepEqual(keys(find(id(2), text('šupinaté'))), ['supinate~kremova']);
        assert.deepEqual(keys(find(id(2), text('zlatavé'))), ['ovalne-hladke~zlata']);
        assert.deepEqual(keys(find(id(2), text('kremove vzac'))), ['ovalne-kropenate~kremova']);
        // Předmět v ceně (Větvičky) a druh nabídky (vejce, karta)
        assert.deepEqual(keys(find(id(2), text('větvičk'))), ['pustik', 'supinate~kremova']);
        assert.deepEqual(keys(find(id(2), text('vejce'))), ['ovalne-hladke~zlata', 'ovalne-kropenate~kremova', 'supinate~kremova']);
        assert.deepEqual(keys(find(id(2), text('karta'))), ['karta:palena']);
        // Nic neodpovídá: prázdné seznamy, total 0
        const none = find(id(2), text('xyz'));
        assert.deepEqual([none.rows, none.total], [[], 0]);
        // S filtrem vzácnosti
        assert.deepEqual(keys(find(id(2), text('vejce'), 'super')), ['supinate~kremova']);
    });

    await t.test('Jen co si můžu dovolit: pevná cena celá, dražba nejmenší příhoz, vedoucí dražba zůstává, i s hledáním', () => {
        const wallet = { f: 100, i: { vetvicky: 5 } };
        // kalous 80, dražba sýčka od 60, šupinaté za 3 větvičky, krémové 20, karta 30; puštík chce 10 větviček, zlatavé 500 peříček
        assert.deepEqual(keys(find(id(2), { af: wallet })), ['kalous', 'karta:palena', 'ovalne-kropenate~kremova', 'supinate~kremova', 'sycek']);
        assert.deepEqual(keys(find(id(2), { af: { f: 100, i: { vetvicky: 10 } } })).includes('pustik'), true);
        assert.deepEqual(keys(find(id(2), { af: { f: 10, i: {} } })), []);
        // Po příhozu 3000 je nejmenší další příhoz 3150: hráč 2 na něj nemá, vedoucí hráč 3 dražbu vidí, i když má peříčka blokovaná
        ok(as(id(3), `select nest_market_bid('${o.syc.id}', 3000)`));
        assert.equal(keys(find(id(2), { af: wallet })).includes('sycek'), false);
        assert.equal(keys(find(id(2), { af: { f: 3150, i: {} } })).includes('sycek'), true);
        assert.equal(keys(find(id(2), { af: { f: 3149, i: {} } })).includes('sycek'), false);
        assert.equal(keys(find(id(3), { af: { f: 0, i: {} } })).includes('sycek'), true, 'vedoucí dražba zůstává');
        // Hledání a Jen co si můžu dovolit dohromady
        assert.deepEqual(keys(find(id(2), { ...text('vejce'), af: wallet })), ['ovalne-kropenate~kremova', 'supinate~kremova']);
        // Zásoba z aplikace se nezapisuje nikam: peněženka na serveru zůstává
        assert.equal(JSON.parse(q(`select nest_market_wallet('${id(2)}')`)).f, 100);
    });

    await t.test('cizí vstup v p_find: neplatná id se zahodí, záporná zásoba je nula', () => {
        assert.deepEqual(find(id(2), { q: true, sp: ["kalous'; drop table nest_market; --", 5, null], eg: 'x', i: {}, k: ['egg; x'] }).total, 0);
        assert.equal(q('select count(*) from nest_market') > 0, true);
        assert.deepEqual(keys(find(id(2), { q: true, sp: ['kalous', 'kalous'] })), ['kalous']);
        assert.deepEqual(find(id(2), { af: { f: -500, i: { vetvicky: -3 } } }).total, 0);
        assert.deepEqual(find(id(2), { af: { f: 'hodne' } }).total, 0);
        denied(as(id(2), `select nest_market_find(null, 0, ${lit({ q: true, sp: Array.from({ length: 4000 }, (_, i) => `druh-${i}`) })})`), /Neplatné hledání/);
    });

    await t.test('stránky po 20 a total po filtru', () => {
        // Přímo v databázi (limit 5 živých nabídek na hráče hlídá nest_market_offer)
        q(`insert into nest_market (seller_id, offer_key, creature_id, kind, cls, payload, price, price_f, created_at)
            select '${id(5)}', 'k' || g || '-x', 'k' || g, 'tvor', 'bezne', ${lit({ v: 1, c: adult('kalous') })}, jsonb_build_object('f', 10 + g), 10 + g, now() - g * interval '1 minute'
            from generate_series(0, 22) g`);
        const p0 = find(id(2), text('kalous'));
        const p1 = find(id(2), text('kalous'), null, 1);
        assert.deepEqual([p0.total, p0.rows.length, p1.rows.length], [24, 20, 4]);
        assert.equal(new Set([...p0.rows, ...p1.rows].map(r => r.id)).size, 24);
        // Jen co si můžu dovolit se 15 peříčky: jen 10 až 15 (6 nabídek)
        assert.equal(find(id(2), { ...text('kalous'), af: { f: 15, i: {} } }).total, 6);
    });

    await t.test('blokovaný prodávající se neukáže', () => {
        q(`insert into player_blocks (blocker, blocked) values ('${id(2)}', '${id(5)}')`);
        assert.equal(find(id(2), text('kalous')).total, 1);
    });

    // Blok 67: balíček karet od Mudrlanta (kind pack, cls karta): slovo balíček najde všechny, název typu jen ten typ (pt)
    await t.test('balíček karet od Mudrlanta (blok 67): hledání podle slova balíček a typu, filtr Karty, Jen co si můžu dovolit', () => {
        q(`insert into nest_market (seller_id, system, offer_key, creature_id, kind, cls, payload, price, price_f) values
            (null, true, 'mudrlant-p1', 'mudrlant-p1', 'pack', 'karta', '{"v": 1, "p": {"t": "zlata"}}', '{"f": 40}', 40),
            (null, true, 'mudrlant-p2', 'mudrlant-p2', 'pack', 'karta', '{"v": 1, "p": {"t": "liga"}}', '{"f": 200}', 200)`);
        assert.deepEqual(keys(find(id(2), text('balíček'))), ['pack:liga', 'pack:zlata']);
        assert.deepEqual(keys(find(id(2), text('Zlatý balíček'))), ['pack:zlata']);
        assert.deepEqual(keys(find(id(2), text('vínový'))), ['pack:liga'], 'název podle barvy obalu');
        assert.deepEqual(keys(find(id(2), text('ligovy'))), [], 'starý název podle místa nic');
        assert.deepEqual(keys(find(id(2), text('balicek karet'))), ['pack:liga', 'pack:zlata']);
        assert.deepEqual(keys(find(id(2), text('karta'))), ['karta:palena'], 'karta je jen karta');
        assert.deepEqual(keys(find(id(2), { q: true, pt: ['liga'] })), ['pack:liga'], 'typ bez druhu nabídky');
        assert.deepEqual(keys(find(id(2), { q: true, k: ['pack'] })), ['pack:liga', 'pack:zlata']);
        assert.deepEqual(keys(find(id(2), { q: true, pt: ['drak; x'] })), []);
        assert.deepEqual(keys(find(id(2), text('balíček'), 'karta')), ['pack:liga', 'pack:zlata'], 've filtru Karty');
        assert.deepEqual(keys(find(id(2), text('balíček'), 'super')), []);
        assert.deepEqual(keys(find(id(2), { ...text('balíček'), af: { f: 100, i: {} } })), ['pack:zlata'], 'na 200 nemá');
        assert.ok(!keys(find(id(2), text('kalous'))).some(k => k.startsWith('pack:')));
        // Aplikace se starší databází filtruje stránku stejně jako server
        const page = json(as(id(2), 'select nest_market_list(null, 0)')).rows;
        assert.deepEqual(keys({ rows: Filtr.filterRows(Nest, Nest.emptyState(), page, { q: 'balíček' }) }), ['pack:liga', 'pack:zlata']);
        assert.deepEqual(keys(find(id(2), text('zlat'))), ['ovalne-hladke~zlata', 'pack:zlata'], 'Zlatavé vejce i Zlatý balíček');
    });

    // Blok 70 (přání hráče 14. 12. 2026): řada druhů Vše · Vejce · Tvorové · Karty · Balíčky a vzácnost karty, A ZÁROVEŇ se vším ostatním
    await t.test('druh nabídky a vzácnost karty (blok 70): t a ks A ZÁROVEŇ s hledáním, vzácností a Jen co si můžu dovolit', () => {
        q(`insert into nest_market (seller_id, system, offer_key, creature_id, kind, cls, payload, price, price_f) values
            (null, true, 'mudrlant-b1', 'mudrlant-b1', 'balicek', 'balicek', '{"v": 1, "b": {"f": 30}, "s": 1}', '{"f": 50}', 50),
            ('${id(4)}', false, 'mlady-x1', 'mlady', 'mlady', 'vzacne', ${lit({ v: 1, c: adult('kulisek', { adult: '' }) })}, '{"f": 70}', 70)`);
        // Karta se skutečným stylem (Zlato je Luxusní; karta Pálené výš má zkušební styl, který aplikace nezobrazí)
        q(`insert into nest_market (seller_id, offer_key, creature_id, kind, cls, card, payload, price, price_f) values
            ('${id(4)}', 'lux-k1', 'sbirka', 'karta', 'karta', '{"c": "sbirka", "s": "zlato"}', '{"v": 1, "k": {"sp": "kalous", "s": "zlato"}}', '{"f": 90}', 90)`);
        const by = (pick, cls = null) => find(id(2), Filtr.queryOf(Nest, Nest.emptyState(), pick), cls);
        assert.equal(by({ kind: 'vejce' }).t, true, 'server druh umí');
        assert.deepEqual(keys(by({ kind: 'vejce' })), ['ovalne-hladke~zlata', 'ovalne-kropenate~kremova', 'supinate~kremova']);
        assert.deepEqual(keys(by({ kind: 'tvorove' })), ['kalous', 'kulisek', 'pustik', 'sycek'], 'dospělí i mladí');
        assert.deepEqual(keys(by({ kind: 'karty' })), ['karta:kalous', 'karta:palena'], 'jen karty, ne balíčky karet');
        assert.deepEqual(keys(by({ kind: 'balicky' })), ['balicek', 'pack:liga', 'pack:zlata'], 'balíčky karet i balíček věcí');
        // Vzácnost vajec a tvorů (p_cls) a vzácnost karty (styly)
        assert.deepEqual(keys(by({ kind: 'vejce', rarity: 'super' }, Filtr.clsOf(Nest, { kind: 'vejce', rarity: 'super' }))), ['supinate~kremova']);
        assert.deepEqual(keys(by({ kind: 'tvorove', rarity: 'vzacne' }, 'vzacne')), ['kulisek']);
        assert.equal(Nest.Cards.tierOf('zlato'), 'luxus');
        assert.deepEqual(keys(by({ kind: 'karty', rarity: 'luxus' })), ['karta:kalous']);
        assert.deepEqual(keys(by({ kind: 'karty', rarity: 'obycejna' })), []);
        // A ZÁROVEŇ s hledáním (dřív šel druh jen jako NEBO s textem): vejce + zlat jen Zlatavé vejce, karta + vejce nic
        assert.deepEqual(keys(by({ kind: 'vejce', q: 'zlat' })), ['ovalne-hladke~zlata']);
        assert.deepEqual(keys(by({ kind: 'balicky', q: 'zlat' })), ['pack:zlata']);
        assert.deepEqual(keys(by({ kind: 'karty', q: 'vejce' })), []);
        assert.deepEqual(keys(by({ kind: 'tvorove', q: 'větvičk' })), ['pustik'], 'předmět v ceně jen u tvorů');
        // A ZÁROVEŇ s Jen co si můžu dovolit: krémové za 20, šupinaté za 3 větvičky; zlatavé za 500 ne
        assert.deepEqual(keys(find(id(2), { t: ['egg'], af: { f: 100, i: { vetvicky: 5 } } })), ['ovalne-kropenate~kremova', 'supinate~kremova']);
        // Prázdné pole nenajde nic, cizí vstup se zahodí, t mimo pole filtr nezapne
        assert.deepEqual([find(id(2), { t: [] }).total, find(id(2), { ks: [] }).total, find(id(2), { t: ['egg; drop table nest_market'] }).total], [0, 0, 0]);
        assert.equal(find(id(2), { t: 'egg' }).total, find(id(2), null).total);
        assert.deepEqual(keys(find(id(2), { t: ['karta', 'karta'], ks: ['zlato', 5, null] })), ['karta:kalous']);
        assert.deepEqual(keys(find(id(2), { ks: ['zlato'] })), ['karta:kalous'], 'styl karty jen u karet');
        // Starší databáze: aplikace dofiltruje stránku nest_market_list stejně jako server (u nabídek, které umí ukázat)
        const page = json(as(id(2), 'select nest_market_list(null, 0)')).rows;
        const shown = (res) => ({ rows: res.rows.filter(r => Nest.marketView(r.payload, r.kind)) });
        for (const pick of [{ kind: 'vejce' }, { kind: 'tvorove' }, { kind: 'karty' }, { kind: 'balicky' }, { kind: 'karty', rarity: 'luxus' }, { kind: 'vejce', q: 'zlat' }]) {
            assert.deepEqual(keys({ rows: Filtr.filterRows(Nest, Nest.emptyState(), page, pick) }), keys(shown(by(pick))), JSON.stringify(pick));
        }
    });
});
