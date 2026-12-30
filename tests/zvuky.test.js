// Zvuky ze souborů (zvuky.js, oddíly 96 a 165): soubory existují, jsou malé a mají zapsaný zdroj s licencí pro komerční použití,
// zahrají hned, bez souboru zazní náhradní tón, s vypnutými zvuky se nic nestahuje, naráz hrají nejvýš tři, soupeřovy karty zní tišeji
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Zvuky = require('../zvuky.js');
const Sound = require('../sound.js');
const K = require('../duel-katalog.js');
const Licence = require('../licence.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const settle = () => new Promise(resolve => setImmediate(resolve));

const fakeContext = () => {
    const log = { sources: [], gains: [], filters: [], tones: 0, decoded: 0 };
    class Context {
        constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; log.ctx = this; }
        resume() { return Promise.resolve(); }
        suspend() { this.state = 'suspended'; return Promise.resolve(); }
        createGain() { const node = { gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() { node.faded = true; } }, connect() {} }; log.gains.push(node); return node; }
        createBiquadFilter() { const node = { frequency: { value: 0 }, connect() {} }; log.filters.push(node); return node; }
        createOscillator() { log.tones += 1; return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
        createBuffer() { return { silent: true }; }
        createBufferSource() { const source = { playbackRate: { value: 1 }, connect() {}, start() { if (!source.buffer.silent) log.sources.push(source); }, stop() { source.stopped = true; } }; return source; }
        decodeAudioData(data) { log.decoded += 1; return data === 'vadný' ? Promise.reject(new Error('vadný')) : Promise.resolve({ duration: 1, data }); }
    }
    return { Context, log };
};
const make = ({ prefs = {}, env = {}, reply = (url) => ({ ok: true, arrayBuffer: async () => url }) } = {}) => {
    const { Context, log } = fakeContext();
    const urls = [];
    const files = Zvuky.create({ fetch: async (url) => { urls.push(url); return reply(url); }, random: () => 0.5 });
    const data = { [Sound.KEY]: JSON.stringify(prefs) };
    const sound = Sound.create({ ...env, files, AudioContext: Context, navigator: {}, storage: { getItem: (key) => data[key] || null, setItem: (key, value) => { data[key] = value; } }, document: { addEventListener() {} } });
    return { sound, log, urls };
};

const SOURCES = JSON.parse(read('zvuky/zdroje-duel.json'));
test('každý zvuk má malý soubor a existující náhradní tón', () => {
    const wanted = Object.keys(Zvuky.FILES).flatMap(Zvuky.pathsOf);
    let total = 0;
    for (const file of wanted) {
        const { size } = fs.statSync(path.join(ROOT, file));
        if (/^zvuky\/(duel|kviz)-/.test(file)) total += size;
        assert.ok(size > 1000 && size < 40000, `${file}: ${size} B`);
    }
    assert.ok(total <= 700000, `zvuky duelu mají dohromady ${total} B`);
    assert.deepEqual(fs.readdirSync(path.join(ROOT, 'zvuky')).filter(name => name.endsWith('.mp3')).map(name => `zvuky/${name}`).sort(), [...wanted].sort(), 've složce nic nepřebývá');
    for (const [name, file] of Object.entries(Zvuky.FILES)) {
        assert.ok(file.tone === null || Sound.SOUNDS[file.tone], `${name}: náhradní tón ${file.tone}`);
        assert.ok(file.gain > 0 && file.gain <= 0.8 && file.rank >= 1, name);
    }
});

test('každý zvuk má zapsaný zdroj a licenci, která dovoluje komerční použití', () => {
    assert.deepEqual(Object.keys(SOURCES.zvuky).sort(), [...Zvuky.namesOf('duel'), ...Zvuky.namesOf('kviz')].sort());
    for (const [name, sound] of Object.entries(SOURCES.zvuky)) {
        for (const option of ['A', 'B']) {
            assert.ok(sound[option].length, `${name} ${option}`);
            for (const file of sound[option]) {
                const source = SOURCES.nahravky[file];
                assert.ok(source, `${name}: ${file}`);
                assert.match(source.licence, /^(CC0 1\.0|ElevenLabs)/, file);
                assert.ok(fs.existsSync(path.join(ROOT, 'branding/zvuky', source.soubor)), source.soubor);
            }
        }
    }
    assert.doesNotMatch(read('zvuky/zdroje-duel.json'), /[?&](?:X-|sig|token|Expires)|@[a-z]+\.[a-z]/i, 'žádné podepsané adresy ani e-mail');
});

