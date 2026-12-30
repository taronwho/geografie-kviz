// Upozornění na dárek v Hnízdě (PostgreSQL 16, schéma 63, docs/sovicka/34b-mudrlant.md): nest_gift_push_items pošle hráči
// s nevyzvednutými dárky (od Mudrlanta nest_admin_grants i od kamaráda nest_gifts, posledních 3 dní) jedno upozornění „Máš dárek
// v Hnízdě“ přes push_due a push_mark (druh 'gift', klíč gift:new:hráč:id nejnovějšího dárku, odkaz ./?hnizdo=dary). Více dárků
// naráz jedno upozornění, nový dárek nové (po hodinovém limitu), přijatý ani starý nic, předvolba profiles.push_hnizdo, práva.
// Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_darky_push_${process.pid}`;
const psql = (db, sql, file) => spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])], { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const gid = (n) => `00000000-0000-0000-0001-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const last = (r) => r.stdout.trim().split('\n').pop();
const as = (uid, sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false); ${sql}`);
const asAnon = (sql) => psql(dbName, `set mudrlant.test_hour = '10'; set role anon; ${sql}`);

const SECRET = 'tajne-heslo-pro-cron-1234567890';
const P256DH = 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM';
const AUTH = 'tBHItJI5svbpez7KI4CCXg';
const endpointOf = (n) => `https://push.example.com/dar/${n}`;
const giftRows = () => {
    const r = ok(asAnon(`select user_id || '|' || endpoint || '|' || kind || '|' || title || '|' || body || '|' || url || '|' || dedupe_key from push_due('${SECRET}');`));
    const text = r.stdout.trim();
    return (text ? text.split('\n').filter(line => line.includes('|')) : []).map(line => { const [user, endpoint, kind, title, body, url, key] = line.split('|'); return { user, endpoint, kind, title, body, url, key }; })
        .filter(row => row.kind === 'gift');
};
const mark = (keys) => ok(asAnon(`select push_mark('${SECRET}', array[${keys.map(k => `'${k}'`).join(',')}]::text[], '{}'::text[], '{}'::text[], '{}'::text[]);`));
const EGG = `'{"v": 1, "c": {"eg": {"s": "ovalne-hladke", "c": "kremova"}}}'::jsonb`;
// Dárek od Mudrlanta (n = číslo dárku, ago = před kolika minutami)
const grant = (n, to, ago = 0, status = 'sent') => q(`insert into nest_admin_grants (id, admin_id, to_id, creature_id, kind, payload, status, created_at, done_at)
    values ('${gid(n)}', '${id(9)}', '${to}', 'mudrlant-${n}', 'egg', ${EGG}, '${status}', now() - interval '${ago} minutes', ${status === 'sent' ? 'null' : 'now()'})`);
// Dárek od kamaráda
const gift = (n, from, to, ago = 0, status = 'sent') => q(`insert into nest_gifts (id, from_id, to_id, gift_key, creature_id, kind, payload, status, created_at)
    values ('${gid(n)}', '${from}', '${to}', 'dar-${n}', 'vejce-${n}', 'egg', ${EGG}, '${status}', now() - interval '${ago} minutes')`);

const bootstrap = `
do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
${require('./sql-jmena.js')}
create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated, public;`;

