// Přihlášení přes Google rovnou na adresu hry (docs/sovicka/185-prihlaseni-google.md): zapíná se seznamem adres v config.js, state a nonce
// hlídají, že odpověď patří k našemu klepnutí, a bez adresy v seznamu platí dosavadní cesta přes Supabase.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const crypto = require('node:crypto');

const BACK = 'https://mudrlant.eu/app/';
const USER = { id: 'u1', email: 'a@example.com', created_at: '2026-12-30T10:00:00Z', user_metadata: { full_name: 'Alena' } };
const box = () => { const map = new Map(); return { map, getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => { map.set(k, String(v)); }, removeItem: k => { map.delete(k); } }; };
const setup = ({ adresy = [BACK], hash = '', session = box(), reply } = {}) => {
    const went = [];
    const calls = [];
    globalThis.self = globalThis;
    globalThis.MUDRLANT_CONFIG = { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'klic', google: { klient: 'klient.apps.googleusercontent.com', adresy } };
    globalThis.localStorage = box();
    globalThis.sessionStorage = session;
    globalThis.location = { hash, pathname: '/app/', search: '', origin: 'https://mudrlant.eu', assign: url => went.push(url) };
    const cleaned = [];
    globalThis.history = { state: null, replaceState: (s, t, url) => cleaned.push(url) };
    globalThis.fetch = async (url, init = {}) => { calls.push({ url, body: init.body ? JSON.parse(init.body) : null }); return reply(url); };
    delete require.cache[require.resolve(path.join('..', 'auth.js'))];
    return { Auth: require('../auth.js'), went, calls, session, cleaned };
};
const json = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });
const ok = () => json({ access_token: 'at', refresh_token: 'rt', expires_in: 3600, user: USER });
const wait = () => new Promise(resolve => setTimeout(resolve, 20));
// Klepnutí na Přihlásit: adresa Googlu a uložené rozdělané přihlášení
const start = async () => {
    const s = setup();
    s.Auth.login();
    await wait();
    const url = new URL(s.went[0]);
    return { ...s, url, q: url.searchParams, attempt: JSON.parse(s.session.map.get('mudrlant.prihlaseni')) };
};

test('adresa mimo seznam jde dál přes Supabase', async () => {
    const s = setup({ adresy: ['https://jina.cz/app/'] });
    s.Auth.login();
    await wait();
    assert.equal(s.went.length, 1);
    assert.match(s.went[0], /^https:\/\/x\.supabase\.co\/auth\/v1\/authorize\?provider=google&redirect_to=https%3A%2F%2Fmudrlant\.eu%2Fapp%2F$/);
});

test('přímé přihlášení: návrat rovnou do hry, Google dostane jen otisk nonce', async () => {
    const { url, q, attempt } = await start();
    assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
    assert.deepEqual([q.get('redirect_uri'), q.get('response_type'), q.get('scope'), q.get('client_id')], [BACK, 'id_token', 'openid email profile', 'klient.apps.googleusercontent.com']);
    assert.equal(q.get('state'), attempt.state);
    assert.equal(q.get('nonce'), crypto.createHash('sha256').update(attempt.nonce).digest('hex'));
    assert.notEqual(attempt.nonce, attempt.state);
});

test('návrat z Googlu: výměna za relaci, adresa bez tokenu, rozdělané přihlášení zmizí', async () => {
    const { attempt, session } = await start();
    const s = setup({ hash: `#state=${attempt.state}&id_token=potvrzeni&authuser=0`, session, reply: ok });
    const state = await s.Auth.init();
    assert.deepEqual([state.user.id, state.user.name, state.user.created, state.error], ['u1', 'Alena', USER.created_at, '']);
    assert.deepEqual(s.calls, [{ url: 'https://x.supabase.co/auth/v1/token?grant_type=id_token', body: { provider: 'google', id_token: 'potvrzeni', nonce: attempt.nonce } }]);
    assert.deepEqual(s.cleaned, ['/app/']);
    assert.equal(session.map.size, 0);
    assert.equal(JSON.parse(globalThis.localStorage.map.get('mudrlant.auth')).refresh_token, 'rt');
});

test('cizí nebo opakovaná odpověď se nepoužije a nic se neodešle', async () => {
    const { attempt, session } = await start();
    for (const box2 of [session, box()]) {
        const s = setup({ hash: '#state=cizi&id_token=potvrzeni', session: box2, reply: ok });
        const state = await s.Auth.init();
        assert.equal(state.user, null);
        assert.match(state.error, /Zkus to prosím znovu/);
        assert.equal(s.calls.length, 0);
    }
    // Rozdělané přihlášení se spotřebovalo i nepovedeným pokusem
    const again = setup({ hash: `#state=${attempt.state}&id_token=potvrzeni`, session, reply: ok });
    assert.equal((await again.Auth.init()).user, null);
});

test('chyba serveru, výpadek sítě a zrušení u Googlu: srozumitelná hláška, hraje se jako host', async () => {
    for (const reply of [() => json({}, 400), () => { throw new Error('síť'); }, () => json({})]) {
        const { attempt, session } = await start();
        const state = await setup({ hash: `#state=${attempt.state}&id_token=potvrzeni`, session, reply }).Auth.init();
        assert.equal(state.user, null);
        assert.match(state.error, /Zkus to prosím znovu/);
    }
    const { session } = await start();
    const s = setup({ hash: '#error=access_denied&state=x', session, reply: ok });
    const state = await s.Auth.init();
    assert.equal(state.user, null);
    assert.ok(state.error);
    assert.equal(session.map.size, 0);
});

test('návrat v zobrazení pro počítač: telefon načte hru jednou znovu, jinak se nic nenačítá', async () => {
    const back = async (screen, innerWidth, answer = ok) => {
        const { attempt, session } = await start();
        const s = setup({ hash: `#state=${attempt.state}&id_token=potvrzeni`, session, reply: answer });
        const again = [];
        globalThis.location.replace = url => again.push(url);
        globalThis.screen = screen;
        globalThis.innerWidth = innerWidth;
        try { await s.Auth.init(); return [again, Boolean(globalThis.localStorage.map.size)]; }
        finally { delete globalThis.screen; delete globalThis.innerWidth; }
    };
    assert.deepEqual(await back({ width: 412, height: 915 }, 980), [['/app/'], true], 'přihlášení je uložené dřív než nové načtení');
    assert.deepEqual((await back({ width: 412, height: 915 }, 412))[0], [], 'telefon v pořádku');
    assert.deepEqual((await back({ width: 915, height: 412 }, 915))[0], [], 'telefon na šířku');
    assert.deepEqual((await back({ width: 1920, height: 1080 }, 1920))[0], [], 'počítač');
    assert.deepEqual((await back({ width: 412, height: 915 }, 980, () => json({}, 400)))[0], [], 'nepovedené přihlášení ukáže chybu');
});
