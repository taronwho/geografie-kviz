// Edge Function duel (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.20): spojení s okolím (supabase/functions/duel/index.ts) s napodobeným
// Denem a sítí. Hlídá, kam jde tajný klíč, že se nic nestahuje odjinud než z naší stránky a že funkce neposílá nic navíc.
// Celou hru nad databází zkouší tests/sql-duel-server.test.js.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Motor = require('../scripts/duel-motor.js');

const DIR = path.join(__dirname, '..', 'supabase', 'functions', 'duel');
const SECRET = 'sb_secret_zkouska';
const USER = '00000000-0000-4000-8000-000000000001';
const GAME = '00000000-0000-4000-8000-0000000000aa';

test('Edge Function duel: přihlášení, tajný klíč, adresy, velikost dotazu a CORS', { skip: !process.features.typescript && 'tenhle Node neumí TypeScript' }, async () => {
    const built = Motor.build();
    const calls = [];
    let handler = null;
    const keep = globalThis.fetch;
    const answer = (body, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
    globalThis.Deno = { env: { get: (key) => ({ SUPABASE_URL: 'https://db.test', SUPABASE_SECRET_KEYS: JSON.stringify({ default: SECRET }) })[key] }, serve: (fn) => { handler = fn; } };
    globalThis.fetch = async (url, options = {}) => {
        calls.push({ url: String(url), headers: options.headers || {}, redirect: options.redirect, body: options.body });
        if (url === 'https://db.test/auth/v1/user') return options.headers.Authorization === 'Bearer platny' ? answer({ id: USER, email: 'x@example.com' }) : answer({ msg: 'bad' }, 403);
        if (String(url).startsWith('https://db.test/rest/v1/rpc/')) return answer({ code: 'P0001', message: 'Hra proti lidem zatím není otevřená.', details: 'zavreno', hint: null }, 400);
        const file = new URL(url).pathname.split('/').pop();
        if (file === 'duel-motor.json') return answer({ motor: built.motor.otisk, priprava: built.priprava.otisk });
        const hit = Object.values(built).find(b => b.file === file);
        return hit ? answer(hit.code) : answer('', 404);
    };
    const warn = process.emitWarning;
    process.emitWarning = () => {}; // Node hlásí, že čtení TypeScriptu je zkušební
    try {
        await import(path.join(DIR, 'index.ts'));
        const post = async (body, token) => { const r = await handler(new Request('https://db.test/functions/v1/duel', { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body })); return { status: r.status, type: r.headers.get('content-type'), body: await r.json() }; };
        const pre = await handler(new Request('https://db.test/functions/v1/duel', { method: 'OPTIONS' }));
        assert.deepEqual([pre.status, pre.headers.get('access-control-allow-methods')], [204, 'POST, OPTIONS']);

        const wake = await post('{"co":"probud"}');
        assert.deepEqual([wake.status, wake.type, wake.body], [200, 'application/json; charset=utf-8', { ok: true, motor: built.motor.otisk }]);
        assert.ok(calls.length === 2 && calls.every(c => c.url.startsWith('https://taronwho.github.io/geografie-kviz/app/duel-') && c.redirect === 'error' && !JSON.stringify(c).includes(SECRET)), 'stránka klíč nikdy nedostane');

        calls.length = 0;
        const body = JSON.stringify({ co: 'hra', hra: GAME });
        assert.deepEqual([(await post(body)).status, calls.length], [401, 0], 'bez přihlášení se ani neptá');
        assert.equal((await post(body, 'falesny')).status, 401);
        const closed = await post(body, 'platny');
        assert.deepEqual([closed.status, closed.body], [403, { ok: false, chyba: { kod: 'zavreno', text: 'Hra proti lidem zatím není otevřená.' } }]);
        await post(body, 'platny');
        assert.equal(calls.filter(c => c.url.endsWith('/auth/v1/user')).length, 2, 'ověřené přihlášení si pamatuje');
        const rpc = calls.filter(c => c.url.includes('/rpc/'));
        assert.deepEqual([rpc.length, rpc[0].url, rpc[0].headers.apikey, rpc[0].headers.Authorization], [2, 'https://db.test/rest/v1/rpc/duel_load', SECRET, undefined], 'nový typ klíče nesmí jít jako Bearer');
        assert.deepEqual(JSON.parse(rpc[0].body), { p_game: GAME, p_user: USER, p_device: null }, 'hráč je z přihlášení, ne z dotazu');

        calls.length = 0;
        for (const bad of ['', '{nejson', JSON.stringify({ co: 'hra', hra: GAME, x: 'a'.repeat(40000) })]) assert.deepEqual([(await post(bad, 'platny')).status, calls.length], [400, 0]);
        assert.equal((await handler(new Request('https://db.test/functions/v1/duel'))).status, 400);
    } finally {
        globalThis.fetch = keep;
        delete globalThis.Deno;
        process.emitWarning = warn;
    }
});

test('Edge Function duel: balík nevidí tajný klíč, síť ani proces a adresa stránky je pevná', async () => {
    const { HIDDEN, loadBox } = await import('../supabase/functions/duel/sluzba.mjs');
    assert.deepEqual(HIDDEN, Motor.HIDDEN, 'stejný seznam jako při zkoušce v nasazení');
    const box = loadBox('self.out = [typeof Deno, typeof fetch, typeof process, typeof require, typeof module, globalThis === self].join()');
    assert.equal(box.out, 'undefined,undefined,undefined,undefined,undefined,true');
    const source = fs.readFileSync(path.join(DIR, 'index.ts'), 'utf8');
    assert.match(source, /const APP = 'https:\/\/taronwho\.github\.io\/geografie-kviz\/app\/';/);
    assert.ok(!/sb_secret_[A-Za-z0-9]|eyJ[A-Za-z0-9]/.test(source + fs.readFileSync(path.join(DIR, 'sluzba.mjs'), 'utf8')), 'žádný klíč v kódu');
});
