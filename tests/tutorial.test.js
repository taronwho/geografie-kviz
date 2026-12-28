// Testy tutoriálu (tutorial.js, docs/sovicka/151-zacatek-a-tutorial.md): kroky a průchody, texty, výběr dalšího kroku, uložený stav.
// Spuštění: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Tutorial = require('../tutorial.js');

const KEY = 'mudrlant.tutorial';
const memory = (initial = {}) => {
    const data = { ...initial };
    return { getItem: (key) => (key in data ? data[key] : null), setItem: (key, value) => { data[key] = String(value); }, removeItem: (key) => { delete data[key]; }, data };
};
const byId = (id) => Tutorial.STEPS.find(step => step.id === id);
const TOUR = ['badge', 'streak', 'quiz', 'games', 'nest', 'play', 'multi', 'progress', 'me', 'end'];
const TRY = ['hint', 'choice', 'result'];
const textsOf = (step) => [step.text, step.signed, step.typed].filter(Boolean);

test('průchody: nováček nejdřív hraje a pak dostane nabídku prohlídky, vejce v tutoriálu není; tlačítko Tutoriál spustí jen prohlídku', () => {
    assert.deepEqual(Tutorial.FLOWS.first, ['hello', ...TRY, 'offer', ...TOUR]);
    assert.deepEqual(Tutorial.FLOWS.full, TOUR);
    assert.deepEqual(Tutorial.FLOWS.question, TRY);
    const ids = Tutorial.STEPS.map(step => step.id);
    assert.equal(new Set(ids).size, ids.length, 'jedinečná id');
    assert.deepEqual([...ids].sort(), [...Tutorial.FLOWS.first].sort(), 'každý krok patří do prvního průchodu');
    assert.deepEqual(Tutorial.flowSteps('full').map(step => step.id), TOUR);
    assert.equal(byId('egg'), undefined);
    assert.doesNotMatch(textsOf(byId('hello')).join(' '), /dárek|vejce/, 'první den je čistě kvízový');
    for (const id of ['hello', 'offer']) assert.equal(byId(id).mode, 'card', id);
});

test('kroky ukazují správné prvky a záložky; prohlídka na záložky opravdu přepne', () => {
    for (const [id, target] of [['badge', '#status-badge'], ['streak', '#streak-chip'], ['quiz', '#home-specials'], ['nest', '#nest-row']]) assert.deepEqual(byId(id).target, [target], id);
    assert.deepEqual(byId('games').target, ['#dnes-hry', '#dnes-all'], 'Hry dne i s řádkem Všechny hry v jednom rámečku');
    assert.equal(byId('nest').alt, '[data-nest-chip]', 'na nízké obrazovce čip Hnízda');
    for (const [id, tab] of [['play', 'hrat'], ['multi', 'souperi'], ['progress', 'postup'], ['me', 'ja']]) {
        assert.equal(byId(id).tab, tab, id);
        assert.deepEqual(byId(id).target, [`[data-nav="${tab}"]`], id);
        assert.equal(byId(id).bare, true, `${id}: záložka se neztlumí, hráč ji vidí`);
    }
    for (const id of ['badge', 'streak', 'quiz', 'games', 'nest', 'end']) assert.equal(byId(id).tab, 'dnes', id);
    assert.ok(byId('hint').target[0].includes('data-action="hint"') && byId('choice').target[0].includes('answer-form'), 'nápověda i psaná odpověď');
    for (const id of ['streak', 'quiz', 'nest', 'multi', 'hint', 'choice']) assert.equal(byId(id).skippable, true, `${id}: bez prvku se vynechá`);
    for (const id of ['badge', 'games', 'play', 'progress', 'me', 'result']) assert.ok(!byId(id).skippable, id);
});

