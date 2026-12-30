// Naplánovaný dárek od Mudrlanta v databázi (PostgreSQL 16, blok 104 v supabase/schema.sql, docs/sovicka/34b-mudrlant.md): den a čas
// v pražském čase (letní i zimní čas, přeskočená hodina), jen budoucí a nejvýš rok dopředu, do doručení o dárku hráč neví (schránka,
// přijetí, odmítnutí, upozornění na telefon, export), po doručení je to obyčejný dárek s časem doručení, stažení, přehled správce,
// limity, dny v obsahu, smazané účty, starší podoby funkce a opakovaná aktualizace. Čas v testu neběží: doručení se posune úpravou
// deliver_at. Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Nest = require('../nest.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_darek_cas_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
// Přihlášený hráč s jiným pásmem relace, než má Praha: na výsledku nezáleží
const as = (uid, sql) => psql(dbName, `set timezone = 'Pacific/Auckland'; set datestyle = 'SQL, DMY'; set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`);
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const json = (r) => JSON.parse(ok(r).stdout.trim().split('\n').pop());
const denied = (r, re) => { assert.notEqual(r.status, 0, `mělo selhat: ${r.stdout}`); if (re) assert.match(r.stderr, re); return r.stderr; };
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const str = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const prague = (options) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', ...options });
const dayOf = (at) => prague({}).format(at);
const today = dayOf(new Date());
// Pražský čas za tolik minut ve tvaru, který posílá aplikace
const inMinutes = (n) => {
    const p = Object.fromEntries(prague({ year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(Date.now() + n * 60000)).map(x => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};
const ADMIN = id(1);
const plan = (uid, to, when, kind, payload, note = null, wrap = 'vanoce') => as(uid, `select dev_nest_grant(${str(to)}, ${str(kind)}, ${lit(payload)}, ${str(note)}, ${str(wrap)}, ${str(when)});`);
const inbox = (uid) => json(as(uid, 'select nest_gift_inbox(1);')); // aplikace s vánoční scénou (blok 106)
const push = (uid) => q(`select coalesce(string_agg(title || '|' || body || '|' || dedupe_key, E'\\n'), '') from nest_gift_push_items() where user_id = '${uid}'`);
const deliver = (gid, minutes = 0) => q(`update nest_admin_grants set deliver_at = now() - interval '${minutes} minutes' where id = '${gid}'`);
const overview = () => json(as(ADMIN, 'select dev_nest_mudrlant();')).grants;
const egg = (extra = {}) => Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra', ...extra }, today).payload;

test('SQL: naplánovaný dárek od Mudrlanta (blok 104)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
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
    const supabase = (name) => path.join(__dirname, '..', 'supabase', name);
    ok(psql(dbName, '', supabase('schema.sql')));
    q(Array.from({ length: 9 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    // 1 a 9 správci, 2 až 7 hráči
    q(`insert into dev_admins (user_id) values ('${ADMIN}'), ('${id(9)}')`);

    await t.test('zadání: jen správce, platný budoucí čas nejvýš rok dopředu, špatný čas nic nepošle', () => {
        const before = q('select count(*) from nest_admin_grants');
        denied(plan(id(2), id(3), inMinutes(60), 'egg', egg()), /dev_admins/);
        denied(plan(ADMIN, id(2), inMinutes(-1), 'egg', egg()), /Vybraný den a čas už byl\. Vyber pozdější, nebo dárek pošli hned\./);
        denied(plan(ADMIN, id(2), inMinutes(0), 'egg', egg()), /už byl/);
        denied(plan(ADMIN, id(2), `${Nest.addDays(today, -400)}T10:00`, 'egg', egg()), /už byl/);
        for (const bad of ['zítra', '24. 12. 2026 18:00', '2027-02-30T10:00', '2027-01-10T24:00', '2027-01-10T18:60', '2027-01-10', '2027-01-10T18:00:00Z', '2027-01-10T18:00+05']) {
            denied(plan(ADMIN, id(2), bad, 'egg', egg()), /Vyber platný den a čas, kdy má dárek přijít\./);
        }
        denied(plan(ADMIN, id(2), `${Nest.addDays(today, 367)}T10:00`, 'egg', egg()), /nejvýš rok dopředu/);
        denied(plan(ADMIN, id(2), inMinutes(60), 'egg', { v: 1, c: { eg: { s: 'kulate' } } }), /Neznámý tvar vejce/);
        denied(plan(ADMIN, id(2), inMinutes(60), 'egg', egg(), null, 'podzim'), /Neznámý vzhled dárku/);
        assert.equal(q('select count(*) from nest_admin_grants'), before, 'nic se neposlalo');
        // Přesně rok dopředu ještě jde; za minutu taky
        const [y, m, d] = today.split('-').map(Number);
        const last = `${y + 1}-${String(m).padStart(2, '0')}-${String(m === 2 && d === 29 ? 28 : d).padStart(2, '0')}T23:59`;
        assert.equal(json(plan(ADMIN, id(7), last, 'egg', egg())).when, last);
        assert.equal(json(plan(ADMIN, id(7), inMinutes(2), 'egg', egg())).planned, true);
        q(`delete from nest_admin_grants where to_id = '${id(7)}'`);
    });

    await t.test('čas je pražský: letní i zimní čas, přeskočená hodina se odmítne, opakovaná platí podruhé', () => {
        const utc = (g) => q(`select to_char(deliver_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from nest_admin_grants where id = '${g.id}'`);
        const lastSunday = (month) => {
            for (let y = Number(today.slice(0, 4)); ; y++) {
                const end = new Date(Date.UTC(y, month, 31));
                const day = Nest.addDays(`${y}-${String(month + 1).padStart(2, '0')}-31`, -end.getUTCDay());
                if (day > today) return day;
            }
        };
        const spring = lastSunday(2);
        const autumn = lastSunday(9);
        assert.equal(utc(json(plan(ADMIN, id(7), `${spring}T01:59`, 'egg', egg()))), `${spring} 00:59`, 'ještě zimní čas');
        denied(plan(ADMIN, id(7), `${spring}T02:30`, 'egg', egg()), /přechází na letní čas/);
        const g = json(plan(ADMIN, id(7), `${spring}T03:00`, 'egg', egg()));
        assert.deepEqual([utc(g), g.when], [`${spring} 01:00`, `${spring}T03:00`]);
        const o = json(plan(ADMIN, id(7), `${autumn}T02:30`, 'egg', egg()));
        assert.deepEqual([utc(o), o.when], [`${autumn} 01:30`, `${autumn}T02:30`]);
        assert.equal(utc(json(plan(ADMIN, id(7), `${autumn}T18:00`, 'egg', egg()))), `${autumn} 17:00`);
        q(`delete from nest_admin_grants where to_id = '${id(7)}'`);
    });

    await t.test('do času doručení o něm hráč neví: schránka, přijetí, odmítnutí, upozornění ani export', () => {
        const when = inMinutes(3 * 24 * 60);
        const g = json(plan(ADMIN, id(2), when, 'egg', egg(), 'Veselé Vánoce'));
        assert.deepEqual([g.planned, g.when, g.wrap, g.note, g.to, g.status], [true, when, 'vanoce', 'Veselé Vánoce', 'Hráč 2', 'sent']);
        assert.deepEqual(inbox(id(2)).in, []);
        assert.equal(push(id(2)), '');
        // Stejná chyba jako u dárku, který neexistuje
        for (const fn of ['nest_gift_claim', 'nest_gift_decline']) {
            const line = (r) => denied(r).split('\n').find(x => x.startsWith('ERROR'));
            assert.equal(line(as(id(2), `select ${fn}('${g.id}')`)), line(as(id(2), `select ${fn}('${id(77)}')`)), fn);
        }
        assert.equal(q(`select status from nest_admin_grants where id = '${g.id}'`), 'sent');
        const data = json(as(id(2), 'select export_my_data()'));
        assert.deepEqual(data.hnizdo_od_mudrlanta, []);
        assert.ok(!JSON.stringify(data).includes(g.id));
        // Tabulku ani pomocné funkce hráč nečte
        denied(as(id(2), 'select * from nest_admin_grants'), /permission denied/);
        for (const fn of ['nest_admin_grant_here(null)', 'nest_admin_grant_plan(null)', "nest_admin_days_on('{}', 1)"]) denied(as(id(2), `select ${fn}`), /permission denied/);

        // Čas doručení: obyčejný dárek, created_at je čas doručení a o plánování nic
        q(`update nest_admin_grants set created_at = now() - interval '5 days' where id = '${g.id}'`);
        deliver(g.id, 1);
        const at = q(`select to_json(deliver_at)::text from nest_admin_grants where id = '${g.id}'`);
        const rows = inbox(id(2)).in;
        assert.deepEqual(rows.map(r => [r.id, r.from, r.system, r.note, r.wrap]), [[g.id, 'Mudrlant', true, 'Veselé Vánoce', 'vanoce']]);
        assert.equal(Date.parse(rows[0].created_at), Date.parse(JSON.parse(at)));
        assert.equal(push(id(2)), `Máš dárek v Hnízdě|Od: Mudrlant. Přijmeš ho v Burze mezi dárky.|gift:new:${id(2)}:${g.id}`, '3 dny upozornění běží od doručení, ne od zadání');
        const out = json(as(id(2), 'select export_my_data()')).hnizdo_od_mudrlanta;
        assert.deepEqual([out.length, Date.parse(out[0].created_at), 'admin_id' in out[0]], [1, Date.parse(JSON.parse(at)), false]);
        const claimed = json(as(id(2), `select nest_gift_claim('${g.id}')`));
        assert.equal(claimed.status, 'claimed');
        assert.deepEqual(inbox(id(2)).got.map(r => r.id), [g.id]);
        for (const row of [rows[0], out[0], claimed, inbox(id(2)).got[0]]) for (const key of ['deliver_at', 'planned', 'when']) assert.ok(!(key in row), `hráč nevidí ${key}`);
        assert.equal(json(as(id(2), `select nest_gift_claim('${g.id}')`)).status, 'claimed', 'podruhé týž výsledek');
    });

    await t.test('pořadí a nejnovější dárek podle doručení, starší než 3 dny po doručení už neupozorní', () => {
        const soon = json(plan(ADMIN, id(3), inMinutes(60), 'egg', egg(), 'Naplánovaný'));
        const now = json(as(ADMIN, `select dev_nest_grant(${str(id(3))}, 'egg', ${lit(egg())}, 'Hned', 'mudrlant');`));
        q(`update nest_admin_grants set created_at = now() - interval '2 hours' where id in ('${soon.id}', '${now.id}')`);
        assert.match(push(id(3)), new RegExp(`^Máš dárek v Hnízdě.*:${now.id}$`));
        deliver(soon.id, 5);
        assert.deepEqual(inbox(id(3)).in.map(r => r.note), ['Hned', 'Naplánovaný']);
        assert.match(push(id(3)), new RegExp(`^Máš 2 dárky v Hnízdě.*:${soon.id}$`));
        deliver(soon.id, 4 * 24 * 60);
        assert.match(push(id(3)), new RegExp(`^Máš dárek v Hnízdě.*:${now.id}$`));
        q(`delete from nest_admin_grants where to_id = '${id(3)}'`);
    });

    await t.test('dny v obsahu jdou s doručením: vejce, mladý tvor s kartou i vejce v balíčku nejsou starší', () => {
        const day = Nest.addDays(today, 20);
        const when = `${day}T18:00`;
        const e = json(plan(ADMIN, id(4), when, 'egg', egg({ sp: 'kalous', ac: 'mesicni', dk: 'zlato' })));
        assert.deepEqual([e.payload.c.got, e.payload.c.hatched, e.payload.c.col, e.payload.c.dk], [day, '', 'mesicni', 'zlato']);
        const y = json(plan(ADMIN, id(4), when, 'mlady', Nest.mudrlantBuild({ kind: 'mlady', sp: 'sycek', phase: 2, card: 'list', name: 'Jiskra' }, today).payload));
        assert.deepEqual([y.payload.c.got, y.payload.c.hatched, y.payload.c.kr.s, y.payload.c.name], [day, day, { list: day }, 'Jiskra']);
        // Starší dny si drží odstup ode dne zadání, neplatný den ani jméno se nemění
        const old = { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'sycek', got: Nest.addDays(today, -20), hatched: Nest.addDays(today, -10), gn: 10, grown: [Nest.addDays(today, -1), today] } };
        const o = json(plan(ADMIN, id(4), when, 'mlady', old));
        assert.deepEqual([o.payload.c.got, o.payload.c.hatched, o.payload.c.grown], [today, Nest.addDays(today, 10), [Nest.addDays(day, -1), day]]);
        const box = Nest.boxBuild({ f: 5, e: [egg({ sp: 'kalous' }).c, egg().c], k: [{ sp: 'sycek', s: 'list' }] }).payload;
        const b = json(plan(ADMIN, id(4), when, 'balicek', box));
        assert.deepEqual(b.payload.b.e.map(c => c.got), [day, day]);
        assert.deepEqual([b.payload.v, b.payload.b.f, b.payload.b.k], [2, 5, box.b.k]);
        assert.equal(q(`select nest_admin_days_on('{"a": "2026-13-45", "b": "2026-12-31 x", "c": ["2026-12-30", "2026-12-31"]}', 1)`), '{"a": "2026-13-45", "b": "2026-12-31 x", "c": ["2026-12-31", "2027-01-01"]}');
        // Týž den: nic se neposouvá
        const same = inMinutes(5);
        if (same.slice(0, 10) === today) assert.equal(json(plan(ADMIN, id(4), same, 'egg', egg())).payload.c.got, today);
        // Aplikace dárek v den doručení přijme: vejce získané i uložené v den přijetí, mladý bez hladu
        let s = Nest.parse({ v: Nest.VERSION, seed: 'cas', start: today, offer: { n: 0, next: '' }, c: {}, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dcas', play: { d: '', n: 0 } });
        const row = (g) => ({ ...g, system: true });
        let r = Nest.giftRowIn(s, row(e), day);
        assert.ok(r.ok, r.reason);
        assert.deepEqual([r.state.c[r.id].got, r.state.c[r.id].st, r.state.c[r.id].dr], [day, day, day]);
        r = Nest.giftRowIn(r.state, row(y), day);
        assert.ok(r.ok, r.reason);
        assert.deepEqual([r.state.c[r.id].got, r.state.c[r.id].hatched], [day, day]);
        assert.ok(Nest.giftRowIn(r.state, row(b), day).ok);
        q(`delete from nest_admin_grants where to_id = '${id(4)}'`);
    });

    await t.test('stažení: před doručením dárek pro hráče nikdy nebyl, po doručení jako dřív; přijatý stáhnout nejde', () => {
        const g = json(plan(ADMIN, id(5), inMinutes(60), 'egg', egg()));
        assert.equal(json(as(id(9), `select dev_nest_grant_cancel('${g.id}')`)).status, 'cancelled', 'stáhne ho i druhý správce');
        assert.equal(json(as(ADMIN, `select dev_nest_grant_cancel('${g.id}')`)).status, 'cancelled', 'podruhé týž výsledek');
        q(`update nest_admin_grants set done_at = now() - interval '2 hours', deliver_at = now() - interval '1 hour' where id = '${g.id}'`);
        assert.deepEqual([inbox(id(5)).in, push(id(5)), json(as(id(5), 'select export_my_data()')).hnizdo_od_mudrlanta], [[], '', []]);
        denied(as(id(5), `select nest_gift_claim('${g.id}')`), /Dárek neexistuje/);
        denied(as(id(5), `select nest_gift_decline('${g.id}')`), /Dárek neexistuje/);
        const late = json(plan(ADMIN, id(5), inMinutes(60), 'egg', egg()));
        deliver(late.id, 1);
        assert.equal(inbox(id(5)).in.length, 1);
        json(as(ADMIN, `select dev_nest_grant_cancel('${late.id}')`));
        denied(as(id(5), `select nest_gift_claim('${late.id}')`), /vzal zpět/);
        assert.equal(json(as(id(5), 'select export_my_data()')).hnizdo_od_mudrlanta.length, 1);
        const taken = json(plan(ADMIN, id(5), inMinutes(60), 'egg', egg()));
        deliver(taken.id);
        json(as(id(5), `select nest_gift_claim('${taken.id}')`));
        denied(as(ADMIN, `select dev_nest_grant_cancel('${taken.id}')`), /vyřízený/);
        q('delete from nest_admin_grants');
    });

    await t.test('přehled správce: naplánované nahoře podle nejbližšího doručení, ostatní od nejnovějšího', () => {
        const far = json(plan(ADMIN, id(5), inMinutes(48 * 60), 'egg', egg(), 'za dva dny'));
        const near = json(plan(id(9), id(6), inMinutes(30), 'egg', egg(), 'za chvíli'));
        const came = json(plan(ADMIN, id(5), inMinutes(60), 'egg', egg(), 'přišel'));
        const now = json(as(ADMIN, `select dev_nest_grant(${str(id(5))}, 'egg', ${lit(egg())}, 'hned', 'mudrlant');`));
        const gone = json(plan(ADMIN, id(5), inMinutes(24 * 60), 'egg', egg(), 'stažený'));
        json(as(ADMIN, `select dev_nest_grant_cancel('${gone.id}')`));
        q(`update nest_admin_grants set created_at = now() - interval '3 days' where id = '${near.id}'`);
        q(`update nest_admin_grants set created_at = now() - interval '10 minutes' where id = '${now.id}'`);
        q(`update nest_admin_grants set created_at = now() - interval '2 hours' where id = '${gone.id}'`);
        deliver(came.id, 1);
        const rows = overview();
        assert.deepEqual(rows.map(r => [r.note, r.planned, r.status, r.admin]), [['za chvíli', true, 'sent', 'Hráč 9'], ['za dva dny', true, 'sent', 'Hráč 1'],
            ['přišel', false, 'sent', 'Hráč 1'], ['hned', false, 'sent', 'Hráč 1'], ['stažený', false, 'cancelled', 'Hráč 1']]);
        assert.deepEqual([rows[0].when, rows[1].when, rows[3].when], [near.when, far.when, null]);
        // Naplánovaný je v přehledu vždy, i když je po něm přes 100 jiných dárků
        q(`insert into nest_admin_grants (admin_id, to_id, creature_id, kind, payload, created_at) select null, '${id(6)}', 'mudrlant-z' || n, 'egg', ${lit(egg())}, now() from generate_series(1, 120) n`);
        assert.deepEqual([overview().length, overview()[0].note, overview()[1].note], [102, 'za chvíli', 'za dva dny']);
        q('delete from nest_admin_grants');
    });

    await t.test('limity počítají i naplánované podle dne zadání', () => {
        q(`insert into nest_admin_grants (admin_id, to_id, creature_id, kind, payload, deliver_at) select '${ADMIN}', '${id(6)}', 'mudrlant-p' || n, 'egg', ${lit(egg())}, now() + interval '9 days' from generate_series(1, 50) n`);
        denied(plan(ADMIN, id(5), inMinutes(60), 'egg', egg()), /50 dárků/);
        denied(plan(id(9), id(6), inMinutes(60), 'egg', egg()), /50 nevyzvednutých/);
        assert.equal(json(as(ADMIN, 'select dev_nest_mudrlant();')).today_grants, 50);
        q('delete from nest_admin_grants');
    });

    await t.test('starší podoby funkce i prázdný čas posílají hned', () => {
        for (const call of [`dev_nest_grant(${str(id(5))}, 'egg', ${lit(egg())}, null)`, `dev_nest_grant(${str(id(5))}, 'egg', ${lit(egg())}, null, 'vanoce')`,
            `dev_nest_grant(${str(id(5))}, 'egg', ${lit(egg())}, null, 'vanoce', null)`, `dev_nest_grant(${str(id(5))}, 'egg', ${lit(egg())}, null, 'vanoce', ' ')`]) json(as(ADMIN, `select ${call};`));
        assert.equal(inbox(id(5)).in.length, 4);
        assert.equal(q('select count(*) from nest_admin_grants where deliver_at is not null'), '0');
        // PostgREST vybírá podobu podle názvů parametrů: šest pojmenovaných jen jednou
        assert.equal(json(as(ADMIN, `select dev_nest_grant(p_to => ${str(id(5))}, p_kind => 'egg', p_payload => ${lit(egg())}, p_note => '', p_wrap => 'mudrlant', p_when => ${str(inMinutes(60))});`)).planned, true);
        q('delete from nest_admin_grants');
    });

    await t.test('smazaný účet: dárek pro smazaného hráče zmizí, dárek od smazaného správce přijde', () => {
        json(plan(id(9), id(8), inMinutes(60), 'egg', egg()));
        const g = json(plan(id(9), id(5), inMinutes(60), 'egg', egg()));
        q(`delete from auth.users where id = '${id(8)}'`);
        assert.deepEqual(overview().map(r => r.id), [g.id]);
        q(`delete from auth.users where id = '${id(9)}'`);
        assert.equal(overview()[0].admin, null);
        deliver(g.id);
        assert.deepEqual(inbox(id(5)).in.map(r => r.id), [g.id]);
        q('delete from nest_admin_grants');
    });

    await t.test('schéma i aktualizace jdou spustit znovu, naplánovaný dárek zůstane', () => {
        const g = json(plan(ADMIN, id(5), inMinutes(60), 'egg', egg()));
        const row = () => q(`select to_jsonb(a) from nest_admin_grants a where id = '${g.id}'`);
        const before = row();
        ok(psql(dbName, '', supabase('schema.sql')));
        for (let run = 0; run < 2; run++) ok(psql(dbName, '', supabase('aktualizace-103-na-104.sql')));
        assert.equal(row(), before);
        assert.equal(overview()[0].planned, true);
        assert.ok(Number(q('select schema_version()')) >= 104);
    });
});
