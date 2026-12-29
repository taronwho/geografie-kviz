// Upozornění z Hnízda (PostgreSQL 16, schéma 62, docs/sovicka/38-upozorneni.md): data problémů state.up spočítá aplikace (nest.js withAlerts)
// a uloží přes bonus_progress_save; nest_push_items z nich v pražský den pošle „<jméno> je nemocná/ý“ nebo „<jméno> brzy odejde“
// (vejce: rýma a vychladnutí) přes push_due a push_mark (druh 'nest', klíč nest:druh:hráč:den, odkaz ./?hnizdo=1). Předvolba
// profiles.push_hnizdo, jedno upozornění denně (odlet má přednost), hodinový limit, cizí vstup (jméno, druh, rod, tvar dat), práva a index.
// Čas se simuluje nastavením mudrlant.test_today a mudrlant.test_hour. Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Nest = require('../nest.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_nest_up_${process.pid}`;
const psql = (db, sql, file) => spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])], { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const denied = (r, message) => { assert.notEqual(r.status, 0, message || 'mělo selhat'); return r.stderr; };
const last = (r) => r.stdout.trim().split('\n').pop();
const as = (uid, sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false); ${sql}`);
const asAnon = (day, hour, sql) => psql(dbName, `set mudrlant.test_today = '${day}'; set mudrlant.test_hour = '${hour}'; set role anon; ${sql}`);
const lit = (data) => `'${JSON.stringify(data).replace(/'/g, "''")}'::jsonb`;
// Uložení dokumentu do účtu jako hráč (stejně jako bonus-sync přes bonus_progress_save, verze řádku podle toho, co je v účtu)
const save = (uid, data) => {
    const rev = q(`select coalesce((select rev from bonus_progress where user_id = '${uid}'), 0)`);
    assert.notEqual(last(ok(as(uid, `select coalesce(bonus_progress_save(${lit(data)}, ${rev})::text, 'null');`))), 'null');
};

const SECRET = 'tajne-heslo-pro-cron-1234567890';
const P256DH = 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM';
const AUTH = 'tBHItJI5svbpez7KI4CCXg';
const endpointOf = (n) => `https://push.example.com/nest/${n}`;
const dueRows = (day, hour = 9) => {
    const r = ok(asAnon(day, hour, `select user_id || '|' || endpoint || '|' || kind || '|' || title || '|' || body || '|' || url || '|' || dedupe_key from push_due('${SECRET}');`));
    const text = r.stdout.trim();
    return text ? text.split('\n').filter(line => line.includes('|')).map(line => { const [user, endpoint, kind, title, body, url, key] = line.split('|'); return { user, endpoint, kind, title, body, url, key }; }) : [];
};
const nestRows = (day, hour) => dueRows(day, hour).filter(row => row.kind === 'nest');
const mark = (keys) => ok(asAnon('2026-11-09', 9, `select push_mark('${SECRET}', array[${keys.map(k => `'${k}'`).join(',')}]::text[], '{}'::text[], '{}'::text[], '{}'::text[]);`));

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

// Data z aplikace: mládě Pírko vylíhnuté 8. 11. (bez další péče nemoc 13. 11., odlet hrozí 21. 11.) a vejce přijaté 1. 11. (od 14. 12. 2026
// neonemocní, jen bez tepla 14. 11. vychladne)
const D0 = '2026-11-01';
const at = (n) => Nest.addDays(D0, n);
const give = (state, items, key, day) => { const s = JSON.parse(JSON.stringify(state)); s.g[key] = { d: day, i: items }; return s; };
const fresh = () => Nest.acceptOffer(Nest.emptyState('dev1'), D0, 1).state;
const hatched = () => {
    let s = fresh();
    for (let i = 0; i < 7; i++) s = Nest.care(give(s, { decka: 1 }, `t|${i}`, at(i)), at(i), 'teplo', 'decka', 10).state;
    // Pevný druh ze stromu: náhodný pták ze země by se po vylíhnutí přestěhoval do Tajemného hnízda (oddíl 164)
    s.c[Nest.nestId(s)].sp = 'sycek';
    return Nest.hatch(s, at(7), 'Pírko', 20).state;
};
const docOf = (hnizdo) => ({ v: 1, hnizdo: Nest.forAccount(hnizdo) });