test('texty jsou stručné (nejvýš dvě věty) a říkají to důležité', () => {
    for (const step of Tutorial.STEPS) {
        assert.ok(step.title && step.text, step.id);
        assert.match(step.owl, /^sova-[a-z]+$/, step.id);
        for (const text of textsOf(step)) {
            assert.ok(text.length <= 115, `${step.id}: ${text.length} znaků`);
            assert.ok(text.split(/[.!?](?:\s|$)/).filter(part => part.trim()).length <= 2, `${step.id}: nejvýš dvě věty`);
            assert.doesNotMatch(text, /;|…|\.\.\.|<|style=/, step.id);
        }
        assert.doesNotMatch(`${step.wait || ''} ${step.waitLong || ''}`, /…|\.\.\./, step.id);
    }
    // Co hráč musí vědět: série a ochrana, Všechny hry, duel bez přihlášení, co přihlášení uloží, kde je tutoriál
    assert.match(byId('streak').text, /Plamínek.*Kvíz dne nebo Dnešní otázky.*Štít/);
    assert.match(byId('games').text, /Všechny hry/);
    assert.match(byId('multi').text, /Karetní duel s boty si zahraješ hned.*přihlásíš/);
    for (const word of ['Výzvy', 'Dobývání', 'Turnaje', 'Karetní duel']) assert.ok(byId('multi').signed.includes(word), word);
    assert.match(byId('me').text, /Přihlas se tady, jinak se postup uloží jen v tomhle zařízení/);
    assert.doesNotMatch(byId('me').signed, /[Pp]řihlas/);
    assert.match(byId('end').text, /Tutoriál najdeš kdykoli na záložce Já/);
    // Čistý den je překvapení, vzácnosti a počty tvorů se neprozrazují
    assert.doesNotMatch(Tutorial.STEPS.map(step => textsOf(step).join(' ')).join(' '), /[Čč]istý den|vzácn|legend/);
});

test('text podle hráče: přihlášený a psaní odpovědi', () => {
    assert.equal(Tutorial.textFor(byId('multi')), byId('multi').text);
    assert.equal(Tutorial.textFor(byId('multi'), { signed: true }), byId('multi').signed);
    assert.equal(Tutorial.textFor(byId('choice'), { typed: true, signed: true }), byId('choice').typed);
    assert.equal(Tutorial.textFor(byId('badge'), { signed: true, typed: true }), byId('badge').text);
});

test('další krok: na chybějící prvek se čeká, přeskakují se jen nepovinné kroky', () => {
    const steps = Tutorial.flowSteps('first');
    const at = (id) => Tutorial.FLOWS.first.indexOf(id);
    const plan = (id, ...list) => Tutorial.plan(steps, at(id), (step) => list.includes(step.id));
    assert.deepEqual(plan('hint', 'hint'), { state: 'show', index: at('hint') });
    assert.deepEqual(plan('hint', 'choice'), { state: 'show', index: at('choice') }, 'bez nápovědy se jde na odpověď');
    assert.deepEqual(plan('hint', 'result'), { state: 'show', index: at('result') }, 'zodpovězená otázka: rovnou výsledek');
    assert.deepEqual(plan('hint', 'badge'), { state: 'wait', index: at('hint') }, 'otázka se ještě načítá');
    assert.deepEqual(plan('choice', 'offer', 'badge'), { state: 'wait', index: at('choice') }, 'nepovinný krok nepřeskočí přes povinný výsledek');
    assert.deepEqual(plan('streak', 'games'), { state: 'show', index: at('games') }, 'bez Soutěže dne rovnou Hry dne');
    assert.deepEqual(plan('nest', 'play'), { state: 'show', index: at('play') }, 'bez Hnízda záložka Hrát');
    assert.deepEqual(plan('games', 'nest', 'play'), { state: 'wait', index: at('games') });
    assert.deepEqual(Tutorial.plan(steps, steps.length, () => true), { state: 'finished', index: steps.length });
});

test('počítadlo jde po dílech: otázka 1 až 3, prohlídka 1 až 9, uvítání a závěr bez čísla', () => {
    assert.deepEqual(TRY.map(id => Tutorial.position(id)), [{ n: 1, total: 3 }, { n: 2, total: 3 }, { n: 3, total: 3 }]);
    assert.deepEqual(Tutorial.position('badge'), { n: 1, total: 9 });
    assert.deepEqual(Tutorial.position('me'), { n: 9, total: 9 });
    assert.deepEqual(Tutorial.position('me', ['nest', 'quiz']), { n: 7, total: 7 }, 'co hráč nemá, se nepočítá');
    assert.equal(Tutorial.position('nest', ['nest']), null);
    for (const id of ['hello', 'offer', 'end']) assert.equal(Tutorial.position(id), null, id);
});

test('stav: spouští se jednou, hotový nebo přeskočený se nevrací, hráč s postupem ho nedostane', () => {
    const fresh = memory();
    assert.equal(Tutorial.shouldStart(fresh), true);
    Tutorial.markDone(fresh, 'skipped');
    assert.deepEqual(JSON.parse(fresh.data[KEY]), { how: 'skipped' });
    assert.equal(Tutorial.isDone(fresh), true);
    assert.equal(Tutorial.shouldStart(fresh), false);
    Tutorial.reset(fresh);
    assert.equal(Tutorial.shouldStart(fresh), true);
    const done = memory();
    Tutorial.markDone(done, 'cokoli');
    assert.deepEqual(JSON.parse(done.data[KEY]), { how: 'done' });
    for (const key of ['mudrlant.stats', 'mudrlant.progress', 'mudrlant.history']) assert.equal(Tutorial.shouldStart(memory({ [key]: '{}' })), false, key);
    assert.equal(Tutorial.shouldStart(memory({ [KEY]: 'true' })), false, 'starý zápis = hotovo');
});

