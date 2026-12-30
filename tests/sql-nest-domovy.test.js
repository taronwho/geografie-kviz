// Speciální domovy tvorů v databázi (PostgreSQL 16, blok 91 v supabase/schema.sql, docs/sovicka/72-specialni-domovy.md): seznam domovů
// a druhů je stejný jako v nest-domovy.js, vejce a mladý tvor v domově (speciální i host) jdou na Burzu jako z hnízda, koupě mladého
// speciálního tvora potřebuje volný jeho domov (obsazený kýmkoli, i hostem, i koupeným mládětem, které aplikace ještě nepřevzala),
// host v domově nezabírá hnízdo na stromě. Pomocné funkce klient volat nesmí.
// Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Nest = require('../nest.js');
const Domovy = require('../nest-domovy.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_domovy_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const as = (uid, sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`);
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const nest = (uid, h) => q(`insert into bonus_progress (user_id, data, updated_at) values ('${uid}', jsonb_build_object('hnizdo', ${lit(h)}), now() - interval '1 minute')
    on conflict (user_id) do update set data = excluded.data, updated_at = excluded.updated_at`);
const young = (sp, w, extra = {}) => ({ sp, hatched: '2026-12-01', w, name: 'Pírko', done: { hlad: '2026-12-20' }, ...extra });
const egg = (w, extra = {}) => ({ sp: '', hatched: '', w, eg: { s: 'ovalne-hladke', c: 'kremova' }, ...extra });

test('SQL: speciální domovy tvorů (blok 91)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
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
    for (let run = 0; run < 2; run++) assert.equal(psql(dbName, '', schema).status, 0);
    q(Array.from({ length: 5 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));

    await t.test('seznam domovů a druhů je stejný jako v aplikaci (nest-domovy.js)', () => {
        assert.ok(Number(q('select schema_version()')) >= 91);
        assert.deepEqual(q('select array_to_string(nest_domov_ids(), \',\')').split(','), Nest.DOMOV_IDS.filter(id => !['hvezdnykruh', 'pahorek', 'duny'].includes(id)), 'domovy božských tvorů server nezná: božský tvor na Burzu ani do daru nesmí (180)');
        const SPECIES = Nest.SPECIES_IDS.filter(sp => !Nest.isDivineSp(sp));
        const rows = q(`select string_agg(sp || '=' || coalesce(nest_domov_of(sp), ''), ',' order by sp) from unnest(array[${SPECIES.map(sp => `'${sp}'`).join(', ')}, 'neznamy', '']) sp`);
        const expected = [...SPECIES, 'neznamy', ''].sort().map(sp => `${sp}=${Domovy.domovOf(sp)}`).join(',');
        assert.equal(rows, expected);
        // Každý druh se speciálním domovem je ve slovníku druhů aplikace a hýl má dál krmítko, ne domov
        assert.equal(q(`select coalesce(nest_domov_of('hyl'), '-')`), '-');
        for (const fn of ['nest_domov_of(\'axolotl\')', 'nest_domov_ids()']) assert.match(as(id(1), `select ${fn}`).stderr, /permission denied/);
    });

    await t.test('Burza: vejce a mladý tvor v domově (speciální i host) se nabízí jako z hnízda', () => {
        nest(id(1), { base: { f: 100 }, c: {
            axo: young('axolotl', 'jezirko'), kach: young('kachna', 'jezirko'), vej: egg('sluj', { eg: { s: 'supinate', c: 'kremova' } }), sov: young('sycek', 'nest')
        } });
        const item = (cr, kind = 'mlady') => JSON.parse(q(`select nest_market_item('${id(1)}', '${cr}', '${kind}')`));
        assert.equal(item('axo').kind, 'mlady');
        assert.equal(item('axo', 'tvor').kind, 'tvor');
        assert.equal(item('kach').kind, 'mlady');
        assert.equal(item('vej').kind, 'egg');
        assert.equal(item('sov').kind, 'mlady');
        // Péče se nese s sebou jako u mladého v hnízdě
        assert.deepEqual(item('axo').payload.c.done, { hlad: '2026-12-20' });
        // Neznámé místo dál ne
        nest(id(1), { base: { f: 100 }, c: { axo: young('axolotl', 'neznamo') } });
        assert.equal(item('axo').error, 'Tenhle tvor už v Hnízdě není.');
    });

    await t.test('koupě mladého: speciální tvor potřebuje volný svůj domov, host a sova volné hnízdo, hýl krmítko', () => {
        const house = (uid, sp) => q(`select nest_market_house('${uid}', '${sp}')`);
        // 2: jezírko obsazené hostem (kachna), hnízdo v dubu volné
        nest(id(2), { base: { f: 5000 }, c: { kach: young('kachna', 'jezirko'), axo: young('axolotl', 'forest', { adult: '2026-12-10' }) } });
        assert.equal(house(id(2), 'axolotl'), 'f', 'jezírko je obsazené');
        assert.equal(house(id(2), 'sycek'), 't', 'host v domově nezabírá hnízdo');
        assert.equal(house(id(2), 'kachna'), 't');
        assert.equal(house(id(2), 'dracek'), 't', 'dračí sluj je volná');
        assert.equal(house(id(2), 'hyl'), 't');
        // 3: speciální tvor v hnízdě na stromě (z doby před domovy) zabírá hnízdo, ne domov
        nest(id(3), { base: { f: 5000 }, c: { tuc: young('tucnak', 'nest') } });
        assert.equal(house(id(3), 'sycek'), 'f');
        assert.equal(house(id(3), 'tucnak'), 't', 'ledová kra je volná');
        // Koupené mládě, které aplikace ještě nepřevzala, drží svůj domov (a jen ten). Prodávající má raptora na pravěké mýtině
        nest(id(5), { base: { f: 100 }, c: { rap: young('raptor', 'pravek') } });
        nest(id(4), { base: { f: 5000 }, c: {} });
        const offered = as(id(5), `select nest_market_offer('raptor-1', 'mlady', 'rap', null, ${lit({ f: 100 })}, 'super', 'fixed', null);`);
        assert.equal(offered.status, 0, offered.stderr);
        const mid = q(`select id from nest_market where offer_key = 'raptor-1'`);
        const bought = as(id(4), `select nest_market_buy('${mid}')`);
        assert.equal(bought.status, 0, bought.stderr);
        assert.equal(q(`select status from nest_market where id = '${mid}'`), 'sold');
        assert.equal(house(id(4), 'pterodaktyl'), 'f', 'pravěká mýtina je pro koupeného raptora');
        assert.equal(house(id(4), 'raptor'), 'f');
        assert.equal(house(id(4), 'sycek'), 't', 'hnízdo zůstává volné');
        assert.equal(house(id(4), 'axolotl'), 't');
        // Druhého raptora kupující nekoupí, dokud je mýtina obsazená
        nest(id(5), { base: { f: 100 }, c: { rap2: young('raptor', 'pravek', { name: 'Drápek' }) } });
        assert.equal(as(id(5), `select nest_market_offer('raptor-2', 'mlady', 'rap2', null, ${lit({ f: 100 })}, 'super', 'fixed', null);`).status, 0);
        const mid2 = q(`select id from nest_market where offer_key = 'raptor-2'`);
        assert.match(as(id(4), `select nest_market_buy('${mid2}')`).stderr, /Mladý tvor potřebuje volné/);
        // Převzetí (burzak|) koupeného raptora: teď bydlí na mýtině, takže je pořád obsazená
        nest(id(4), { base: { f: 5000 }, c: { rap: young('raptor', 'pravek') }, g: { [`burzak|${mid}`]: { d: '2026-12-21' } } });
        assert.equal(house(id(4), 'raptor'), 'f');
        // Raptor vyrostl a odešel do lesa: mýtina je volná
        nest(id(4), { base: { f: 5000 }, c: { rap: young('raptor', 'forest', { adult: '2026-12-21' }) }, g: { [`burzak|${mid}`]: { d: '2026-12-21' } } });
        assert.equal(house(id(4), 'raptor'), 't');
    });
});