test('SQL: upozornění z Hnízda (nest_push_items, push_due, push_mark, push_hnizdo)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(bootstrap);
    const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');
    for (let run = 0; run < 2; run++) { const r = psql(dbName, '', schema); assert.equal(r.status, 0, `schema.sql běh ${run + 1}: ${r.stderr}`); }
    q(Array.from({ length: 8 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    q(`insert into app_secrets (name, value) values ('push_cron', '${SECRET}')`);
    for (let n = 1; n <= 7; n++) ok(as(id(n), `select push_subscribe('${endpointOf(n)}', '${P256DH}', '${AUTH}');`));
    const owl = Nest.withAlerts(hatched(), at(7));
    const egg = Nest.withAlerts(fresh(), D0);
    const g = owl.up[0].g;
    const sickTitle = `Pírko je ${g === 'm' ? 'nemocný' : 'nemocná'}`;

    await t.test('verze 62, sloupec push_hnizdo (výchozí zapnuto) a hráč mění jen svůj', () => {
        assert.ok(Number(q('select schema_version()')) >= 62, 'schéma 62 nebo novější');
        assert.equal(/const REQUIRED_SCHEMA = (\d+);/.exec(fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'))[1], q('select schema_version()'));
        assert.equal(q(`select push_hnizdo from profiles where id = '${id(1)}'`), 't');
        ok(as(id(3), `update profiles set push_hnizdo = false where id = '${id(3)}';`));
        assert.equal(q(`select push_hnizdo from profiles where id = '${id(3)}'`), 'f');
        assert.equal(last(ok(as(id(1), `with u as (update profiles set push_hnizdo = false where id = '${id(2)}' returning 1) select count(*) from u;`))), '0', 'cizí předvolba se nezmění');
        assert.equal(q(`select push_hnizdo from profiles where id = '${id(2)}'`), 't');
    });

    await t.test('mládě: v den nemoci a v den hrozícího odletu jedno upozornění, jinak nic; po odeslání se neopakuje', () => {
        save(id(1), docOf(owl));
        assert.deepEqual(nestRows(at(11)), [], 'den předtím nic');
        const sick = nestRows(at(12));
        assert.deepEqual(sick, [{ user: id(1), endpoint: endpointOf(1), kind: 'nest', title: sickTitle, body: 'V Hnízdě uvidíš, který lék pomůže.', url: './?hnizdo=1', key: `nest:sick:${id(1)}:${at(12)}` }]);
        mark([sick[0].key]);
        assert.equal(q(`select kind || '|' || user_id from push_sent where dedupe_key = '${sick[0].key}'`), `nest|${id(1)}`, 'push_mark pozná druh a hráče');
        assert.deepEqual(nestRows(at(12)), [], 'odeslané se neopakuje');
        assert.deepEqual(nestRows(at(20)), [], 'hodinový limit druhu běží podle skutečného času');
        q(`update push_sent set sent_at = now() - interval '2 hours' where kind = 'nest'`);
        const away = nestRows(at(20));
        assert.equal(away.length, 1);
        assert.equal(away[0].title, 'Pírko brzy odejde');
        assert.equal(away[0].body, `Postarej se o ${g === 'm' ? 'něj' : 'ni'} dnes, ať v Hnízdě zůstane.`);
        assert.equal(away[0].key, `nest:away:${id(1)}:${at(20)}`);
    });

    await t.test('péče posune data: po novém uložení původní den nic nepošle', () => {
        save(id(1), docOf(Nest.withAlerts(owl, at(7)))); // beze změny: pořád stejné dny
        assert.equal(nestRows(at(20)).length, 1);
        let s = give(owl, { brouci: 1, koupel: 1, lampicka: 1 }, 'péče', at(9));
        for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) s = Nest.care(s, at(9), need, item, 30).state;
        save(id(1), docOf(Nest.withAlerts(s, at(9))));
        assert.deepEqual(nestRows(at(20)), [], 'odlet se odsunul');
        assert.equal(nestRows(at(22))[0].title, 'Pírko brzy odejde');
        // Bez problému (pole up chybí) nic
        save(id(1), docOf(Nest.withAlerts(Nest.devEmpty(s, at(9), 31).state, at(9))));
        assert.deepEqual(nestRows(at(22)), []);
    });

    await t.test('vejce: jen vychladnutí, bez jména (rýmu vejce od 14. 12. 2026 nedostane)', () => {
        save(id(2), docOf(egg));
        assert.deepEqual(nestRows(at(5)), [], 'vejce neonemocní');
        const away = nestRows(at(13));
        assert.deepEqual(away.map(row => [row.user, row.title, row.body]), [[id(2), 'Vejce v Hnízdě brzy vychladne', 'Zahřej ho dnes dečkou, jinak vychladne.']]);
    });

    await t.test('předvolba push_hnizdo, bez odběru nic a hodinový limit druhu', () => {
        save(id(3), docOf(egg));
        assert.deepEqual(nestRows(at(13)).filter(row => row.user === id(3)), [], 'vypnuté upozornění z Hnízda');
        ok(as(id(3), `update profiles set push_hnizdo = true where id = '${id(3)}';`));
        assert.equal(nestRows(at(13)).filter(row => row.user === id(3)).length, 1);
        // Hráč bez odběru (zařízení) nic nedostane
        save(id(8), docOf(egg));
        assert.deepEqual(nestRows(at(13)).filter(row => row.user === id(8)), []);
        // Jiné upozornění z Hnízda odeslané před chvílí: další až po hodině
        mark([`nest:away:${id(3)}:${at(12)}`]);
        assert.deepEqual(nestRows(at(13)).filter(row => row.user === id(3)), [], 'hodinový limit');
        q(`update push_sent set sent_at = now() - interval '2 hours' where dedupe_key = 'nest:away:${id(3)}:${at(12)}'`);
        assert.equal(nestRows(at(13)).filter(row => row.user === id(3)).length, 1);
    });

    await t.test('cizí vstup: jedno upozornění denně (odlet má přednost), jméno se značkami nebo dlouhé se nepoužije, špatný tvar se ignoruje', () => {
        const day = '2026-12-01';
        save(id(4), { hnizdo: { up: [{ d: day, k: 'sick', n: 'Ťuk', g: 'f' }, { d: day, k: 'away', n: 'Ťuk', g: 'f' }] } });
        assert.deepEqual(nestRows(day).filter(row => row.user === id(4)).map(row => row.title), ['Ťuk brzy odejde']);
        save(id(4), { hnizdo: { up: [{ d: day, k: 'sick', n: '<b>Zlo</b>', g: 'm' }] } });
        assert.deepEqual(nestRows(day).filter(row => row.user === id(4)).map(row => [row.title, row.body]), [['Mládě v Hnízdě je nemocné', 'V Hnízdě uvidíš, který lék pomůže.']]);
        save(id(4), { hnizdo: { up: [{ d: day, k: 'away', n: 'Opravdu dlouhé jméno tvora', g: 'f' }] } });
        assert.deepEqual(nestRows(day).filter(row => row.user === id(4)).map(row => [row.title, row.body]), [['Mládě v Hnízdě brzy odejde', 'Postarej se o něj dnes, ať v Hnízdě zůstane.']]);
        save(id(4), { hnizdo: { up: [{ d: day, k: 'away', n: 'Bez\ttabulátoru', g: 'f' }] } });
        assert.equal(nestRows(day).filter(row => row.user === id(4))[0].title, 'Mládě v Hnízdě brzy odejde');
        for (const up of [[{ d: day, k: 'jinak', n: 'X', g: 'f' }], [{ d: day, k: 'sick', n: 'X', g: 'z' }], [{ d: '2026-12-02', k: 'sick', n: 'X', g: 'f' }], [day], 'text', { d: day }, 5]) {
            save(id(4), { hnizdo: { up } });
            assert.deepEqual(nestRows(day).filter(row => row.user === id(4)), [], JSON.stringify(up));
        }
        save(id(4), { hnizdo: 'nic' });
        assert.deepEqual(nestRows(day).filter(row => row.user === id(4)), []);
    });

    await t.test('práva: nest_push_items a nest_push_name jen pro server, data čte jen vlastník; index na data problémů', () => {
        denied(as(id(1), `select * from nest_push_items();`), 'hráč nevolá');
        denied(psql(dbName, `set role anon; select * from nest_push_items();`), 'anon nevolá');
        denied(as(id(1), `select nest_push_name('x');`), 'hráč nevolá');
        denied(psql(dbName, 'set role anon; select * from push_pending();'), 'push_pending jen pro server');
        assert.equal(last(ok(as(id(2), `select count(*) from bonus_progress where user_id = '${id(1)}';`))), '0', 'cizí data problémů hráč nevidí');
        const plan = q(`set enable_seqscan = off; explain select 1 from bonus_progress b where (b.data -> 'hnizdo' -> 'up') @> jsonb_build_array(jsonb_build_object('d', '2026-12-01'));`);
        assert.match(plan, /bonus_progress_nest_up_idx/);
        // Funkce se v push_pending opravdu volá a push_mark zná klíč nest:
        assert.match(q(`select pg_get_functiondef('public.push_pending()'::regprocedure)`), /from public\.nest_push_items\(\) c/);
        assert.match(q(`select pg_get_functiondef('public.push_mark(text, text[], text[], text[], text[])'::regprocedure)`), /when 'nest' then 'nest'/);
    });
});
