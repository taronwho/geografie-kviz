// Zvuky kvízů a her (oddíl 170): každý vybraný zvuk má soubor a zapsaný zdroj, někde se hraje, stahuje se jen skupina otevřené hry,
// zvuk po odpovědi počká na tón správně a nehromadí se
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Zvuky = require('../zvuky.js');
const Sound = require('../sound.js');
const Hra = require('../zvuky-hra-ui.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const GROUPS = ['otazky', 'vysledky', 'retez', 'razeni', 'vahy', 'hadej', 'mapa', 'skladacka', 'tajemna', 'boss', 'dobyvani', 'sazky', 'turnaj', 'pulnoc', 'pas', 'den', 'pratele'];
const NAMES = GROUPS.flatMap(Zvuky.namesOf);
const SOURCES = JSON.parse(read('zvuky/zdroje-kviz.json'));

test('62 vybraných zvuků, 17 z nich ve dvou podobách, a zdroj ke každému souboru', () => {
    assert.equal(NAMES.length, 62);
    assert.equal(NAMES.filter(name => Zvuky.FILES[name].takes === 2).length, 17);
    const files = NAMES.flatMap(Zvuky.pathsOf).map(file => file.replace('zvuky/', '')).sort();
    assert.deepEqual([...new Set(SOURCES.map(row => row.soubor))].sort(), files);
    for (const row of SOURCES) {
        assert.ok(['CC0 1.0', 'placený plán ElevenLabs', 'vlastní'].includes(row.licence), `${row.id}: ${row.licence}`);
        if (row.licence === 'CC0 1.0') assert.ok(row.autor && row.nazev && /^https:\/\/(freesound|opengameart)\.org\//.test(row.stranka), row.id);
    }
    const total = files.reduce((sum, file) => sum + fs.statSync(path.join(ROOT, 'zvuky', file)).size, 0);
    assert.ok(total <= 1300000, `${total} B`);
});

test('každý zvuk se ve hře někde hraje (Dobývání volá conquest*.js)', () => {
    const code = fs.readdirSync(ROOT).filter(name => name.endsWith('.js') && !['zvuky.js', 'sw.js'].includes(name)).map(read).join('\n');
    for (const name of NAMES.filter(entry => !entry.startsWith('dobyvani-'))) assert.ok(code.includes(`'${name}'`), `${name} se nikde nehraje`);
    for (const [, name] of code.matchAll(new RegExp(`'((?:${GROUPS.join('|')})-[a-z0-9-]+)'\\)`, 'g'))) {
        if (new RegExp(`(?:play|follow|sound)\\('${name}'\\)`).test(code)) assert.ok(name in Zvuky.FILES, name);
    }
    for (const group of [...Hra.EARLY, ...Object.values(Hra.SCREENS).flat()]) assert.ok(Zvuky.namesOf(group).length, group);
});

test('řada správných odpovědí: třetí, pátá a každá další, série dní má přednost, chyba řadu přeruší', () => {
    const heard = [];
    const hra = Hra.create({ Sound: { follow: (name) => heard.push(name), prepare() {} }, screen: () => 'round', dnes: () => null, today: () => '2026-12-29', readJson: () => null, writeJson() {}, doc: null, setTimeout: () => 0 });
    for (const ok of [true, true, true, true, true, true, false, true, true, true]) hra.answered(ok);
    hra.answered(true, { day: true });
    assert.deepEqual(heard, ['otazky-serie3', 'otazky-serie5', 'otazky-serie5', 'otazky-serie3', 'vysledky-serie-dne']);
});

test('stahuje se po skupinách: společné chvíli po spuštění, zvuky hry až s jejím otevřením a jen jednou', () => {
    const groups = [];
    const timers = [];
    const hra = Hra.create({ Sound: { follow() {}, prepare: (group) => groups.push(group) }, screen: () => '', dnes: () => null, today: () => '', readJson: () => null, writeJson() {}, doc: null, setTimeout: (fn) => timers.push(fn) });
    hra.screen('home');
    assert.deepEqual(groups, []);
    timers.forEach(fn => fn());
    assert.deepEqual(groups, Hra.EARLY);
    hra.screen('chain');
    hra.screen('chain');
    assert.deepEqual(groups.slice(Hra.EARLY.length), ['retez']);
});

test('dohraná hra dne, poslední hra, výsledek zápasu a nová výzva zazní jednou', () => {
    const heard = [];
    const store = {};
    let seen = { day: 'd', keys: ['kviz'] };
    let now = { done: [{ key: 'kviz' }, { key: 'vahy' }], total: 3 };
    const hra = Hra.create({ Sound: { follow: (name) => heard.push(name), prepare() {} }, screen: () => '', dnes: () => ({ seen: () => seen, collect: () => now }), today: () => 'd',
        readJson: (key) => store[key] || null, writeJson: (key, value) => { store[key] = value; }, doc: null, setTimeout: (fn) => fn() });
    hra.gameDone();
    seen = { day: 'd', keys: ['kviz', 'vahy'] };
    hra.gameDone();
    now = { done: [{ key: 'kviz' }, { key: 'vahy' }, { key: 'razeni' }], total: 3 };
    hra.gameDone();
    hra.tournament('t', { step: 'waiting', matchId: 'm' });
    hra.tournament('t', { step: 'won', matchId: 'm' });
    hra.tournament('t', { step: 'won', matchId: 'm' });
    hra.tournament('t', { step: 'lost', matchId: 'n' });
    hra.tournament('t', { step: 'won', matchId: 'f', final: true });
    hra.incoming(['a']);
    hra.incoming(['a']);
    hra.incoming(['a', 'b']);
    assert.deepEqual(heard, ['den-hra-hotova', 'den-vse-hotovo', 'turnaj-postup', 'turnaj-vyrazeni', 'turnaj-vitez', 'pratele-vyzva', 'pratele-vyzva']);
});

// Zvukový kontext s ručně posouvaným časem: zvuk ze souboru trvá 1 s, tón správně asi 0,2 s
const audio = async () => {
    const log = { sources: [], tones: 0 };
    class Context {
        constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; log.ctx = this; }
        resume() { return Promise.resolve(); }
        createGain() { return { gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {} }; }
        createOscillator() { log.tones += 1; return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
        createBuffer() { return { silent: true }; }
        createBufferSource() { const source = { playbackRate: { value: 1 }, connect() {}, start() { if (!source.buffer.silent) log.sources.push(source.buffer.data); }, stop() {} }; return source; }
        decodeAudioData(data) { return Promise.resolve({ duration: 1, data }); }
    }
    const files = Zvuky.create({ fetch: async (url) => ({ ok: true, arrayBuffer: async () => url }), random: () => 0 });
    const sound = Sound.create({ files, AudioContext: Context, navigator: {}, storage: { getItem: () => null, setItem() {} }, document: { addEventListener() {} } });
    sound.unlock();
    await sound.prepare('retez');
    await sound.prepare('otazky');
    await new Promise(resolve => setImmediate(resolve));
    return { sound, log };
};

test('článek řetězu zazní až po tónu správně, pozdní zvuky se vynechají a tón nic nezdrží', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { sound, log } = await audio();
    const step = (ms) => { log.ctx.currentTime += ms / 1000; t.mock.timers.tick(ms); };
    sound.play('correct');
    assert.equal(sound.follow('retez-clanek'), true);
    assert.deepEqual(log.sources, [], 'ještě zní tón');
    step(250);
    assert.deepEqual(log.sources, ['zvuky/retez-clanek.mp3']);
    // Rychlé klepání: čeká jen pár zvuků, zbytek se vynechá
    const taken = Array.from({ length: 8 }, () => sound.follow('otazky-serie5')).filter(Boolean).length;
    assert.ok(taken < 4, `ve frontě ${taken}`);
    const tones = log.tones;
    assert.equal(sound.play('correct'), true, 'tón odpovědi na frontu nečeká');
    assert.ok(log.tones > tones);
    for (let i = 0; i < 60; i += 1) step(100);
    assert.ok(log.sources.length <= 1 + taken);
});

test('zvuk bez souboru a bez náhradního tónu mlčí, s náhradním zazní dosavadní tón', () => {
    for (const name of NAMES) assert.ok(Zvuky.FILES[name].tone === null || Sound.SOUNDS[Zvuky.FILES[name].tone], name);
    assert.equal(Zvuky.FILES['vysledky-uroven'].tone, 'level');
    assert.equal(Zvuky.FILES['skladacka-zapadne'].tone, 'snap');
    assert.equal(Zvuky.FILES['retez-clanek'].tone, null, 'tón správně už zazněl');
});
