// Náhodné zvířátko nového účtu a jednorázová výzva k výběru profilového obrázku (profilovka-vyzva.js, docs/sovicka/84-profilovka-vyzva.md):
// výchozí vzhled, nový účet podle času založení, náhodný výběr bez lišky a černé, okno jednou na účet a zařízení, Vybrat a Později,
// uložení jen obrázku a barvy (social.js saveAvatar) a zapojení v app.js a auth.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Social = require('../social.js');
const Vyzva = require('../profilovka-vyzva.js');
const { readSource } = require('./source-read.js');

const NOW = Date.parse('2026-12-22T12:00:00Z');
const iso = (ms) => new Date(ms).toISOString();

test('výchozí vzhled: jen liška na smaragdovém pozadí bez sovy', () => {
    assert.equal(Vyzva.isDefaultLook({ avatar: '🦊', color: 'emerald', owl: null }), true);
    assert.equal(Vyzva.isDefaultLook({ avatar: '🦊' }), true, 'bez barvy platí výchozí');
    assert.equal(Vyzva.isDefaultLook({ avatar: '🦊', color: 'sky' }), false, 'změněná barva = hráč byl ve výběru');
    assert.equal(Vyzva.isDefaultLook({ avatar: '🐼', color: 'emerald' }), false);
    assert.equal(Vyzva.isDefaultLook({ avatar: '🦊', color: 'emerald', owl: 'robe=zelena' }), false, 'sova je vlastní volba');
    assert.equal(Vyzva.isDefaultLook(null), false);
});

test('nový účet: založený nejvýš před 30 minutami (čas ze Supabase), jinak ne', () => {
    assert.equal(Vyzva.isNewAccount({ created: iso(NOW - 60 * 1000) }, NOW), true);
    assert.equal(Vyzva.isNewAccount({ created: iso(NOW - 29 * 60 * 1000) }, NOW), true);
    assert.equal(Vyzva.isNewAccount({ created: iso(NOW - 31 * 60 * 1000) }, NOW), false);
    assert.equal(Vyzva.isNewAccount({ created: iso(NOW + 2 * 60 * 1000) }, NOW), true, 'hodiny zařízení o chvilku pozadu');
    assert.equal(Vyzva.isNewAccount({ created: iso(NOW + 60 * 60 * 1000) }, NOW), false);
    assert.equal(Vyzva.isNewAccount({ id: 'u' }, NOW), false, 'starší relace bez času založení = stávající účet');
    assert.equal(Vyzva.isNewAccount({ created: 'nesmysl' }, NOW), false);
    assert.equal(Vyzva.isNewAccount(null, NOW), false);
});

test('náhodný vzhled: každé zvířátko kromě lišky a každá barva kromě černé, nic jiného', () => {
    const seen = new Set();
    const colors = new Set();
    for (let i = 0; i < 400; i++) {
        const value = (i % 20) / 20 + 0.01;
        const look = Vyzva.randomLook(Social.AVATARS, Social.COLORS, () => value);
        seen.add(look.avatar);
        colors.add(Vyzva.randomLook(Social.AVATARS, Social.COLORS, () => (i % 8) / 8 + 0.01).color);
    }
    assert.equal(seen.has('🦊'), false);
    assert.deepEqual([...seen].sort(), Social.AVATARS.filter(a => a !== '🦊').sort(), 'všech 19 ostatních zvířátek');
    assert.equal(colors.has('cerna'), false);
    assert.deepEqual([...colors].sort(), Social.COLORS.filter(c => c !== 'cerna').sort());
    // Krajní a nesmyslné hodnoty náhody nespadnou mimo seznam
    for (const value of [0, 0.999999, 1, -3, NaN, 7]) {
        const look = Vyzva.randomLook(Social.AVATARS, Social.COLORS, () => value);
        assert.ok(Social.AVATARS.includes(look.avatar) && look.avatar !== '🦊', String(value));
        assert.ok(Social.COLORS.includes(look.color) && look.color !== 'cerna', String(value));
        assert.equal(Social.cleanAvatar(look.avatar), look.avatar, 'uloží se beze změny');
    }
    assert.equal(Vyzva.randomLook([], Social.COLORS), null);
    // Skutečná náhoda: aspoň pět různých zvířátek z 60 pokusů
    assert.ok(new Set(Array.from({ length: 60 }, () => Vyzva.randomLook(Social.AVATARS, Social.COLORS).avatar)).size >= 5);
});

test('paměť výzvy v zařízení: seznam účtů bez opakování, nejvýš 20, nesmysl = prázdný', () => {
    assert.equal(Vyzva.wasAsked(null, 'u'), false);
    assert.equal(Vyzva.wasAsked('u', 'u'), false);
    assert.deepEqual(Vyzva.withAsked(['a', 'u', 5], 'u'), ['a', 'u']);
    assert.equal(Vyzva.wasAsked(Vyzva.withAsked(null, 'u'), 'u'), true);
    const many = Array.from({ length: 25 }, (_, i) => `u${i}`).reduce((list, id) => Vyzva.withAsked(list, id), []);
    assert.equal(many.length, 20);
    assert.equal(many.at(-1), 'u24');
});

