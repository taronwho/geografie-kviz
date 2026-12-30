// Sprostá slova v databázi (slova_spatne v bloku 102, docs/sovicka/99-sprosta-slova.md) nad skutečným PostgreSQL: rozhoduje stejně jako
// slova.js, přezdívka a název skupiny neprojdou, dřív uložené zůstávají a jméno tvora se jinému hráči nepošle.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const Slova = require('../slova.js');
const Nest = require('../nest.js');

const dbName = `mudrlant_slova_${process.pid}`;
const psql = (db, sql, file) => spawnSync('psql', ['-h', process.env.PGHOST || '/tmp', '-p', process.env.PGPORT || '5432', '-U', process.env.PGUSER || 'postgres', '-d', db, '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : [])],
    { input: file ? undefined : sql, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const available = psql('postgres', 'select 1').status === 0;
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const q = (sql) => ok(psql(dbName, sql));
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const lit = (value) => `$j$${JSON.stringify(value)}$j$::jsonb`;
const asUser = (uid, sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false); ${sql}`);
const last = (text) => text.split('\n').pop();
const refused = (r) => { assert.notEqual(r.status, 0); assert.match(r.stderr, /Tohle jméno použít nejde\./); };
const nameOf = (n) => q(`select display_name from profiles where id = '${id(n)}'`);
const adult = (name, extra = {}) => ({ sp: 'kalous', hatched: '2026-09-01', w: 'forest', adult: '2026-11-01', name, nameAt: 1765000000000, ...extra });
const nest = (n, c) => q(`insert into bonus_progress (user_id, data) values ('${id(n)}', ${lit({ hnizdo: { c, base: { f: 100 } } })}) on conflict (user_id) do update set data = excluded.data`);

test('SQL: sprostá slova ve jménech (blok 102)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    ok(psql('postgres', `create database ${dbName}`));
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
    ok(psql(dbName, '', schema));
    q(['Honza', 'Pica Kokot', 'Hráč tři', 'Kurva', 'Čtyřka'].map((name, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "${name}"}');`).join('\n'));

    await t.test('databáze rozhodne stejně jako aplikace: jména tvorů, slova i 20 000 náhodných složenin', () => {
        let seed = 11;
        const r = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
        const parts = ['kurv', 'kokot', 'zmrd', 'pič', 'pica', 'kund', 'čurák', 'mrd', 'jeb', 'pizd', 'srač', 'sral', 'šuk', 'chuj', 'hovn', 'prdel', 'buzer', 'cunt', 'nigg', 'ass', 'hole', 'shit', 'do', 'na', 'vy', 'za', 'Super', 'a', 'e', 'i', 'o', 'u',
            'ka', 'ek', 'ovina', 'K', 'U', 'R', 'V', 'A', '.', ' ', '-', '_', '4', '1', '0', '3', '5', '7', '@', '$', '2', '9', 'ň', 'Ž', 'Ř', 'ů', 'w', 'y', '\u0301', 'c', 'C', 'ice', 'pico', 'opi', 'Eben', 'J.', 'racek', 'Náš', '\u0445', '\u{1F989}', '\u00df', '\u0130'];
        const list = ['', 'Kapička', 'Sekunda', 'Píce', 'J. Eben', 'Náš ráček', 'k u r v a', 'KarelPica', ...Object.keys(Nest.SPECIES).flatMap(sp => Nest.namesFor(sp))];
        for (let i = 0; i < 20000; i++) list.push(Array.from({ length: 1 + r(7) }, () => parts[r(parts.length)]).join(''));
        const got = q(`select string_agg(slova_spatne(x.v)::int::text, '' order by x.o) from jsonb_array_elements_text(${lit(list)}) with ordinality x(v, o)`);
        assert.equal(got.length, list.length);
        assert.deepEqual(list.filter((text, i) => (got[i] === '1') !== Slova.bad(text)).slice(0, 5), []);
        assert.ok(got.split('1').length > 2000 && got.split('0').length > 2000);
        assert.equal(q('select slova_spatne(null)'), 'f');
    });

    await t.test('přezdívka: registrace nikdy nespadne, novou sprostou server odmítne, dřív uložená nebrání změně obrázku', () => {
        assert.equal(nameOf(1), 'Honza');
        assert.match(nameOf(2), /^Hráč/);
        assert.match(nameOf(4), /^Hráč/);
        const set = (n, name, more = '') => asUser(id(n), `update profiles set display_name = '${name}'${more} where id = '${id(n)}'`);
        refused(set(1, 'K0kot'));
        refused(set(1, 'k.u.r.v.a'));
        assert.equal(nameOf(1), 'Honza');
        ok(set(1, 'Kapička'));
        assert.equal(nameOf(1), 'Kapička');
        // Přezdívka uložená dřív (server ji změnit smí)
        q(`update profiles set display_name = 'Zmrd' where id = '${id(3)}'`);
        ok(set(3, 'Zmrd', `, color = 'rose'`));
        assert.equal(q(`select display_name || color from profiles where id = '${id(3)}'`), 'Zmrdrose');
        refused(set(3, 'Zmrdík'));
    });

    await t.test('skupina: nový název i přejmenování, změna jen ikony projde', () => {
        const uid = id(1);
        const create = (name) => asUser(uid, `select group_create('${name}', '🦉') ->> 'id'`);
        refused(create('Parta kokotů'));
        const gid = last(ok(create('Opičáci')));
        const update = (name, icon) => asUser(uid, `select group_update('${gid}', '${name}', '${icon}')`);
        refused(update('Kurvy', '🦉'));
        ok(update('Opičí král', '🏫'));
        q(`alter table groups disable trigger groups_name_check; update groups set name = 'Zmrdi' where id = '${gid}'; alter table groups enable trigger groups_name_check`);
        ok(update('Zmrdi', '🚀'));
        assert.equal(q(`select name || icon from groups where id = '${gid}'`), 'Zmrdi🚀');
    });

    await t.test('jméno tvora: Hnízdo v účtu se uloží i se starým jménem, dárek, výměna a Burza ho neponesou', () => {
        q(`insert into friendships (user_id, friend_id) values ('${id(1)}', '${id(2)}'); update friendships set status = 'accepted' where user_id = '${id(1)}' and friend_id = '${id(2)}';`);
        nest(1, { zly: adult('Kokot', { rn: 'Kurvička' }), pul: adult('Bubu', { rn: 'Zmrd' }), burza: adult('Píča', { rn: 'Píča' }) });
        nest(2, { jeho: adult('Mrdka') });
        assert.equal(q(`select data #>> '{hnizdo,c,zly,name}' from bonus_progress where user_id = '${id(1)}'`), 'Kokot');
        // Seznam tvorů kamaráda k výměně
        assert.ok(!/Kokot|Kurvi|Zmrd|Píča/.test(ok(asUser(id(2), `select nest_trade_items('${id(1)}')`))));
        ok(asUser(id(1), `select nest_trade_offer('${id(2)}', 'nabidka-1', 'zly', null)`));
        ok(asUser(id(1), `select nest_market_offer('burza-1', 'tvor', 'burza', null, '{"f": 50}'::jsonb, 'bezne', 'fixed', null)`));
        ok(asUser(id(1), `select nest_swap_offer('${id(2)}', 'vymena-1', '{"c": [{"id": "pul", "key": "k1"}]}'::jsonb, '{}'::jsonb)`));
        assert.equal(q(`select concat(payload #>> '{c,name}', payload #>> '{c,rn}', payload #>> '{c,sp}') from nest_trades`), 'kalous');
        assert.equal(q(`select concat(payload #>> '{c,name}', payload #>> '{c,rn}', payload #>> '{c,sp}') from nest_market`), 'kalous');
        assert.equal(q(`select concat(give #>> '{c,0,payload,c,name}', give #>> '{c,0,payload,c,rn}') from nest_swaps`), 'Bubu');
    });

    await t.test('aktualizace: z nabídek uložených dřív zmizí jen sprosté jméno, vývojářský přehled je vypíše', () => {
        q(`alter table nest_trades disable trigger user; alter table nest_market disable trigger user;
            update nest_trades set payload = jsonb_set(jsonb_set(payload, '{c,name}', '"Kokot"'), '{c,nameAt}', '5'); update nest_market set payload = jsonb_set(payload, '{c,rn}', '"Zmrd"');
            update nest_swaps set give = jsonb_set(jsonb_set(give, '{c,0,payload,c,rn}', '"Kurva"'), '{f}', '7');
            alter table nest_trades enable trigger user; alter table nest_market enable trigger user;`);
        const before = q(`select payload - 'c', payload -> 'c' ->> 'sp' from nest_trades`);
        ok(psql(dbName, '', path.join(__dirname, '..', 'supabase', 'aktualizace-101-na-102.sql')));
        assert.equal(q(`select concat(payload #>> '{c,name}', payload #>> '{c,nameAt}') from nest_trades`), '0');
        assert.equal(q(`select payload - 'c', payload -> 'c' ->> 'sp' from nest_trades`), before);
        assert.equal(q(`select payload #>> '{c,rn}' is null from nest_market`), 't');
        assert.equal(q(`select concat(give #>> '{c,0,payload,c,name}', give #>> '{c,0,payload,c,rn}', give ->> 'f') from nest_swaps`), 'Bubu7');
        assert.equal(nameOf(3), 'Zmrd', 'uložené přezdívky se nemění');
        assert.notEqual(asUser(id(1), 'select dev_spatna_jmena()').status, 0);
        q(`insert into dev_admins values ('${id(1)}')`);
        const list = JSON.parse(last(ok(asUser(id(1), 'select dev_spatna_jmena()'))));
        assert.deepEqual(list.prezdivky, [{ id: id(3), jmeno: 'Zmrd' }]);
        assert.deepEqual(list.skupiny.map(row => [row.jmeno, row.vlastnik]), [['Zmrdi', 'Kapička']]);
    });
});
