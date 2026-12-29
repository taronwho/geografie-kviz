// Hudba v Karetním duelu a v Dobývání (hudba.js, hudba-ui.js, docs/sovicka/173-hudba.md): skladby existují a jsou malé, zamíchané pořadí bez
// opakování i mezi partiemi, stahuje se jen aktuální a následující, volba zvuku zvlášť pro každou hru a přednost vypnutého zvuku aplikace.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Hudba = require('../hudba.js');
const Ui = require('../hudba-ui.js');
const Sound = require('../sound.js');

const ROOT = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const seeded = (seed = 1) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

test('šest skladeb na hru, každá má soubor do 1 MB a řádek v dokumentaci a na stránce licencí', () => {
    const doc = read('docs/sovicka/173-hudba.md');
    const sources = JSON.parse(read('hudba/zdroje.json'));
    const all = Object.values(Hudba.SONGS).flat();
    for (const songs of Object.values(Hudba.SONGS)) assert.equal(new Set(songs).size, 6);
    assert.deepEqual(fs.readdirSync(path.join(ROOT, 'hudba')).filter(name => name.endsWith('.mp3')).sort(), all.map(id => `${id}.mp3`).sort());
    for (const id of all) {
        const { size } = fs.statSync(path.join(ROOT, 'hudba', `${id}.mp3`));
        assert.ok(size > 500000 && size < 1000000, `${id}: ${size} B`);
        assert.ok(doc.includes(`\`${id}\``), `${id} v dokumentaci`);
    }
    assert.deepEqual(sources.map(song => song.soubor).sort(), all.map(id => `${id}.mp3`).sort());
    // Podepsané adresy ani označení pracovního prostoru do veřejného repozitáře nepatří
    for (const text of [doc, read('hudba/zdroje.json')]) assert.doesNotMatch(text, /oobCode|workspace_|X-Goog|Signature=/i);
});

test('pořadí: v kole každá skladba jednou, další kolo nikdy nezačne tou, co hrála naposled', () => {
    const random = seeded(7);
    const songs = Hudba.SONGS.duel;
    let saved = null;
    const played = [];
    for (let i = 0; i < 600; i++) { const [first, ...rest] = Hudba.upcoming(songs, saved, random); played.push(first); saved = { rest, last: first }; }
    for (let i = 0; i < played.length; i += 6) assert.equal(new Set(played.slice(i, i + 6)).size, 6, 'celé kolo');
    played.forEach((id, i) => assert.notEqual(id, played[i - 1], 'dvakrát po sobě'));
    assert.ok(new Set(played.filter((id, i) => i % 6 === 0)).size > 3, 'kola začínají různě');
    // Uložené pořadí s neznámou skladbou nebo rozbité nevadí
    assert.deepEqual(Hudba.upcoming(songs, { rest: ['stara', 'duel-c', 'duel-c'], last: 'duel-a' }, random), ['duel-c']);
    assert.equal(Hudba.upcoming(songs, { rest: 'x' }, random).length, 6);
});

// Falešný zvukový kontext, čas a stránka
const stage = ({ mode = 'vse', sound = true, fail = false } = {}) => {
    const s = { time: 1000, screen: 'duel', playing: 'duel', hidden: false, fetched: [], saved: { volba: { duel: mode } }, voices: [], sound, fail, listeners: {} };
    const param = () => ({ value: 0, cancelScheduledValues() {}, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; } });
    const audio = {
        state: 'running', destination: {}, get currentTime() { return s.time / 1000; },
        createGain: () => ({ gain: param(), connect() {}, disconnect() {} }),
        createBufferSource: () => { const v = { connect() {}, start(at, offset) { v.offset = offset; v.on = true; s.voices.push(v); }, stop() { v.on = false; } }; return v; }
    };
    s.audio = audio;
    s.on = () => s.voices.filter(v => v.on);
    const doc = { get hidden() { return s.hidden; }, addEventListener: (type, fn) => { (s.listeners[type] = s.listeners[type] || []).push(fn); } };
    s.player = Hudba.create({
        Sound: { prefs: () => ({ sound: s.sound }), audio: () => (s.sound ? audio : null), listen: (fn) => { s.heard = fn; } },
        playing: () => (s.playing && s.screen === s.playing ? s.playing : ''), here: (game) => s.screen === game,
        on: (game) => Ui.modeOf(s.saved, game).music, load: () => s.saved.poradi, save: (poradi) => { s.saved.poradi = poradi; },
        fetch: async (url) => { s.fetched.push(url); return { ok: !s.fail, status: 500, arrayBuffer: async () => new ArrayBuffer(8) }; },
        decode: async () => ({ duration: 118 }), random: seeded(3), now: () => s.time, doc, win: null, ranks: { 'duel-vyhra': { rank: 5 }, 'duel-lizni': { rank: 1 } },
        setInterval: (fn) => { s.tick = fn; return 1; }, clearInterval: () => { s.tick = null; }
    });
    s.wait = async (ms) => { s.time += ms; if (s.tick) s.tick(); await settle(); };
    s.end = async () => { const v = s.on()[0]; v.on = false; s.time += 118000; v.onended(); await settle(); };
    return s;
};