test('kdy se okno ukáže: nový účet, nebo výchozí liška; jednou na účet; bez sovy; v automatických testech jen se značkou', () => {
    const user = { id: 'u' };
    const fox = { id: 'u', avatar: '🦊', color: 'emerald', owl: null };
    const panda = { id: 'u', avatar: '🐼', color: 'sky', owl: null };
    assert.equal(Vyzva.shouldOffer({ profile: fox, user }), true, 'stávající hráč s výchozí liškou');
    assert.equal(Vyzva.shouldOffer({ profile: panda, user }), false, 'vlastní obrázek: nic');
    assert.equal(Vyzva.shouldOffer({ profile: panda, user, fresh: true }), true, 'nový účet s náhodným zvířátkem');
    assert.equal(Vyzva.shouldOffer({ profile: fox, user, asked: ['u'] }), false, 'podruhé ne');
    assert.equal(Vyzva.shouldOffer({ profile: fox, user, asked: ['jiny'] }), true, 'jiný účet v zařízení se nepočítá');
    assert.equal(Vyzva.shouldOffer({ profile: { ...fox, owl: 'robe=zelena' }, user, fresh: true }), false, 'sova: nic');
    assert.equal(Vyzva.shouldOffer({ profile: { ...fox, id: 'cizi' }, user }), false, 'profil jiného účtu');
    assert.equal(Vyzva.shouldOffer({ profile: fox, user: null }), false);
    assert.equal(Vyzva.shouldOffer({ profile: fox, user, automated: true }), false, 'automatické testy bez značky');
    assert.equal(Vyzva.shouldOffer({ profile: fox, user, automated: true, testFlag: true }), true);
});

