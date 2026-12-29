// Zvuky ze souborů (zvuky.js, oddíl 96): soubory existují a jsou malé, zahrají hned, bez souboru zazní náhradní tón, s vypnutými
// zvuky se nic nestahuje, naráz hrají nejvýš tři
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Zvuky = require('../zvuky.js');
const Sound = require('../sound.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const settle = () => new Promise(resolve => setImmediate(resolve));

const fakeContext = () => {
    const log = { sources: [], tones: 0, decoded: 0 };
    class Context {
        constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; log.ctx = this; }
        resume() { return Promise.resolve(); }
        suspend() { this.state = 'suspended'; return Promise.resolve(); }
        createGain() { return { gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
        createOscillator() { log.tones += 1; return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
        createBuffer() { return { silent: true }; }
        createBufferSource() { const source = { playbackRate: { value: 1 }, connect() {}, start() { if (!source.buffer.silent) log.sources.push(source); }, stop() { source.stopped = true; } }; return source; }
        decodeAudioData(data) { log.decoded += 1; return data === 'vadný' ? Promise.reject(new Error('vadný')) : Promise.resolve({ duration: 1, data }); }
    }
    return { Context, log };
};
const make = ({ prefs = {}, reply = (url) => ({ ok: true, arrayBuffer: async () => url }) } = {}) => {
    const { Context, log } = fakeContext();
    const urls = [];
    const files = Zvuky.create({ fetch: async (url) => { urls.push(url); return reply(url); }, random: () => 0.5 });
    const data = { [Sound.KEY]: JSON.stringify(prefs) };
    const sound = Sound.create({ files, AudioContext: Context, navigator: {}, storage: { getItem: (key) => data[key] || null, setItem: (key, value) => { data[key] = value; } }, document: { addEventListener() {} } });
    return { sound, log, urls };
};

test('každý zvuk má malý soubor a existující náhradní tón', () => {
    const wanted = Object.keys(Zvuky.FILES).flatMap(Zvuky.pathsOf);
    for (const file of wanted) {
        const { size } = fs.statSync(path.join(ROOT, file));
        assert.ok(size > 1000 && size < 40000, `${file}: ${size} B`);
    }
    assert.deepEqual(fs.readdirSync(path.join(ROOT, 'zvuky')).filter(name => name.endsWith('.mp3')).map(name => `zvuky/${name}`).sort(), [...wanted].sort(), 've složce nic nepřebývá');
    for (const [name, file] of Object.entries(Zvuky.FILES)) {
        assert.ok(file.tone === null || Sound.SOUNDS[file.tone], `${name}: náhradní tón ${file.tone}`);
        assert.ok(file.gain > 0 && file.gain <= 0.8 && file.rank >= 1, name);
    }
});

test('duel hraje jen zvuky, které existují, a každý soubor se někde použije', () => {
    const code = fs.readdirSync(ROOT).filter(name => /^duel.*\.js$/.test(name)).map(read).join('\n');
    const used = new Set([...code.matchAll(/'(duel-[a-z-]+)'/g)].map(m => m[1]).filter(name => code.includes(`fx.sound('${name}')`) || new RegExp(`(?:fx\\.sound|sound\\.play)\\([^;]*'${name}'`).test(code)));
    for (const name of used) assert.ok(name in Zvuky.FILES, name);
    for (const name of Zvuky.namesOf('duel')) assert.ok(used.has(name), `${name} se nikde nehraje`);
    for (const [, name] of code.matchAll(/fx\.sound\('([a-zA-Z-]+)'\)/g)) assert.ok(name in Zvuky.FILES || Sound.SOUNDS[name], name);
    assert.match(code, /sound\.prepare\('duel'\)/, 'zvuky se stáhnou s otevřením duelu');
});

test('stažený zvuk zahraje ze souboru, nestažený náhradním tónem', async () => {
    const { sound, log, urls } = make();
    sound.unlock();
    assert.equal(sound.play('duel-dopad'), true, 'před stažením zazní tón');
    assert.ok(log.tones > 0);
    assert.equal(sound.play('duel-utok'), false, 'zvuk bez náhradního tónu mlčí');
    await sound.prepare('duel');
    await settle();
    assert.equal(urls.length, Zvuky.namesOf('duel').flatMap(Zvuky.pathsOf).length);
    const tones = log.tones;
    assert.equal(sound.play('duel-dopad'), true);
    assert.equal(log.tones, tones, 'tón už nezní');
    assert.equal(log.sources.length, 1);
    assert.equal(log.sources[0].buffer.data, 'zvuky/duel-dopad.mp3');
    await sound.prepare('duel');
    assert.equal(urls.length, new Set(urls).size, 'podruhé se nic nestahuje');
});

test('zvuk stažený před prvním klepnutím se rozbalí až s ním', async () => {
    const { sound, log } = make();
    await sound.prepare('duel');
    assert.equal(log.decoded, 0);
    sound.unlock();
    await settle();
    assert.equal(sound.play('duel-vyhra'), true);
    assert.equal(log.sources.length, 1);
});

test('nenačtený nebo vadný soubor nahradí tón a příště se zkusí znovu', async () => {
    const missing = make({ reply: () => ({ ok: false, status: 404 }) });
    missing.sound.unlock();
    await missing.sound.prepare('duel');
    assert.equal(missing.sound.play('duel-zasah'), true);
    assert.ok(missing.log.tones > 0);
    const before = missing.urls.length;
    await missing.sound.prepare('duel');
    assert.equal(missing.urls.length, before * 2);
    const broken = make({ reply: () => ({ ok: true, arrayBuffer: async () => 'vadný' }) });
    broken.sound.unlock();
    await broken.sound.prepare('duel');
    await settle();
    assert.equal(broken.sound.play('duel-zasah'), true);
    assert.equal(broken.log.sources.length, 0);
});

test('vypnuté zvuky nic nestahují, po zapnutí se stáhnou', async () => {
    const { sound, urls } = make({ prefs: { sound: false } });
    await sound.prepare('duel');
    assert.equal(urls.length, 0);
    assert.equal(sound.play('duel-dopad'), false);
    sound.set({ sound: true });
    await settle();
    assert.equal(urls.length, Zvuky.namesOf('duel').flatMap(Zvuky.pathsOf).length);
});

test('naráz hrají nejvýš tři zvuky a slabší ustoupí důležitějšímu', async () => {
    const { sound, log } = make();
    sound.unlock();
    await sound.prepare('duel');
    await settle();
    for (const name of ['duel-utok', 'duel-zasah', 'duel-legenda']) sound.play(name);
    assert.equal(log.sources.length, 3);
    sound.play('duel-vyhra');
    assert.equal(log.sources.length, 4);
    assert.equal(log.sources[0].stopped, true, 'nejslabší (útok) skončil');
    sound.play('duel-lizni');
    assert.equal(log.sources.length, 4, 'slabší než všechny hrající se vynechá');
    log.ctx.currentTime = 5;
    sound.play('duel-lizni');
    assert.equal(log.sources.length, 5, 'po dohrání je zase místo');
});

test('nasazení: skript před sound.js, složka zvuky a mezipaměť', () => {
    const page = read('index.html');
    assert.ok(page.indexOf('src="zvuky.js"') > 0 && page.indexOf('src="zvuky.js"') < page.indexOf('src="sound.js"'));
    assert.match(read('.github/workflows/pages.yml'), / icons zvuky topics data fonts _site\/app\//);
    assert.match(read('sw.js'), /'zvuky\.js', 'sound\.js'/);
    for (const file of ['sw.js', 'scripts/precache-manifest.js']) assert.match(read(file), /\|mp3\)\$/, `${file}: zvuky se ukládají jako obrázky`);
});
