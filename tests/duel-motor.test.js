// Balíky Karetního duelu pro server (scripts/duel-motor.js, docs/sovicka/98-duel-proti-lidem.md oddíl 98.20): vzniknou ze zdrojových
// souborů beze změny, hrají na znak stejně jako zdrojové soubory a nesahají na nic kromě předaného objektu.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Motor = require('../scripts/duel-motor.js');
const Server = require('../duel-server.js');
const Duel = require('../duel.js');
const Boti = require('../duel-boti.js');
const Vyber = require('../duel-vyber-ui.js');
const Priprava = require('../duel-priprava.js');
const core = require('../quiz-core.js');
const { DAY, playerNest, nestOf } = require('./duel-lide-hnizdo.js');

const ROOT = path.join(__dirname, '..');
const built = Motor.build();
const box = Motor.loadBox(built.motor.code);
const prep = Motor.loadBox(built.priprava.code);

test('v balíku je přesný text zdrojových souborů a z quiz-core.js jen náhoda ze semínka', () => {
    assert.deepEqual(Motor.filesFor('duel-server.js'), ['quiz-core.js', 'duel-katalog.js', 'duel-okruhy.js', 'duel.js', 'nest-partak.js', 'duel-server.js']);
    for (const [kind, entry] of Object.entries(Motor.ENTRIES)) {
        const files = Motor.filesFor(entry);
        assert.equal(files.at(-1), entry);
        for (const file of files.filter(f => f !== 'quiz-core.js')) assert.ok(built[kind].code.includes(fs.readFileSync(path.join(ROOT, file), 'utf8').trimEnd()), `${file} v balíku ${kind}`);
    }
    assert.ok(built.motor.code.length < 200 * 1024, `engine má ${built.motor.code.length} B`);
    assert.deepEqual(Object.keys(box.MudrlantCore), ['createSeededRandom']);
    const [a, b] = [box.MudrlantCore.createSeededRandom('zkouška'), core.createSeededRandom('zkouška')];
    for (let i = 0; i < 50; i++) assert.equal(a(), b());
});

test('otisk je z obsahu: stejné soubory dají stejný název, jiný obsah jiný', () => {
    assert.match(built.motor.file, /^duel-motor-[0-9a-f]{32}\.js$/);
    assert.deepEqual(Motor.build(), built);
    assert.notEqual(Motor.hashOf(`${built.motor.code} `), built.motor.otisk);
});

// Celá hra dvou botů přes rozhodčího: akce i zprávy z balíku a ze zdrojových souborů se musí shodnout na znak
const sides = (seed) => ['Karel', 'Jana'].map((name, side) => {
    const nest = side ? nestOf({}) : playerNest();
    const choice = Vyber.autofill(nest, DAY, { seed: `${seed}${side}`, pick: null, picks: [], others: [], looks: {} });
    const mine = Priprava.prepare(JSON.parse(JSON.stringify(nest)), DAY, `${seed}${side}`, choice);
    const theirs = prep.MudrlantDuelPriprava.prepare(JSON.parse(JSON.stringify(nest)), DAY, `${seed}${side}`, choice);
    assert.equal(mine.error, undefined);
    assert.deepEqual(JSON.parse(JSON.stringify(theirs)), JSON.parse(JSON.stringify(mine)), 'ověřený balíček z balíku a ze zdrojů');
    return { name, ...mine.side };
});
const playOut = (S, seed) => {
    const log = [];
    let now = 1000;
    let { game, out } = S.newGame({ seed, first: 0, now, sides: sides(seed) });
    log.push(out);
    const go = (side, action) => { now += 700; const r = S.act(game, side, action, now, { heard: [now, now], seed: `${seed}${now}` }); assert.equal(r.error, '', JSON.stringify(action)); game = r.game; log.push(r.out, r.answers); };
    for (let n = 0; n < 900 && !game.over; n++) {
        const { st } = game;
        const side = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
        if (st.phase === 'mulligan') go(side, { type: 'mulligan', cards: [] });
        else if (st.phase === 'topic') {
            go(side, { type: 'topic', i: n % 3 });
            const o = game.st.q.opts[game.st.q.pick];
            go(side, { type: 'question', correct: n % 4, data: { topic: o.t, id: `Q${n}`, title: 'Otázka', choices: ['A', 'B', 'C', 'D'].map(label => ({ label })) } });
            if (game.st.p[side].adv > 0) go(side, { type: 'advice' });
            go(side, { type: 'answer', i: n % 3 ? game.q.ok : 0 });
        } else go(side, Boti.botAction(Duel.view(st, side), side, 'mudrlant'));
    }
    assert.ok(game.over, 'hra skončila');
    return { log, game };
};
test('hra z balíku je na znak stejná jako hra ze zdrojových souborů', () => {
    for (const seed of ['prvni', 'druha', 'treti']) {
        const mine = playOut(Server.create(), seed);
        const theirs = playOut(box.MudrlantDuelServer.create(), seed);
        assert.ok(mine.log.length > 40);
        assert.equal(JSON.stringify(theirs), JSON.stringify(mine));
    }
});

test('kód z balíku nesahá na globální věci: dostane jen prázdný objekt', () => {
    for (const code of [built.motor.code, built.priprava.code]) {
        const before = Object.keys(globalThis).length;
        const own = Motor.loadBox(code);
        assert.ok(Object.keys(own).every(key => key.startsWith('Mudrlant')), Object.keys(own).join(' '));
        assert.equal(Object.keys(globalThis).length, before);
    }
});

test('nasazení: balíky, rejstřík i otisk pro telefon, staré balíky zmizí a pages.yml je vyrobí před otisky souborů', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'duel-motor-'));
    try {
        fs.writeFileSync(path.join(dir, `duel-motor-${'0'.repeat(32)}.js`), 'starý');
        const { index } = Motor.write(dir);
        assert.deepEqual(fs.readdirSync(dir).sort(), ['duel-motor.json', built.motor.file, built.priprava.file, 'duel-verze.js'].sort());
        assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'duel-motor.json'), 'utf8')), { motor: built.motor.otisk, priprava: built.priprava.otisk });
        for (const kind of ['motor', 'priprava']) assert.equal(Motor.hashOf(fs.readFileSync(path.join(dir, Motor.fileOf(kind, index[kind])), 'utf8')), index[kind]);
        assert.deepEqual(require(path.join(dir, 'duel-verze.js')), { MOTOR: index.motor, PRIPRAVA: index.priprava });
        assert.deepEqual(require('../duel-verze.js'), { MOTOR: '', PRIPRAVA: '' }, 'v repozitáři jsou prázdné');
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/pages.yml'), 'utf8');
    assert.ok(yml.indexOf('node scripts/duel-motor.js _site/app') > yml.indexOf('_site/app/sw.js'));
    assert.ok(yml.indexOf('node scripts/duel-motor.js _site/app') < yml.indexOf('node scripts/precache-manifest.js _site/app'));
});