test('SQL: upozornění na dárek v Hnízdě (nest_gift_push_items, push_due, push_mark)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(bootstrap);
    const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');
    for (let run = 0; run < 2; run++) { const r = psql(dbName, '', schema); assert.equal(r.status, 0, `schema.sql běh ${run + 1}: ${r.stderr}`); }
    q(Array.from({ length: 9 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    q(`insert into app_secrets (name, value) values ('push_cron', '${SECRET}')`);
    for (let n = 1; n <= 6; n++) ok(as(id(n), `select push_subscribe('${endpointOf(n)}', '${P256DH}', '${AUTH}');`));

    await t.test('verze aspoň 63 a stejná v app.js', () => {
        assert.ok(Number(q('select schema_version()')) >= 63);
        assert.equal(/const REQUIRED_SCHEMA = (\d+);/.exec(fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'))[1], q('select schema_version()'));
    });

    await t.test('dárek od Mudrlanta: jedno upozornění s odkazem na dárky, po odeslání se neopakuje', () => {
        assert.deepEqual(giftRows(), [], 'bez dárků nic');
        grant(1, id(1), 5);
        const rows = giftRows();
        assert.deepEqual(rows, [{ user: id(1), endpoint: endpointOf(1), kind: 'gift', title: 'Máš dárek v Hnízdě', body: 'Od: Mudrlant. Přijmeš ho v Burze mezi dárky.', url: './?hnizdo=dary', key: `gift:new:${id(1)}:${gid(1)}` }]);
        mark([rows[0].key]);
        assert.equal(q(`select kind || '|' || user_id from push_sent where dedupe_key = '${rows[0].key}'`), `gift|${id(1)}`, 'push_mark pozná druh a hráče');
        assert.deepEqual(giftRows(), [], 'odeslané se neopakuje');
    });

    await t.test('víc dárků naráz jedním upozorněním, nejnovější odesílatel v textu', () => {
        grant(2, id(2), 30);
        gift(3, id(3), id(2), 10);
        const rows = giftRows();
        assert.deepEqual(rows.map(r => [r.user, r.title, r.body, r.key]), [[id(2), 'Máš 2 dárky v Hnízdě', 'Čekají v Burze mezi dárky. Nejnovější od: Hráč 3.', `gift:new:${id(2)}:${gid(3)}`]]);
        for (let n = 4; n <= 6; n++) gift(n, id(4), id(2), 20 + n);
        assert.equal(giftRows()[0].title, 'Máš 5 dárků v Hnízdě');
    });

    await t.test('dárek od kamaráda: přezdívka odesílatele; nový dárek po odeslaném upozorní znovu až po hodinovém limitu', () => {
        gift(7, id(5), id(3), 1);
        const first = giftRows().filter(r => r.user === id(3));
        assert.deepEqual(first.map(r => [r.title, r.body]), [['Máš dárek v Hnízdě', 'Od: Hráč 5. Přijmeš ho v Burze mezi dárky.']]);
        mark([first[0].key]);
        grant(8, id(3), 0);
        assert.deepEqual(giftRows().filter(r => r.user === id(3)), [], 'hodinový limit druhu');
        q(`update push_sent set sent_at = now() - interval '2 hours' where kind = 'gift' and user_id = '${id(3)}'`);
        const again = giftRows().filter(r => r.user === id(3));
        assert.deepEqual(again.map(r => [r.title, r.body, r.key]), [['Máš 2 dárky v Hnízdě', 'Čekají v Burze mezi dárky. Nejnovější od: Mudrlant.', `gift:new:${id(3)}:${gid(8)}`]]);
    });

    await t.test('přijatý, odmítnutý, stažený a starší než 3 dny nic; předvolba push_hnizdo; bez odběru nic', () => {
        grant(9, id(4), 0, 'claimed');
        grant(10, id(4), 0, 'cancelled');
        gift(11, id(5), id(4), 0, 'declined');
        grant(12, id(4), 4 * 24 * 60);
        gift(13, id(5), id(4), 4 * 24 * 60);
        assert.deepEqual(giftRows().filter(r => r.user === id(4)), []);
        grant(14, id(5), 0);
        assert.equal(giftRows().filter(r => r.user === id(5)).length, 1);
        ok(as(id(5), `update profiles set push_hnizdo = false where id = '${id(5)}';`));
        assert.deepEqual(giftRows().filter(r => r.user === id(5)), [], 'vypnuté upozornění z Hnízda');
        grant(15, id(7), 0);
        assert.deepEqual(giftRows().filter(r => r.user === id(7)), [], 'hráč bez zařízení nic nedostane');
    });

    await t.test('práva: hráč ani anon funkci nezavolá', () => {
        assert.notEqual(as(id(1), 'select count(*) from nest_gift_push_items();').status, 0);
        assert.notEqual(asAnon('select count(*) from nest_gift_push_items();').status, 0);
        assert.equal(last(ok(psql(dbName, 'select count(*) from nest_gift_push_items();'))) > '0', true);
    });
});
