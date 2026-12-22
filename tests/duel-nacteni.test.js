// Karetní duel, načtení až při otevření (duel-nacteni.js, docs/sovicka/85-karetni-duel.md oddíl 85.28): skripty hry nejsou v index.html
// ani v precache service workeru, ale jsou v nasazení a obrazovky v tailwind.config.js; dlaždice jen pro vývojářský účet.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nacteni = require('../duel-nacteni.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('skripty duelu: každý existuje, je v nasazení a není v index.html ani v precache', () => {
    const html = read('index.html');
    const sw = read('sw.js');
    const pages = read('.github/workflows/pages.yml');
    const tailwind = read('tailwind.config.js');
    const all = fs.readdirSync(ROOT).filter(file => /^duel.*\.js$/.test(file) && file !== 'duel-nacteni.js').sort();
    assert.deepEqual([...Nacteni.SCRIPTS].sort(), all, 'SCRIPTS obsahuje všechny skripty duelu');
    for (const file of all) {
        assert.match(pages, new RegExp(`cp [^\\n]* ${file.replace(/\./g, '\\.')}[ \\n]`), `${file} v nasazení`);
        assert.ok(!html.includes(`"${file}"`), `${file} není v index.html`);
        assert.ok(!sw.includes(`'${file}'`), `${file} není v precache`);
        if (file.endsWith('-ui.js')) assert.ok(tailwind.includes(`'./${file}'`), `${file} v tailwind.config.js`);
    }
    // Obrázky hry se do precache nepřidávají (stáhnou se, až když se duel otevře)
    assert.ok(!/'icons\/duel|icons\/duel\/\$\{/.test(sw), 'obrázky duelu nejsou v precache');
});

test('skripty duelu se načítají v pořadí závislostí', () => {
    const order = Nacteni.SCRIPTS;
    for (const file of order) {
        for (const [, dep] of read(file).matchAll(/require\('\.\/(duel[a-z-]*\.js)'\)/g)) {
            assert.ok(order.indexOf(dep) >= 0 && order.indexOf(dep) < order.indexOf(file), `${file} potřebuje ${dep} dřív`);
        }
    }
});

const entry = (over = {}) => {
    const calls = { repaint: 0, admin: 0, toast: [] };
    const deps = {
        uid: () => 'u1', isAdmin: async () => { calls.admin += 1; return true; }, repaint: () => { calls.repaint += 1; }, read: () => null,
        toast: (text) => calls.toast.push(text), busy: () => {}, here: () => true, controller: () => ({}), ...over
    };
    return { calls, api: Nacteni.create(deps) };
};
const settle = () => new Promise(resolve => setTimeout(resolve, 5));

test('dlaždice: jen vývojářský účet, server se ptá jednou', async () => {
    const { api, calls } = entry();
    assert.equal(api.tile(), null, 'než server odpoví, dlaždice není');
    await settle();
    assert.equal(calls.repaint, 1);
    assert.equal(api.tile().text, 'Tvoji tvorové proti lesu a robotům');
    api.tile();
    assert.equal(calls.admin, 1);
});

test('dlaždice: ostatní hráči ji nevidí a otevřít nejde ani přímo', async () => {
    for (const over of [{ isAdmin: async () => false }, { isAdmin: async () => 'ano' }, { uid: () => '' }, { isAdmin: async () => { throw new Error('síť'); } }]) {
        const { api, calls } = entry(over);
        api.tile();
        await settle();
        assert.equal(api.tile(), null);
        assert.equal(api.allowed(), false);
        assert.equal(await api.open(), false);
        assert.equal(calls.repaint, 0);
    }
});

test('dlaždice: po přepnutí účtu se ptá znovu a cizí rozehranou hru nehlásí', async () => {
    let uid = 'u1';
    const { api } = entry({ uid: () => uid, isAdmin: async () => uid === 'u1', read: () => ({ uid: 'u1', game: {} }) });
    api.tile();
    await settle();
    assert.equal(api.tile().text, 'Rozehraná hra na tebe čeká');
    uid = 'u2';
    assert.equal(api.tile(), null);
    await settle();
    assert.equal(api.tile(), null);
    assert.equal(Nacteni.tileText({ uid: 'u1', game: {} }, 'u2'), 'Tvoji tvorové proti lesu a robotům');
});