test('partie začne jednou skladbou, následující se stáhne až po chvíli a po konci první hned nastoupí', async () => {
    const s = stage();
    s.player.sync();
    s.player.sync();
    await settle();
    assert.equal(s.on().length, 1);
    assert.equal(s.fetched.length, 1, 'na začátku se stáhne jen jedna');
    await s.wait(Hudba.AHEAD / 2);
    assert.equal(s.fetched.length, 1);
    await s.wait(Hudba.AHEAD);
    await s.wait(500);
    assert.equal(s.fetched.length, 2, 'předem jen následující');
    const first = s.player.state().song;
    await s.end();
    assert.equal(s.on().length, 0, 'krátké ticho');
    await s.wait(Hudba.GAP + 10);
    await s.wait(500);
    assert.equal(s.on().length, 1);
    assert.notEqual(s.player.state().song, first);
    assert.equal(s.fetched[1], `hudba/${s.player.state().song}.mp3`, 'hraje ta stažená předem');
    assert.equal(new Set(s.fetched).size, s.fetched.length, 'nic se nestahuje dvakrát');
});

test('skrytá aplikace hudbu zastaví a po návratu pokračuje od stejného místa', async () => {
    const s = stage();
    s.player.sync();
    await settle();
    await s.wait(10000);
    s.hidden = true;
    s.listeners.visibilitychange.forEach(fn => fn());
    assert.equal(s.on().length, 0);
    await s.wait(60000);
    assert.equal(s.on().length, 0, 'na pozadí nehraje');
    s.hidden = false;
    s.listeners.visibilitychange.forEach(fn => fn());
    assert.equal(s.on().length, 1);
    assert.ok(Math.abs(s.on()[0].offset - 10) < 0.01);
    assert.equal(s.fetched.length <= 2, true);
});

test('konec partie, odchod i lobby: ticho, nová partie začne jinou skladbou', async () => {
    const s = stage();
    s.player.sync();
    await settle();
    const first = s.player.state().song;
    s.playing = '';
    await s.wait(500);
    assert.equal(s.on().length, 0);
    assert.equal(s.player.state(), null);
    await s.wait(5000);
    assert.equal(s.on().length, 0, 've výběru soupeře nehraje');
    s.playing = 'duel';
    await s.wait(500);
    assert.equal(s.on().length, 1);
    assert.notEqual(s.player.state().song, first);
    s.screen = 'home';
    await s.wait(500);
    assert.equal(s.on().length, 0);
    assert.equal(s.tick, null, 'mimo hry nic neběží');
});

test('partie skončí během stahování: skladba se už nespustí', async () => {
    const s = stage();
    s.player.sync();
    s.playing = '';
    s.player.sync();
    await settle();
    assert.equal(s.on().length, 0);
});

test('výpadek stahování: hra běží bez hudby a další pokus přijde později', async () => {
    const s = stage({ fail: true });
    s.player.sync();
    await settle();
    await s.wait(1000);
    await s.wait(1000);
    assert.equal(s.fetched.length, 1);
    assert.equal(s.on().length, 0);
    s.fail = false;
    await s.wait(Hudba.RETRY);
    assert.equal(s.on().length, 1);
});