// Falešné prostředí app.js: profil, úložiště, okno (zachytí nadpis, obsah a obsluhu klepnutí), hlášky a uložení
const harness = ({ profile, user, blocked = () => false, saveAvatar } = {}) => {
    const store = {};
    const state = { profile, dialogs: [], handler: null, closed: 0, toasts: [], saves: [] };
    const SocialFake = {
        AVATARS: Social.AVATARS, COLORS: Social.COLORS, animalArt: Social.animalArt,
        saveAvatar: saveAvatar || (async (id, look) => { state.saves.push({ id, ...look }); return { avatar: look.avatar, color: look.color }; })
    };
    const ctl = Vyzva.create({
        Social: SocialFake,
        readJson: (key) => (key in store ? JSON.parse(store[key]) : null),
        writeJson: (key, value) => { store[key] = JSON.stringify(value); },
        signedUser: () => user,
        getProfile: () => state.profile,
        setProfile: (next) => { state.profile = next; },
        blocked,
        showDialog: (title, body, options) => { state.dialogs.push({ title, body }); state.handler = options.onClick; },
        closeDialog: () => { state.closed++; },
        escapeHtml: (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
        avatarArt: (value) => { const art = Social.animalArt(value); return art ? `<img src="${art.src}" alt="">` : null; },
        avatarHtml: (player) => `<span data-preview="${player.avatar}" data-color="${player.color}"></span>`,
        primary: () => 'btn-primary', secondary: () => 'btn-secondary', note: (text) => `<p data-note>${text}</p>`,
        showToast: (text) => state.toasts.push(text)
    });
    // Klepnutí do okna (closest podle data atributu)
    const click = async (attr, value = '') => state.handler({ target: { closest: (selector) => (selector === `[${attr}]` ? { getAttribute: () => value } : null) } });
    return { ctl, state, store, click };
};

test('nový účet s výchozí liškou: náhodné zvířátko se uloží (jen obrázek a barva) a okno řekne, co hra vybrala', async () => {
    const user = { id: 'u-new', created: new Date(Date.now() - 2 * 60 * 1000).toISOString() };
    const { ctl, state, store } = harness({ user, profile: { id: 'u-new', display_name: 'Jana', avatar: '🦊', color: 'emerald', owl: null } });
    await ctl.afterLoad(user);
    assert.equal(state.saves.length, 1);
    assert.deepEqual(Object.keys(state.saves[0]).sort(), ['avatar', 'color', 'id']);
    assert.notEqual(state.saves[0].avatar, '🦊');
    assert.notEqual(state.saves[0].color, 'cerna');
    assert.equal(state.profile.avatar, state.saves[0].avatar, 'profil v aplikaci má nový obrázek');
    assert.equal(state.profile.display_name, 'Jana', 'přezdívka zůstala');
    assert.equal(state.dialogs.length, 1);
    const { title, body } = state.dialogs[0];
    assert.equal(title, 'Tvůj profilový obrázek');
    assert.match(body, /Hra ti náhodně vybrala: <b>[^<]+<\/b>/);
    assert.match(body, new RegExp(`<b>${Social.animalArt(state.saves[0].avatar).title}</b>`));
    assert.equal((body.match(/data-avatar-offer="/g) || []).length, 20, 'mřížka všech 20 zvířátek');
    assert.match(body, new RegExp(`data-avatar-offer="${state.saves[0].avatar}" aria-label="[^"]+" title="[^"]+" aria-pressed="true"`));
    assert.match(body, /aria-label="Liška"/, 'popisek jménem zvířete');
    assert.match(body, /data-avatar-offer-save[^>]*>Vybrat</);
    assert.match(body, /data-close[^>]*>Později</);
    assert.doesNotMatch(body, /style="/, 'přísné CSP: žádné inline styly');
    assert.doesNotMatch(body, /…|\.\.\./);
    assert.deepEqual(JSON.parse(store[Vyzva.KEY]), ['u-new'], 'zapamatováno při otevření');
    // Další načtení profilu: nic (okno jen jednou, nový obrázek se už nelosuje)
    await ctl.afterLoad(user);
    assert.equal(state.saves.length, 1);
    assert.equal(state.dialogs.length, 1);
});

test('stávající hráč s výchozí liškou: nic se samo neuloží, okno jednou nabídne výběr a Vybrat uloží zvolené zvířátko', async () => {
    const user = { id: 'u-old' };
    const { ctl, state, click } = harness({ user, profile: { id: 'u-old', avatar: '🦊', color: 'emerald', owl: null } });
    await ctl.afterLoad(user);
    assert.equal(state.saves.length, 0, 'data stávajících hráčů se sama nemění');
    assert.equal(state.dialogs.length, 1);
    assert.match(state.dialogs[0].body, /Teď máš: <b>Liška<\/b>/);
    assert.match(state.dialogs[0].body, /Klidně si ji nech, nebo vyber jinou\./);
    // Klepnutí na pandu: náhled a označení, nic se zatím neukládá
    await click('data-avatar-offer', '🐼');
    assert.equal(state.saves.length, 0);
    const last = state.dialogs.at(-1).body;
    assert.match(last, /Vybráno: <b>Panda<\/b>/);
    assert.match(last, /data-preview="🐼"/);
    assert.match(last, /data-avatar-offer="🐼" aria-label="Panda" title="Panda" aria-pressed="true"/);
    assert.match(last, /data-avatar-offer="🦊" aria-label="Liška" title="Liška" aria-pressed="false"/);
    // Vybrat: uloží obrázek s dosavadní barvou, zavře okno a ohlásí
    await click('data-avatar-offer-save');
    assert.deepEqual(state.saves, [{ id: 'u-old', avatar: '🐼', color: 'emerald' }]);
    assert.equal(state.profile.avatar, '🐼');
    assert.equal(state.closed, 1);
    assert.deepEqual(state.toasts, ['Obrázek uložen: Panda']);
    await ctl.afterLoad(user);
    assert.equal(state.dialogs.length, 3, 'už se neotevře znovu');
});

test('Vybrat bez změny jen zavře; chyba uložení ukáže hlášku a okno zůstane', async () => {
    const user = { id: 'u' };
    const keep = harness({ user, profile: { id: 'u', avatar: '🦊', color: 'emerald', owl: null } });
    await keep.ctl.afterLoad(user);
    await keep.click('data-avatar-offer-save');
    assert.equal(keep.state.saves.length, 0);
    assert.equal(keep.state.closed, 1);
    assert.deepEqual(keep.state.toasts, ['Obrázek zůstává: Liška']);

    const failing = harness({ user, profile: { id: 'u', avatar: '🦊', color: 'emerald', owl: null }, saveAvatar: async () => { throw Object.assign(new Error('offline'), { status: 0 }); } });
    await failing.ctl.afterLoad(user);
    await failing.click('data-avatar-offer', '🐸');
    await failing.click('data-avatar-offer-save');
    assert.equal(failing.state.closed, 0);
    assert.equal(failing.state.profile.avatar, '🦊');
    const last = failing.state.dialogs.at(-1).body;
    assert.match(last, /<p data-note>Uložení se nepodařilo, zkus to znovu\.<\/p>/);
    assert.match(last, /data-avatar-offer-save\s+class="btn-primary">Vybrat</, 'tlačítko znovu povolené');
});

test('nový účet bez sítě: liška zůstane a okno se i tak nabídne; vlastní obrázek ani sova okno neotevřou', async () => {
    const user = { id: 'u', created: new Date().toISOString() };
    const offline = harness({ user, profile: { id: 'u', avatar: '🦊', color: 'emerald', owl: null }, saveAvatar: async () => { throw new Error('offline'); } });
    await offline.ctl.afterLoad(user);
    assert.equal(offline.state.profile.avatar, '🦊');
    assert.equal(offline.state.dialogs.length, 1);
    assert.match(offline.state.dialogs[0].body, /Teď máš: <b>Liška<\/b>/);

    const own = harness({ user: { id: 'v' }, profile: { id: 'v', avatar: '🐯', color: 'rose', owl: null } });
    await own.ctl.afterLoad({ id: 'v' });
    assert.equal(own.state.dialogs.length, 0);
    const owl = harness({ user: { id: 'w' }, profile: { id: 'w', avatar: '🦉', color: 'emerald', owl: 'robe=zelena' } });
    await owl.ctl.afterLoad({ id: 'w' });
    assert.equal(owl.state.dialogs.length, 0);
});

test('okno počká, až nic jiného neběží (jiné okno, hra, průvodce, přezdívka)', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let busy = true;
    const user = { id: 'u' };
    const { ctl, state } = harness({ user, profile: { id: 'u', avatar: '🦊', color: 'emerald', owl: null }, blocked: () => busy });
    await ctl.afterLoad(user);
    assert.equal(state.dialogs.length, 0);
    t.mock.timers.tick(3000);
    assert.equal(state.dialogs.length, 0, 'pořád něco běží');
    busy = false;
    t.mock.timers.tick(3000);
    assert.equal(state.dialogs.length, 1);
});

test('social.js saveAvatar: PATCH jen obrázku a barvy, vyčištěné hodnoty; bez řádku profilu null', async () => {
    const calls = [];
    let reply = (body) => [{ id: 'u', display_name: 'Jana', ...body }];
    const fakeFetch = async (url, init) => {
        const body = JSON.parse(init.body);
        calls.push({ url, method: init.method, body });
        return { ok: true, status: 200, json: async () => reply(body), text: async () => JSON.stringify(reply(body)) };
    };
    const sandbox = { self: { MUDRLANT_CONFIG: { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'k' }, MudrlantAuth: { accessToken: async () => 'tok' } }, fetch: fakeFetch, console };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'social.js'), 'utf8'), sandbox);
    const Fresh = sandbox.self.MudrlantSocial;
    const saved = await Fresh.saveAvatar('u', { avatar: '🐼', color: 'sky' });
    assert.equal(calls[0].method, 'PATCH');
    assert.match(calls[0].url, /\/rest\/v1\/profiles\?id=eq\.u$/);
    assert.deepEqual(calls[0].body, { avatar: '🐼', color: 'sky' }, 'přezdívka ani sova se neposílají');
    assert.deepEqual({ ...saved }, { avatar: '🐼', color: 'sky' });
    await Fresh.saveAvatar('u', { avatar: '<b>', color: 'neon' });
    assert.deepEqual(calls[1].body, { avatar: '🦊', color: 'emerald' }, 'nesmysl se vyčistí na výchozí');
    reply = () => [];
    assert.equal(await Fresh.saveAvatar('u', { avatar: '🐸', color: 'rose' }), null);
});

test('zapojení: auth.js zná čas založení účtu, app.js volá výzvu po načtení profilu a po uložení v Nastavení ji už nenabídne', () => {
    const auth = fs.readFileSync(path.join(__dirname, '..', 'auth.js'), 'utf8');
    assert.match(auth, /if \(typeof raw\.created_at === 'string' && raw\.created_at\.length <= 40\) user\.created = raw\.created_at;/);
    const app = readSource('app.js');
    const load = app.slice(app.indexOf('const loadMyProfile = async'), app.indexOf('const NICK_ASKED_KEY'));
    assert.match(load, /scheduleNicknameOffer\(user, !loaded\);\s*\/\/[^\n]*\n\s*if \(profilovka && loaded\) profilovka\.afterLoad\(user\);/);
    assert.match(app, /blocked: \(\) => pushOfferBlocked\(\) \|\| nickOfferWaiting\(\)/, 'čeká na ostatní okna i na přezdívku');
    assert.match(app, /myProfile = await Social\.saveProfile\(user\.id, \{ \.\.\.meDraft, owl: owlText, before: myProfile\.display_name \}\);\s*\/\/[^\n]*\n\s*if \(profilovka\) profilovka\.markAsked\(user\.id\);/);
    const source = fs.readFileSync(path.join(__dirname, '..', 'profilovka-vyzva.js'), 'utf8');
    assert.doesNotMatch(source, /style="/);
    assert.match(source, /navigator\.webdriver/, 'automatické testy jen se značkou mudrlant.avatarTest');
    const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'input.css'), 'utf8');
    assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.pv-tile-on img \{ animation: pvPop/, 'poskočení jen bez „omezit pohyb“');
});