test('stav: běžící tutoriál se ukládá podle id kroku a pokračuje i po hraní', () => {
    const store = memory({ 'mudrlant.progress': '{}' });
    Tutorial.markRunning(store, { flow: 'first', at: 'offer' });
    assert.deepEqual(JSON.parse(store.data[KEY]), { how: 'running', v: 2, flow: 'first', at: 'offer' });
    assert.equal(Tutorial.isRunning(store), true);
    assert.equal(Tutorial.isDone(store), false);
    assert.equal(Tutorial.shouldStart(store), true, 'i když hráč mezitím hrál');
    assert.deepEqual(Tutorial.parse(store), { how: 'running', flow: 'first', at: 'offer', off: [] });
    Tutorial.markRunning(store, { flow: 'full', at: 'play', off: ['nest'] });
    assert.deepEqual(Tutorial.parse(store), { how: 'running', flow: 'full', at: 'play', off: ['nest'] });
    // Rozběhnutý tutoriál ze starší verze (číslo kroku): kdo ještě nehrál, začne znovu, ostatní dostanou nabídku prohlídky
    const old = JSON.stringify({ how: 'running', step: 6 });
    assert.deepEqual(Tutorial.parse(memory({ [KEY]: old })), { how: 'running', flow: 'first', at: 'hello', off: [] });
    assert.deepEqual(Tutorial.parse(memory({ [KEY]: old, 'mudrlant.stats': '{}' })), { how: 'running', flow: 'first', at: 'offer', off: [] });
    // Čekání na vejce z verze před 28. 12. 2026 odpoledne (krok už není): nabídka prohlídky
    assert.equal(Tutorial.parse(memory({ [KEY]: JSON.stringify({ how: 'running', v: 2, flow: 'first', at: 'egg' }), 'mudrlant.stats': '{}' })).at, 'offer');
    // Poškozený zápis: neznámý krok, průchod i vynechané kroky
    const odd = JSON.stringify({ how: 'running', v: 2, flow: 'jiny', at: 'nic', off: ['nest', 'badge', 'x', 1] });
    assert.deepEqual(Tutorial.parse(memory({ [KEY]: odd })), { how: 'running', flow: 'first', at: 'hello', off: ['nest'] });
    assert.deepEqual(Tutorial.parse(memory({ [KEY]: JSON.stringify({ how: 'running', v: 2, flow: 'full', at: 'nic' }), 'mudrlant.stats': '{}' })), { how: 'running', flow: 'first', at: 'offer', off: [] });
});

test('úložiště, které chybí nebo vyhazuje výjimky, tutoriál nerozbije', () => {
    const broken = { getItem() { throw new Error('zakázáno'); }, setItem() { throw new Error('zakázáno'); }, removeItem() { throw new Error('zakázáno'); } };
    assert.doesNotThrow(() => { Tutorial.markDone(broken, 'done'); Tutorial.markRunning(broken, { flow: 'first', at: 'hello' }); Tutorial.reset(broken); });
    assert.equal(Tutorial.isDone(broken), false);
    assert.equal(Tutorial.isRunning(broken), false);
    assert.equal(Tutorial.shouldStart(broken), true);
    assert.equal(Tutorial.shouldStart(null), true);
});

test('tutorial.js je zapojený: index.html, service worker, nasazení, Tailwind a app.js; v Hnízdě ustoupí průvodci', () => {
    const root = path.join(__dirname, '..');
    const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
    assert.match(read('index.html'), /<script src="tutorial\.js" defer><\/script>/);
    assert.match(read('sw.js'), /'tutorial\.js'/);
    assert.match(read('.github/workflows/pages.yml'), /\btutorial\.js\b/);
    assert.match(read('tailwind.config.js'), /\.\/tutorial\.js/);
    assert.doesNotMatch(read('tutorial.js'), /setAttribute\(\s*['"]style|<script|style="/, 'bez inline stylů a skriptů (CSP)');
    const setup = read('app.js').match(/Tutorial\.setup\(\{[\s\S]*?\n {4}\}\);/)[0];
    for (const dep of ['tab:', 'goTab:', 'canPlay:', 'answered:', 'play:', 'signed:', 'toast:', 'hush:']) assert.ok(setup.includes(dep), dep);
    for (const file of ['nest-pruvodce-ui.js', 'nest-ohlaseni-ui.js', 'nest-realvejce-ui.js']) assert.match(read(file), /MudrlantTutorial\.isBusy\(\)/, file);
});