test('důležitý zvuk hudbu na chvíli ztiší, drobný ne', async () => {
    const s = stage();
    s.player.sync();
    await settle();
    const steps = [];
    const audio = s.audio;
    const { gain } = (() => { const made = []; const { createGain } = audio; audio.createGain = () => { const g = createGain(); made.push(g); return g; }; s.hidden = true; s.player.sync(); s.hidden = false; s.player.sync(); return made[0]; })();
    gain.linearRampToValueAtTime = (v) => steps.push(v);
    s.heard('duel-lizni');
    assert.deepEqual(steps, []);
    s.heard('duel-vyhra');
    assert.deepEqual(steps, [Hudba.LEVEL * Hudba.DUCK.level, Hudba.LEVEL]);
});

test('Jen zvuky, Nic a vypnutý zvuk aplikace: hudba nehraje a nic se nestahuje', async () => {
    for (const options of [{ mode: 'zvuky' }, { mode: 'nic' }, { mode: 'vse', sound: false }]) {
        const s = stage(options);
        s.player.sync();
        await settle();
        await s.wait(1000);
        assert.deepEqual([s.on().length, s.fetched.length], [0, 0], JSON.stringify(options));
    }
    const s = stage({ mode: 'hudba' });
    s.player.sync();
    await settle();
    assert.equal(s.on().length, 1);
    s.saved.volba.duel = 'nic';
    s.player.sync();
    assert.equal(s.on().length, 0, 'vypnutí platí hned');
});

test('volba: čtyři možnosti, výchozí Všechno, zvlášť pro každou hru, hra bez hudby jen zapnuto a vypnuto', () => {
    assert.deepEqual(Ui.modesOf('duel').map(mode => mode.name), ['Všechno', 'Jen hudba', 'Jen zvuky', 'Nic']);
    assert.deepEqual(Ui.modesOf('boss').map(mode => [mode.id, mode.effects]), [['vse', true], ['nic', false]]);
    const saved = { volba: { duel: 'nic', conquest: 'nesmysl' } };
    assert.deepEqual([Ui.modeOf(saved, 'duel').id, Ui.modeOf(saved, 'conquest').id, Ui.modeOf(null, 'duel').id], ['nic', 'vse', 'vse']);
    const off = Ui.windowHtml('duel', saved, false);
    assert.match(off, /Zvuk je vypnutý v\u00a0celé aplikaci/);
    assert.doesNotMatch(off, /data-zvuk-volba=/, 'volby se s vypnutým zvukem nenabízejí');
    for (const html of [off, Ui.windowHtml('conquest', saved, true)]) assert.doesNotMatch(html, /…|style="/);
});

test('sound.js: ztlumená hra neozve žádný zvuk ani tón odpovědi, mimo ni znějí dál', () => {
    let quiet = true;
    const heard = [];
    const node = () => ({ connect() {}, start() {}, stop() {}, frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} } });
    class Audio { constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; } createGain() { return node(); } createOscillator() { return node(); } createBuffer() { return {}; } createBufferSource() { return node(); } }
    const store = new Map();
    const sound = Sound.create({ AudioContext: Audio, storage: { getItem: (key) => store.get(key) || null, setItem: (key, value) => store.set(key, value) } });
    sound.mute(() => quiet);
    sound.listen((name) => heard.push(name));
    sound.unlock();
    assert.deepEqual([sound.play('record'), sound.follow('correct')], [false, false]);
    sound.answer(true);
    assert.deepEqual(heard, []);
    quiet = false;
    assert.equal(sound.play('record'), true);
    assert.deepEqual(heard, ['record']);
    assert.ok(sound.audio());
    sound.set({ sound: false });
    assert.equal(sound.audio(), null);
});

test('hudba není v instalační mezipaměti, service worker si ji ale nechá, a nasazení ji zkopíruje', () => {
    const sw = read('sw.js');
    assert.doesNotMatch(sw, /'hudba\//);
    assert.match(sw, /isImage = .*mp3/);
    assert.match(read('.github/workflows/pages.yml'), /cp -r index\.html [^\n]* hudba /);
});

test('stránka licencí uvádí každou skladbu', () => {
    const page = read('licence.html');
    for (const song of JSON.parse(read('hudba/zdroje.json'))) assert.ok(page.includes(`<td>${song.nazev}</td><td>${song.hra}</td>`), song.nazev);
});