test('stránka Zdroje a licence ukazuje zvuky duelu i kvízů', () => {
    const [, duel, kviz] = Licence.SOUND_LISTS.map(({ file, html }) => html(JSON.parse(read(file))));
    for (const name of Object.keys(SOURCES.zvuky)) assert.ok(duel.includes(`data-sound="${name}"`), name);
    assert.match(duel, /Kenney \(kenney\.nl\), <a href="https:\/\/kenney\.nl/);
    assert.match(duel, /publicdomain\/zero\/1\.0/);
    for (const row of JSON.parse(read('zvuky/zdroje-kviz.json'))) if (row.autor) assert.ok(kviz.includes(row.stranka), row.id);
    for (const html of [duel, kviz]) assert.doesNotMatch(html, /undefined|null/);
    assert.match(read('licence.html'), /zdroje-duel\.json[\s\S]*zdroje-kviz\.json/);
});

test('duel hraje jen zvuky, které existují, každý soubor se někde použije a obyčejné tóny nezbyly', () => {
    const code = fs.readdirSync(ROOT).filter(name => /^duel.*\.js$/.test(name)).map(read).join('\n');
    const used = new Set([...code.matchAll(/'((?:duel|kviz)-[a-z-]+)'/g)].map(m => m[1]).filter(name => name in Zvuky.FILES));
    const places = Object.keys(K.OTHERS).filter(id => K.OTHERS[id].k === 'prostredi');
    for (const id of places) { const own = K.OTHERS[id].zvuk || id; assert.ok(`duel-${own}` in Zvuky.FILES, `Prostředí ${id} nemá zvuk`); used.add(`duel-${own}`); }
    assert.match(code, /fx\.sound\(`duel-\$\{K\.OTHERS\[step\.card\.id\]\.zvuk \|\| step\.card\.id\}`\)/, 'Prostředí má zvuk podle svého jména');
    for (const name of [...Zvuky.namesOf('duel'), ...Zvuky.namesOf('kviz')]) assert.ok(used.has(name), `${name} se nikde nehraje`);
    const played = [...code.matchAll(/(?:\bsound(?:\.play)?|playHere)\(([^();]*)\)/g)].flatMap(m => [...m[1].matchAll(/'([a-zA-Z-]+)'/g)].map(x => x[1])).filter(name => name !== 'win');
    assert.ok(played.length > 40, `našlo se ${played.length} volání`);
    for (const name of played) assert.ok(name in Zvuky.FILES, `${name}: v duelu hrají jen zvuky ze souborů`);
    assert.match(code, /sound\.prepare\('duel'\); deps\.sound\.prepare\('kviz'\)/, 'zvuky se stáhnou s otevřením duelu');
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
    assert.match(log.sources[0].buffer.data, /^zvuky\/duel-dopad-[123]\.mp3$/);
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
    assert.ok(log.gains.some(gain => gain.faded), 'a neskončil useknutě, ale ztichl');
    sound.play('duel-lizni');
    assert.equal(log.sources.length, 4, 'slabší než všechny hrající se vynechá');
    log.ctx.currentTime = 5;
    sound.play('duel-lizni');
    assert.equal(log.sources.length, 5, 'po dohrání je zase místo');
});

test('ztlumení ukončí jen zvuk toho jména a neskončí ho useknutě', async () => {
    const { sound, log } = make();
    sound.unlock();
    await sound.prepare('duel');
    await settle();
    sound.play('duel-utok');
    sound.play('duel-zasah');
    sound.hush('duel-utok', 0.3);
    assert.deepEqual(log.sources.map(source => Boolean(source.stopped)), [true, false]);
    assert.equal(log.gains.filter(gain => gain.faded).length, 1);
    sound.hush('neznamy');
    sound.hush('duel-utok');
});

test('karta soupeře zní tišeji a bez výšek, stejná podoba nezazní dvakrát po sobě', async () => {
    const { sound, log } = make();
    sound.unlock();
    await sound.prepare('duel');
    await settle();
    sound.play('duel-dopad');
    const near = log.gains[log.gains.length - 1].gain.value;
    assert.equal(log.filters.length, 0);
    sound.play('duel-dopad', { far: true });
    assert.ok(log.gains[log.gains.length - 1].gain.value < near * 0.7);
    assert.equal(log.filters[0].type, 'lowpass');
    assert.notEqual(log.sources[0].buffer.data, log.sources[1].buffer.data);
});

test('jedna odpověď, jeden zvuk: soubor jen v duelu, v kvízech tón', async () => {
    for (const name of Object.values(Sound.QUIZ)) assert.ok(name in Zvuky.FILES, name);
    const quiz = make();
    quiz.sound.unlock();
    await quiz.sound.prepare('kviz');
    await settle();
    quiz.sound.answer(true);
    assert.ok(quiz.log.tones > 0 && !quiz.log.sources.length, 'kvíz hraje tónem');
    const { tones } = quiz.log;
    quiz.sound.answer(true, { real: true });
    assert.equal(quiz.log.tones, tones, 'v duelu tón nezní');
    assert.deepEqual(quiz.log.sources.map(x => x.buffer.data), ['zvuky/kviz-spravne.mp3']);
    assert.match(read('app.js'), /Sound\.answer\(correct, \{ real: true \}\)/);
});

test('nasazení: skript před sound.js, složka zvuky a mezipaměť', () => {
    const page = read('index.html');
    assert.ok(page.indexOf('src="zvuky.js"') > 0 && page.indexOf('src="zvuky.js"') < page.indexOf('src="sound.js"'));
    assert.match(read('.github/workflows/pages.yml'), / icons zvuky topics data fonts _site\/app\//);
    assert.match(read('sw.js'), /'zvuky\.js', 'sound\.js'/);
    for (const file of ['sw.js', 'scripts/precache-manifest.js']) assert.match(read(file), /\|mp3\)\$/, `${file}: zvuky se ukládají jako obrázky`);
});
