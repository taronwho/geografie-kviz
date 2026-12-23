// Obrázky Karetního duelu předem (duel-predem.js, docs/sovicka/85-karetni-duel.md oddíl 85.42)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const load = () => { delete require.cache[require.resolve('../duel-predem.js')]; return require('../duel-predem.js'); };
const size = (list) => list.reduce((sum, url) => sum + fs.statSync(path.join(ROOT, url)).size, 0);

test('seznam: všechny obrázky z icons/duel právě jednou, na mobilních datech jen ty z každé hry', () => {
    const Predem = load();
    const all = Predem.urls();
    const files = fs.readdirSync(path.join(ROOT, 'icons/duel')).filter(name => !['dlazdice.webp', 'uvod.webp'].includes(name)).map(name => `icons/duel/${name}`);
    assert.deepEqual([...all].sort(), files.sort(), 'nový obrázek duelu patří do duel-predem.js (dlaždice je v precache, uvod.webp se nikde neukazuje)');
    assert.equal(new Set(all).size, all.length);
    const core = Predem.urls(true);
    assert.deepEqual(all.slice(0, core.length), core, 'nejdřív to, co je vidět hned');
    assert.ok(size(core) < 900000, `${size(core)}`);
    assert.ok(size(all) < 3200000, `${size(all)}`);
});

const env = (over = {}) => {
    const asked = [];
    return {
        asked, document: { baseURI: 'https://x.cz/app/' }, fetch: (url) => { asked.push(url); return Promise.resolve({ ok: true, blob: () => Promise.resolve() }); },
        navigator: { serviceWorker: { controller: {} }, connection: {} },
        caches: { keys: () => Promise.resolve(['a']), open: () => Promise.resolve({ keys: () => Promise.resolve([{ url: 'https://x.cz/app/icons/duel/plocha-den.webp' }]) }) },
        ...over
    };
};

test('stahování: jen co chybí, jednou za spuštění', async () => {
    const Predem = load();
    const e = env();
    assert.equal(await Predem.start(e), Predem.urls().length - 1);
    assert.ok(!e.asked.includes('icons/duel/plocha-den.webp') && e.asked.includes('icons/duel/plocha-noc.webp'));
    assert.equal(await Predem.start(e), 0, 'podruhé už nic');
});

test('stahování: mobilní data jen základ, úspora dat, test v prohlížeči a stránka bez service workeru nic', async () => {
    const mobile = env({ navigator: { serviceWorker: { controller: {} }, connection: { type: 'cellular' } } });
    const Predem = load();
    assert.equal(await Predem.start(mobile), Predem.urls(true).length - 1);
    for (const navigator of [{ serviceWorker: { controller: {} }, connection: { saveData: true } }, { serviceWorker: { controller: {} }, webdriver: true }, { serviceWorker: { controller: null } }, {}]) {
        const e = env({ navigator });
        assert.equal(await load().start(e), 0);
        assert.deepEqual(e.asked, []);
    }
    // Dokud stránku service worker neřídí, zkusí se to příště znovu
    const later = load();
    await later.start(env({ navigator: { serviceWorker: { controller: null } } }));
    assert.ok(await later.start(env()) > 100);
});
