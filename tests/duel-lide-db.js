// Zkušební databáze a místní server pro testy Karetního duelu proti lidem (není to test). Databáze je skutečný PostgreSQL se schématem
// ze supabase/schema.sql a rolemi jako v Supabase, server je skutečná supabase/functions/duel/sluzba.mjs. Místo PostgRESTu volá funkce psql
// pod rolí service_role (server) nebo authenticated (telefon hráče). Čas řídí test přes mudrlant.test_now.
'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const Motor = require('../scripts/duel-motor.js');
const Vyber = require('../duel-vyber-ui.js');
const Boti = require('../duel-boti.js');
const Server = require('../duel-server.js');
const { DAY, playerNest, nestOf } = require('./duel-lide-hnizdo.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const base = (db) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose'];
const psql = (db, sql, file) => spawnSync('psql', [...base(db), ...(file ? ['-f', file] : ['-c', sql])], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const available = psql('postgres', 'select 1').status === 0;
const SCHEMA = path.join(__dirname, '..', 'supabase', 'schema.sql');
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const BOOTSTRAP = `
do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
exception when duplicate_object or unique_violation then null; -- roli právě vytvořil souběžný test
end $$;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now(), last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
grant usage on schema auth, public to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated, public;`;
const literal = (x) => {
    if (x === null || x === undefined) return 'null';
    if (typeof x === 'number' || typeof x === 'boolean') return String(x);
    const tag = `$t${crypto.randomBytes(5).toString('hex')}$`;
    return `${tag}${typeof x === 'object' ? JSON.stringify(x) : x}${tag}`;
};

const open = (name) => {
    const db = `mudrlant_${name}_${process.pid}`;
    const clock = { t: Date.parse(`${DAY}T12:00:00Z`) };
    const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
    const q = (sql) => ok(psql(db, `set mudrlant.test_now = '${new Date(clock.t).toISOString()}'; ${sql}`));
    const now = () => `set mudrlant.test_now = '${new Date(clock.t).toISOString()}';`;
    // Volání funkce jako přes API: { data } nebo výjimka s code, message a details. Souběžná volání běží každé ve svém spojení (psql se
    // po odpovědi vrátí do zásoby a čeká na další), takže se o řádky hry opravdu perou
    const free = [], all = new Set();
    const connect = () => {
        const p = spawn('psql', base(db).map(x => (x === 'ON_ERROR_STOP=1' ? 'ON_ERROR_STOP=0' : x)));
        const c = { p, out: '', err: '', done: null };
        const check = () => {
            const [i, j] = [c.out.indexOf('=KONEC=\n'), c.err.indexOf('=KONEC=\n')];
            if (i < 0 || j < 0) return;
            const [out, err, done] = [c.out.slice(0, i), c.err.slice(0, j), c.done];
            c.out = ''; c.err = ''; c.done = null; free.push(c);
            done(out, err);
        };
        p.stdout.setEncoding('utf8'); p.stderr.setEncoding('utf8'); // písmeno s háčkem může přijít rozdělené do dvou kusů
        p.stdout.on('data', d => { c.out += d; check(); });
        p.stderr.on('data', d => { c.err += d; check(); });
        all.add(c);
        return c;
    };
    const call = (role, uid, fn, args = {}) => new Promise((resolve, reject) => {
        const c = free.pop() || connect();
        c.done = (out, err) => {
            const failed = /ERROR:\s+(\w{5}):\s+([^\n]*)/.exec(err);
            if (!failed) { const text = out.trim(); resolve(text ? JSON.parse(text) : null); return; }
            const [, details] = /\nDETAIL:\s+([^\n]*)/.exec(err) || [];
            reject(Object.assign(new Error(failed[2]), { code: failed[1], details }));
        };
        c.p.stdin.write(`${now()} set role ${role}; set request.jwt.claim.sub = '${uid}';\nselect to_json(public.${fn}(${Object.entries(args).map(([k, v]) => `${k} => ${literal(v)}`).join(', ')}));\nreset role;\n\\echo =KONEC=\n\\warn =KONEC=\n`);
    });
    const rpc = (fn, args) => call('service_role', '', fn, args);
    const as = (uid, fn, args) => call('authenticated', uid, fn, args);
    const setup = (runs = 1) => {
        ok(psql('postgres', `create database ${db}`));
        ok(psql(db, BOOTSTRAP));
        for (let i = 0; i < runs; i++) ok(psql(db, '', SCHEMA));
    };
    const drop = () => { for (const c of all) c.p.stdin.end(); return psql('postgres', `drop database if exists ${db} with (force)`); };
    // Hráči: účet, přezdívka, Hnízdo v účtu a přístup k duelu
    const player = (uid, name, nest = null) => {
        q(`insert into auth.users (id, email) values ('${uid}', '${uid}@example.com'); update public.profiles set display_name = ${literal(name)} where id = '${uid}';`);
        if (nest) q(`insert into public.bonus_progress (user_id, data) values ('${uid}', jsonb_build_object('hnizdo', ${literal(nest)}::jsonb))`);
    };
    const friends = (a, b) => q(`insert into public.friendships (user_id, friend_id, status) values ('${a}', '${b}', 'pending'); update public.friendships set status = 'accepted' where user_id = '${a}' and friend_id = '${b}'`);
    const set = (key, value) => q(`update public.duel_settings set value = '${JSON.stringify(value)}'::jsonb where key = '${key}'`);
    const block = (a, b) => q(`insert into public.player_blocks (blocker, blocked) values ('${a}', '${b}')`);
    const full = (on) => set('volani_stop', on ? 0 : null); // měsíční limit vyčerpaný
    return { db, clock, q, now, rpc, as, setup, drop, player, friends, set, block, full };
};

// Naše stránka: rejstřík a balíky z nasazení. offline = stránka nejde, pages = co je právě nasazené
const pagesOf = (...builds) => {
    const pages = { live: builds[0], offline: false, log: [] };
    pages.download = async (file) => {
        pages.log.push(file);
        if (pages.offline) throw new Error('stránka neodpovídá');
        if (file.startsWith('duel-motor.json')) return JSON.stringify({ motor: pages.live.motor.otisk, priprava: pages.live.priprava.otisk });
        const hit = Object.values(pages.live).find(b => b.file === file);
        if (!hit) throw new Error(`${file}: 404`);
        return hit.code;
    };
    return pages;
};
// Server duelu nad zkušební databází. Přihlášení = přímo id hráče. log = co by server zapsal jako chybu
const serve = async (database, pages, more = {}) => {
    const { create } = await import('../supabase/functions/duel/sluzba.mjs');
    const log = [];
    const service = create({
        rpc: database.rpc, whoami: async (token) => (/^[0-9a-f-]{36}$/.test(token) ? token : null), download: pages.download,
        sha256: async (text) => crypto.createHash('sha256').update(text, 'utf8').digest('hex'), token: () => crypto.randomBytes(16).toString('hex'), random: Math.random,
        clock: () => database.clock.t, log: (text) => log.push(text), ...more
    });
    let n = 0;
    const post = async (uid, body) => (await service.handle(uid, body)).body;
    const tah = (uid, hra, ver, akce, extra = {}) => post(uid, { co: 'tah', hra, ver, akce, klic: `klic-${n += 1}`, ...extra });
    return { service, post, tah, log };
};
// Balíček na hru: nabídka z databáze, volba jako v aplikaci, ověření serverem
const prepare = async (database, server, uid, nest, motor) => {
    const offer = await database.as(uid, 'duel_offer', { p_new: true });
    const state = nest || nestOf({});
    return server.post(uid, { co: 'balicek', motor, volba: Vyber.autofill(state, DAY, { seed: offer.seminko, pick: null, picks: [], others: [], looks: {} }) });
};
const question = (topic, n) => ({ topic, id: `Q${n}`, title: `Otázka ${n}`, choices: ['Praha', 'Brno', 'Plzeň', 'Olomouc'].map(label => ({ label })) });
// Co by v téhle chvíli udělal telefon hráče, který vidí jen svou zprávu. good = odpovídá správně, zná svou otázku
const nextMove = (msg, n, good = true) => {
    const { view, q } = msg;
    if (view.phase === 'mulligan') return view.p[0].mul ? null : [{ type: 'mulligan', cards: [] }];
    if (view.cur !== 0) return null;
    if (view.phase === 'topic') return [{ type: 'topic', i: n % 3, data: question(view.q.opts[n % 3].t, n), correct: n % 4 }];
    if (view.phase === 'question') return [{ type: 'answer', i: good ? Number(q.data.id.slice(1)) % 4 : (Number(q.data.id.slice(1)) + 1) % 4 }];
    const action = Boti.botAction(view, 0, 'mudrlant');
    return [action];
};

module.exports = { available, id, open, pagesOf, serve, prepare, question, nextMove, build: Motor.build, Server, DAY, playerNest, nestOf };
