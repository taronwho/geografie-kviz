// Service worker: strategie síť → mezipaměť, nezapisuje do mezipaměti cizí obsah (přihlašovací stránka Wi-Fi), padá na mezipaměť bez sítě.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

const makeWorker = ({ networkResponse, cached = {} }) => {
    const handlers = {};
    const stored = new Map(Object.entries(cached));
    const puts = [];
    const caches = {
        open: async () => ({ put: async (request, response) => { puts.push(request.url); stored.set(request.url, response); }, addAll: async () => {},
            match: async (request) => stored.get(typeof request === 'string' ? `https://app.test/${request}` : request.url) }),
        match: async (request) => stored.get(typeof request === 'string' ? `https://app.test/${request}` : request.url),
        keys: async () => [], delete: async () => true
    };
    const sandbox = {
        self: { location: { origin: 'https://app.test' }, addEventListener: (name, handler) => { handlers[name] = handler; }, skipWaiting: () => {}, clients: { claim: async () => {} } },
        caches, URL, Request: class { constructor(url) { this.url = url; } }, Response: { error: () => ({ error: true }) }, Promise, setTimeout, clearTimeout,
        fetch: async () => { if (networkResponse instanceof Error) throw networkResponse; return networkResponse; }
    };
    vm.runInNewContext(source, sandbox);
    const run = async (url, mode = 'no-cors') => {
        let answer;
        const waits = [];
        handlers.fetch({ request: { method: 'GET', url, mode, clone() { return this; } }, respondWith: (promise) => { answer = promise; }, waitUntil: (promise) => waits.push(promise) });
        const response = await answer;
        await Promise.all(waits);
        return response;
    };
    return { run, puts };
};
const reply = (body, type = 'application/javascript', ok = true) => ({ ok, headers: { get: () => type }, clone() { return this; }, body });

test('sw: dobrý soubor se uloží, přihlašovací HTML místo skriptu ne', async () => {
    const good = makeWorker({ networkResponse: reply('ok') });
    assert.equal((await good.run('https://app.test/app.js')).body, 'ok');
    assert.deepEqual(good.puts, ['https://app.test/app.js']);
    const portal = makeWorker({ networkResponse: reply('<html>Přihlaste se k Wi-Fi', 'text/html; charset=utf-8') });
    await portal.run('https://app.test/app.js');
    await portal.run('https://app.test/data/zemepis.json');
    assert.deepEqual(portal.puts, [], 'HTML se do mezipaměti jako skript nebo data nedostane');
    const page = makeWorker({ networkResponse: reply('<html>', 'text/html') });
    await page.run('https://app.test/', 'navigate');
    assert.equal(page.puts.length, 1, 'stránka aplikace se ukládá');
    const error404 = makeWorker({ networkResponse: reply('x', 'text/plain', false) });
    await error404.run('https://app.test/chybi.js');
    assert.deepEqual(error404.puts, []);
});

test('sw: bez sítě poslouží mezipaměť, cizí adresy a POST se nechytají', async () => {
    const offline = makeWorker({ networkResponse: new TypeError('offline'), cached: { 'https://app.test/app.js': reply('z cache') } });
    assert.equal((await offline.run('https://app.test/app.js')).body, 'z cache');
    const empty = makeWorker({ networkResponse: new TypeError('offline') });
    assert.deepEqual(await empty.run('https://app.test/neznamy.js'), { error: true });
    let intercepted = false;
    const worker = makeWorker({ networkResponse: reply('x') });
    void worker;
    const handlers = {};
    vm.runInNewContext(source, { self: { location: { origin: 'https://app.test' }, addEventListener: (name, handler) => { handlers[name] = handler; } }, caches: {}, URL, Request: class {}, Response: {}, fetch: async () => {} });
    handlers.fetch({ request: { method: 'GET', url: 'https://cs.wikipedia.org/w/api.php', mode: 'cors' }, respondWith: () => { intercepted = true; } });
    handlers.fetch({ request: { method: 'POST', url: 'https://app.test/x', mode: 'cors' }, respondWith: () => { intercepted = true; } });
    assert.equal(intercepted, false);
});

test('sw: soubory aplikace z mezipaměti této verze bez čekání na síť, ostatní přes síť', async () => {
    let fetched = 0;
    const handlers = {};
    const cached = { 'https://app.test/data/zemepis.json': reply('z cache', 'application/json'), 'https://app.test/app.js': reply('starý skript') };
    const open = async () => ({ match: async (request) => cached[typeof request === 'string' ? request : request.url], put: async () => {} });
    vm.runInNewContext(source, {
        self: { location: { origin: 'https://app.test', href: 'https://app.test/' }, addEventListener: (name, handler) => { handlers[name] = handler; } },
        caches: { open, match: async () => undefined }, URL, Request: class { constructor(url) { this.url = url; } }, Response: { error: () => ({ error: true }) }, Promise, setTimeout, clearTimeout,
        fetch: async () => { fetched += 1; return reply('ze sítě', 'application/json'); }
    });
    const run = async (url, mode = 'no-cors') => {
        let answer;
        handlers.fetch({ request: { method: 'GET', url, mode, clone() { return this; } }, respondWith: (promise) => { answer = promise; }, waitUntil: () => {} });
        return answer;
    };
    assert.equal((await run('https://app.test/data/zemepis.json')).body, 'z cache');
    assert.equal((await run('https://app.test/app.js?v=2')).body, 'starý skript');
    assert.equal(fetched, 0, 'data a skript z APP_SHELL se ze sítě znovu nestahují');
    assert.equal((await run('https://app.test/data/fakt.json')).body, 'ze sítě', 'denní zajímavost (mimo APP_SHELL) přes síť');
    assert.equal((await run('https://app.test/data/historie.json')).body, 'ze sítě', 'chybí v mezipaměti → síť');
});

// Hlášení hráče 23. 12. 2026 (obrázky se načítají postupně): hledání s ignoreSearch prochází v prohlížeči celou mezipaměť, takže s 3 000
// uloženými obrázky trvalo Hnízdo 2,7 s, i když se ze sítě nestahovalo nic. Uložený soubor se smí hledat jen přesnou adresou,
// ignoreSearch jen jako poslední možnost bez internetu.
test('sw: uložený soubor se hledá jen přesnou adresou, procházení celé mezipaměti až bez internetu', async () => {
    for (const net of ['on', 'off']) {
        const handlers = {};
        const slow = [];
        const image = (body) => ({ ok: true, status: 200, statusText: 'OK', body, headers: new Map([['content-type', 'image/webp'], ['x-mudrlant-ulozeno', '9e15']]), clone() { return this; }, blob: async () => body });
        const stored = new Map([['https://app.test/icons/hnizdo/sova.webp', image('sova')], ['https://app.test/icons/hnizdo/predek.webp?v=1', image('předek')], ['https://app.test/app.js', image('skript')], ['https://app.test/data/fakt.json', image('fakt')]]);
        const match = async (request, options = {}) => {
            const url = typeof request === 'string' ? new URL(request, 'https://app.test/').href : request.url;
            if (!options.ignoreSearch) return stored.get(url);
            slow.push(url.replace('https://app.test/', ''));
            const found = [...stored.keys()].find(key => key.split('?')[0] === url.split('?')[0]);
            return found ? stored.get(found) : undefined;
        };
        vm.runInNewContext(source, {
            self: { location: { origin: 'https://app.test', href: 'https://app.test/sw.js' }, addEventListener: (name, handler) => { handlers[name] = handler; } },
            caches: { open: async () => ({ match, put: async () => {}, keys: async () => [] }), match },
            URL, Request: class { constructor(url) { this.url = url; } }, Headers: Map, Response: class { constructor(body, init) { Object.assign(this, { body, ok: true, status: 200, headers: init.headers }); } static error() { return { body: 'chyba' }; } },
            Promise, setTimeout, clearTimeout, fetch: async () => { if (net === 'off') throw new TypeError('offline'); return image('ze sítě'); }
        });
        const run = async (url) => {
            let answer;
            handlers.fetch({ request: { method: 'GET', url: `https://app.test/${url}`, mode: 'no-cors' }, respondWith: (promise) => { answer = promise; }, waitUntil: (promise) => promise.catch(() => {}) });
            return (await answer).body;
        };
        assert.equal(await run('icons/hnizdo/sova.webp'), 'sova');
        assert.equal(await run('app.js?v=3'), 'skript', 'soubor základu s parametrem najde bez procházení');
        assert.equal(await run('data/fakt.json?v=3'), net === 'on' ? 'ze sítě' : 'fakt', 'soubor mimo základ jde nejdřív ze sítě');
        assert.deepEqual(slow, [], 'uložené soubory se najdou bez procházení mezipaměti');
        assert.equal(await run('icons/hnizdo/chybi.webp'), net === 'on' ? 'ze sítě' : 'chyba');
        assert.equal(await run('icons/hnizdo/predek.webp'), net === 'on' ? 'ze sítě' : 'předek', 'bez internetu poslouží i soubor s jiným otiskem');
        assert.deepEqual(slow, net === 'on' ? [] : ['icons/hnizdo/chybi.webp', 'icons/hnizdo/predek.webp'], 's internetem se celá mezipaměť neprochází nikdy');
    }
});

// Hlášení hráče 22. 12. 2026 (louka: přes list pod tvorem šev s posunutým obsahem): obrázky Hnízda dává service worker hned z mezipaměti
// obrázků (nový soubor stáhne až na pozadí), ale kód s novým výřezem přední vrstvy platí hned. Adresa vrstvy proto nese výřez (?v=…,
// nest-domovy-ui.js frontSrc) a hledá se přesně: starý soubor uložený bez otisku (nebo s jiným) se nevezme, stáhne se nový.
test('sw: obrázek s otiskem (?v=) se v mezipaměti obrázků hledá přesně, starý soubor bez otisku se nevezme', async () => {
    const handlers = {};
    const fetched = [];
    const at = (file) => `https://app.test/icons/hnizdo/${file}`;
    const image = (body) => ({ ok: true, status: 200, statusText: 'OK', body, headers: new Map([['content-type', 'image/webp']]), clone() { return this; }, blob: async () => body });
    const stored = new Map([[at('domov-louka-den-predek.webp'), image('stará vrstva 800 × 107')], [at('domov-kra-den-predek.webp?v=180-1213-900-1260'), image('vrstva kry')], [at('hnizdo-sova-1.webp'), image('uložená sova')]]);
    const match = async (request, options = {}) => {
        const url = typeof request === 'string' ? request : request.url;
        if (!options.ignoreSearch) return stored.get(url);
        const found = [...stored.keys()].find(key => key.split('?')[0] === url.split('?')[0]);
        return found ? stored.get(found) : undefined;
    };
    vm.runInNewContext(source, {
        self: { location: { origin: 'https://app.test', href: 'https://app.test/sw.js' }, addEventListener: (name, handler) => { handlers[name] = handler; } },
        caches: { open: async () => ({ match, put: async (request, response) => { stored.set(request.url, response); }, keys: async () => [] }), match },
        URL, Request: class { constructor(url) { this.url = url; } }, Headers: Map,
        Response: class { constructor(body, init) { Object.assign(this, { body, ok: true, status: 200, headers: init.headers }); } static error() { return { error: true }; } },
        Promise, setTimeout, clearTimeout,
        fetch: async (request) => { fetched.push(request.url); return image(`ze sítě ${request.url.split('/').pop()}`); }
    });
    const run = async (url) => {
        let answer;
        const waits = [];
        handlers.fetch({ request: { method: 'GET', url, mode: 'no-cors' }, respondWith: (promise) => { answer = promise; }, waitUntil: (promise) => waits.push(promise) });
        const response = await answer;
        await Promise.all(waits);
        return response.body;
    };
    const louka = at('domov-louka-den-predek.webp?v=160-1242-960-1300');
    assert.equal(await run(louka), 'ze sítě domov-louka-den-predek.webp?v=160-1242-960-1300', 'nový výřez: soubor ze sítě, ne stará vrstva');
    assert.equal(await run(louka), 'ze sítě domov-louka-den-predek.webp?v=160-1242-960-1300', 'podruhé z mezipaměti pod adresou s otiskem');
    assert.deepEqual(fetched, [louka], 'ze sítě jen jednou');
    assert.equal(await run(at('domov-kra-den-predek.webp?v=180-1213-900-1260')), 'vrstva kry', 'stejný otisk z mezipaměti bez sítě');
    assert.equal(await run(at('domov-kra-den-predek.webp?v=180-1128-900-1260')), 'ze sítě domov-kra-den-predek.webp?v=180-1128-900-1260', 'jiný otisk: ze sítě');
    assert.equal(await run(at('hnizdo-sova-1.webp')), 'uložená sova', 'obrázek bez otisku z mezipaměti jako dřív');
    assert.equal(fetched.length, 2);
});

// Hlášení hráče 22. 12. 2026 (wyverna: hlava při úsměvu jinou barvou, i když oprava byla den nasazená): uložený obrázek se po nasazení
// porovná se seznamem otisků (obrazky.bin, scripts/precache-manifest.js imageList). Nezměněný se ukáže bez sítě, překreslený hned ze sítě.
const listedWorker = async (t, { list = 'good', net = 'on' } = {}) => {
    const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'sw-obrazky-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    fs.mkdirSync(path.join(dir, 'icons/hnizdo'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'icons/hnizdo/stejny.webp'), 'stejný');
    fs.writeFileSync(path.join(dir, 'icons/hnizdo/novy.webp'), 'nový');
    const { imageList } = require('../scripts/precache-manifest.js');
    const cacheName = source.match(/const CACHE_NAME = '([^']+)'/)[1];
    const bytes = imageList(dir, list === 'other' ? 'mudrlant-jina' : cacheName, []);
    const at = (file) => `https://app.test/icons/hnizdo/${file}`;
    const image = (body, saved = 1) => new Response(body, { status: 200, headers: { 'content-type': 'image/webp', 'x-mudrlant-ulozeno': String(saved) } });
    const stored = new Map([[at('stejny.webp'), image('stejný')], [at('novy.webp'), image('starý')], [at('cerstvy.webp'), image('čerstvý', 9e15)], ['https://app.test/sw-nasazeno', new Response('100')]]);
    const shell = new Map();
    const fetched = [];
    const handlers = {};
    const cacheOf = (map) => ({ match: async (request) => { const hit = map.get(new URL(typeof request === 'string' ? request : request.url, 'https://app.test/').href); return hit && hit.clone(); },
        put: async (request, response) => { map.set(new URL(typeof request === 'string' ? request : request.url, 'https://app.test/').href, response); }, keys: async () => [...map.keys()].map(url => ({ url })), addAll: async () => {},
        delete: async (request) => map.delete(new URL(typeof request === 'string' ? request : request.url, 'https://app.test/').href) });
    vm.runInNewContext(source, {
        self: { location: { origin: 'https://app.test', href: 'https://app.test/sw.js' }, addEventListener: (name, handler) => { handlers[name] = handler; }, crypto: globalThis.crypto, skipWaiting() {} },
        crypto: globalThis.crypto, caches: { open: async (name) => cacheOf(name === 'mudrlant-obrazky-v1' ? stored : shell), match: async () => undefined, keys: async () => [] },
        URL, Headers, Response, Request: class { constructor(url) { this.url = url; } }, Promise, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 40)), clearTimeout, TextEncoder, TextDecoder, DataView, Uint8Array, Uint32Array, decodeURIComponent,
        fetch: async (request, options = {}) => {
            const url = typeof request === 'string' ? request : request.url;
            if (url === 'obrazky.bin') return list === 'none' ? new Response('', { status: 404 }) : new Response(bytes);
            if (url === 'precache.json') return new Response('', { status: 404 });
            fetched.push([url.split('/').pop(), options.cache]);
            if (net === 'off') throw new TypeError('offline');
            if (/smazany/.test(url)) return new Response('', { status: 404 });
            if (net === 'slow') return new Promise(resolve => setTimeout(() => resolve(image('nový')), 200));
            return image('nový');
        }
    });
    let installed;
    handlers.install({ waitUntil: (promise) => { installed = promise; } });
    await installed;
    const run = async (file) => {
        let answer;
        const waits = [];
        handlers.fetch({ request: { method: 'GET', url: at(file), mode: 'no-cors' }, respondWith: (promise) => { answer = promise; }, waitUntil: (promise) => waits.push(promise) });
        const body = await (await answer).text();
        // waitUntil se smí volat i z běžící práce (uložení po doběhlém stažení)
        for (let i = 0; i < waits.length; i++) await waits[i];
        return body;
    };
    // Zpráva stránky service workeru (nest-predem.js po stažení předem)
    const message = async (data) => {
        const waits = [];
        handlers.message({ data, waitUntil: (promise) => waits.push(promise) });
        for (let i = 0; i < waits.length; i++) await waits[i];
    };
    // Otisk obrázku stejně jako v seznamu (sw.js wordOf)
    const word = (file, body) => String(require('node:crypto').createHash('sha1').update(`icons/hnizdo/${file}\n`).update(body).digest().readUInt32BE(0));
    return { run, message, word, fetched, stored, at };
};
test('sw: překreslený obrázek se po nasazení ukáže hned nový, nezměněný bez sítě (obrazky.bin)', async (t) => {
    const w = await listedWorker(t);
    assert.equal(await w.run('stejny.webp'), 'stejný');
    assert.equal(await w.run('cerstvy.webp'), 'čerstvý', 'uložený po nasazení se neověřuje');
    assert.deepEqual(w.fetched, [], 'nezměněný obrázek bez sítě');
    assert.ok(Number((await w.stored.get(w.at('stejny.webp'))).headers.get('x-mudrlant-ulozeno')) > 100, 'ověřený se příště nehlídá');
    assert.equal(await w.run('novy.webp'), 'nový', 'překreslený hned nový, ne starý z mezipaměti');
    assert.deepEqual(w.fetched, [['novy.webp', 'no-cache']]);
    assert.equal(await w.run('novy.webp'), 'nový');
    assert.equal(w.fetched.length, 1, 'podruhé už z mezipaměti');
});
test('sw: uložený obrázek nese otisk v hlavičce, nezměněný se po nasazení neukládá znovu', async (t) => {
    const w = await listedWorker(t);
    assert.equal(await w.run('novy.webp'), 'nový');
    const saved = w.stored.get(w.at('novy.webp'));
    assert.equal(saved.headers.get('x-mudrlant-otisk'), w.word('novy.webp', 'nový'), 'otisk cesty a obsahu jako v obrazky.bin');
    // Obrázek z doby před nasazením, který už otisk má: ukáže se bez sítě a v mezipaměti zůstane týž záznam (dřív se celý přepsal)
    const old = new Response('nový', { status: 200, headers: { 'content-type': 'image/webp', 'x-mudrlant-ulozeno': '1', 'x-mudrlant-otisk': w.word('novy.webp', 'nový') } });
    w.stored.set(w.at('novy.webp'), old);
    w.fetched.length = 0;
    assert.equal(await w.run('novy.webp'), 'nový');
    assert.deepEqual(w.fetched, []);
    assert.equal(w.stored.get(w.at('novy.webp')), old, 'nezměněný obrázek se nepřepisuje');
});
test('sw: zpráva obrazky-obnov stáhne na pozadí překreslené obrázky, smazaný (404) odstraní, jednou za verzi', async (t) => {
    const seed = (w) => {
        const put = (file, body, word) => w.stored.set(w.at(file), new Response(body, { status: 200, headers: { 'content-type': 'image/webp', 'x-mudrlant-ulozeno': '1', ...(word ? { 'x-mudrlant-otisk': word } : {}) } }));
        put('stejny.webp', 'stejný', w.word('stejny.webp', 'stejný'));
        put('novy.webp', 'starý', w.word('novy.webp', 'starý'));
        put('smazany.webp', 'pryč', w.word('smazany.webp', 'pryč'));
        put('cerstvy.webp', 'bez otisku');
    };
    const w = await listedWorker(t);
    seed(w);
    await w.message({ type: 'obrazky-obnov' });
    assert.deepEqual(w.fetched.sort(), [['novy.webp', 'no-cache'], ['smazany.webp', 'no-cache']], 'jen překreslený a smazaný, nezměněný ne');
    assert.equal(await w.stored.get(w.at('novy.webp')).clone().text(), 'nový');
    assert.equal(w.stored.has(w.at('smazany.webp')), false);
    assert.equal(w.stored.has(w.at('stejny.webp')), true);
    assert.ok(w.stored.has('https://app.test/sw-nasazeno'), 'čas nasazení zůstane');
    // Podruhé v téže verzi už nic, ani když mezitím přibyl jiný starý obrázek (ten se vymění, až když se ukáže)
    w.fetched.length = 0;
    seed(w);
    await w.message({ type: 'obrazky-obnov' });
    assert.deepEqual(w.fetched, [], 'jednou za verzi');
    // Bez internetu se nic neztratí a příště se to zkusí znovu
    const off = await listedWorker(t, { net: 'off' });
    seed(off);
    await off.message({ type: 'obrazky-obnov' });
    assert.equal(await off.stored.get(off.at('novy.webp')).clone().text(), 'starý');
    off.fetched.length = 0;
    await off.message({ type: 'obrazky-obnov' });
    assert.ok(off.fetched.length > 0, 'po chybě znovu');
    // Bez seznamu otisků (vývoj) nic
    const none = await listedWorker(t, { list: 'none' });
    seed(none);
    await none.message({ type: 'obrazky-obnov' });
    assert.deepEqual(none.fetched, []);
});
test('sw: překreslený obrázek bez sítě a na slabém signálu poslouží uložený, bez seznamu otisků ověření na pozadí jako dřív', async (t) => {
    assert.equal(await (await listedWorker(t, { net: 'off' })).run('novy.webp'), 'starý');
    const slow = await listedWorker(t, { net: 'slow' });
    assert.equal(await slow.run('novy.webp'), 'starý', 'nečeká déle než NETWORK_WAIT');
    assert.equal(await slow.run('novy.webp'), 'nový', 'doběhlé stažení se uložilo');
    for (const list of ['none', 'other']) {
        const w = await listedWorker(t, { list });
        assert.equal(await w.run('novy.webp'), 'starý', list);
        assert.equal(await w.run('novy.webp'), 'nový', `${list}: na pozadí ověřený`);
    }
});

// Hlášení 30. 11. 2026 („Pořád nic“ – nový inventář se neukázal): nest-album.js byl v předběžném seznamu service workeru, ale nasazení
// (pages.yml) ho nekopírovalo, takže na webu vracel 404, instalace nového service workeru selhala a telefony zůstaly na staré verzi.
// Každý soubor z kořene repa, který service worker předem ukládá, musí nasazení kopírovat.
test('nasazení (pages.yml) kopíruje všechny soubory z předběžného seznamu service workeru', () => {
    const root = path.join(__dirname, '..');
    const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'pages.yml'), 'utf8');
    const copied = new Set((workflow.match(/cp -r ([^\n]+) _site\/app\//) || [, ''])[1].split(/\s+/));
    const listed = [...new Set((source.match(/'\.?\/?[\w.-]+\.(?:js|css|html|json|webmanifest)'/g) || []).map(entry => entry.replace(/^'\.?\/?|'$/g, '')))]
        .filter(file => fs.existsSync(path.join(root, file)) && !file.includes('/'));
    assert.ok(listed.length > 20, `${listed.length} souborů`);
    // version.json a duel-verze.js (scripts/duel-motor.js) vznikají až při nasazení
    const missing = listed.filter(file => !copied.has(file) && !['version.json', 'duel-verze.js'].includes(file));
    assert.deepEqual(missing, []);
});

// Hlášení 17. 12. 2026 (po nasazení se aplikace 3–4× obnovila a hlásila „Aplikace je starší než databáze“): instalace nové verze
// ověřovala u serveru všech ~680 souborů. Teď vezme nezměněné soubory z mezipaměti předchozí verze (otisk z precache.json ověřený
// na uloženém obsahu) a ze sítě stáhne jen změněné; rozpracovaná instalace téže verze pokračuje.
const installWorker = ({ manifest = true, oldFiles = {}, ownFiles = {}, network = {}, staleOnce = [] } = {}) => {
    const handlers = {};
    const at = (entry) => new URL(entry, 'https://app.test/').href;
    const reply = (body, status = 200) => ({ ok: status === 200, status, body, clone() { return this; }, arrayBuffer: async () => new TextEncoder().encode(body).buffer, json: async () => JSON.parse(body) });
    const store = { 'mudrlant-stara': new Map(Object.entries(oldFiles).map(([entry, body]) => [at(entry), reply(body)])), 'mudrlant-v3': new Map(Object.entries(ownFiles).map(([entry, body]) => [at(entry), reply(body)])), 'mudrlant-obrazky-v1': new Map() };
    const added = [];
    const cacheOf = (name) => {
        if (!store[name]) store[name] = new Map();
        const map = store[name];
        return { match: async (request) => map.get(request.url), put: async (request, response) => { map.set(request.url, response); }, addAll: async (requests) => { for (const request of requests) { added.push(request.url); map.set(request.url, reply('ze sítě')); } } };
    };
    const fetched = [];
    const sandbox = {
        self: { location: { origin: 'https://app.test', href: 'https://app.test/sw.js' }, addEventListener: (name, handler) => { handlers[name] = handler; }, skipWaiting: () => {}, crypto: globalThis.crypto },
        crypto: globalThis.crypto, caches: { open: async (name) => cacheOf(name), keys: async () => Object.keys(store) }, URL, TextEncoder,
        Request: class { constructor(url, init = {}) { this.url = at(url); this.cache = init.cache; } }, Response: class {}, Promise, setTimeout, clearTimeout,
        fetch: async (request, init = {}) => {
            const url = typeof request === 'string' ? at(request) : request.url;
            const mode = typeof request === 'string' ? init.cache : request.cache;
            // Seznam otisků obrázků (obrazky.bin) mají testy výš, tady chybí jako před jeho zavedením
            if (url === at('obrazky.bin')) return reply('', 404);
            fetched.push(`${url.replace('https://app.test/', '')}|${mode}`);
            if (url === at('precache.json')) return manifest ? reply(JSON.stringify(manifest)) : reply('', 404);
            const entry = url.replace('https://app.test/', '');
            if (staleOnce.includes(entry) && mode === 'no-cache') return reply(oldFiles[entry] || 'stará kopie');
            return network[entry] !== undefined ? reply(network[entry]) : reply('', 404);
        }
    };
    vm.runInNewContext(`${source}\n;globalThis.__shell = APP_SHELL;`, sandbox);
    const install = async () => { let done; handlers.install({ waitUntil: (promise) => { done = promise; } }); await done; };
    return { install, fetched, added, store, at, shell: sandbox.__shell };
};
const sha1 = (text) => require('node:crypto').createHash('sha1').update(text).digest('hex');

test('sw: instalace nové verze vezme nezměněné soubory z předchozí verze, ze sítě stáhne jen změněné', async () => {
    const probe = installWorker();
    const shell = probe.shell;
    const now = Object.fromEntries(shell.map(entry => [entry, `obsah ${entry}`]));
    now['app.js'] = 'nový skript';
    const old = Object.fromEntries(shell.map(entry => [entry, `obsah ${entry}`]));
    old['app.js'] = 'starý skript';
    const manifest = { cache: 'mudrlant-v3', files: Object.fromEntries(shell.map(entry => [entry, sha1(now[entry])])) };
    const w = installWorker({ manifest, oldFiles: old, network: now });
    await w.install();
    assert.deepEqual(w.fetched, ['precache.json|no-cache', 'app.js|no-cache'], 'ze sítě jen otisky a změněný soubor');
    assert.deepEqual(w.added, []);
    const own = w.store['mudrlant-v3'];
    assert.equal(own.size, shell.length, 'nová mezipaměť má celý předběžný seznam');
    assert.equal(own.get(w.at('app.js')).body, 'nový skript');
    assert.equal(own.get(w.at('./')).body, 'obsah ./');
    assert.equal(own.get(w.at('data/zemepis.json')).body, 'obsah data/zemepis.json');
    // Zastaralá kopie na serveru (mezipaměť GitHub Pages): obsah nesedí s otiskem, napodruhé úplně bez mezipaměti
    const stale = installWorker({ manifest, oldFiles: old, network: now, staleOnce: ['app.js'] });
    await stale.install();
    assert.deepEqual(stale.fetched, ['precache.json|no-cache', 'app.js|no-cache', 'app.js|reload']);
    assert.equal(stale.store['mudrlant-v3'].get(stale.at('app.js')).body, 'nový skript', 'verze se nesmíchají');
    // Server pořád vrací jiný obsah, než říká otisk: po druhém pokusu se uloží, co vrací (instalace kvůli otisku nikdy neselže,
    // jinak by se aplikace už nikdy neaktualizovala); chybějící soubor (404) instalaci shodí jako dřív
    const odd = installWorker({ manifest, oldFiles: old, network: { ...now, 'app.js': 'jiný obsah' } });
    await odd.install();
    assert.deepEqual(odd.fetched, ['precache.json|no-cache', 'app.js|no-cache', 'app.js|reload']);
    assert.equal(odd.store['mudrlant-v3'].get(odd.at('app.js')).body, 'jiný obsah');
    const { 'app.js': gone, ...rest } = now;
    void gone;
    await assert.rejects(installWorker({ manifest, oldFiles: old, network: rest }).install(), /app\.js: 404/);
});

test('sw: rozpracovaná instalace pokračuje, bez otisků (vývoj, jiná verze otisků) se stáhne vše jako dřív', async () => {
    const shell = installWorker().shell;
    const now = Object.fromEntries(shell.map(entry => [entry, `obsah ${entry}`]));
    const manifest = { cache: 'mudrlant-v3', files: Object.fromEntries(shell.map(entry => [entry, sha1(now[entry])])) };
    // Přerušená instalace stihla polovinu souborů: stáhne se jen zbytek
    const half = Object.fromEntries(shell.slice(0, 300).map(entry => [entry, now[entry]]));
    const resumed = installWorker({ manifest, ownFiles: half, network: now });
    await resumed.install();
    assert.equal(resumed.fetched.length, 1 + shell.length - 300);
    assert.equal(resumed.store['mudrlant-v3'].size, shell.length);
    // Bez precache.json (vývoj) nebo s otisky jiné verze: celý seznam přes addAll jako dřív
    for (const other of [false, { cache: 'mudrlant-jina', files: manifest.files }]) {
        const plain = installWorker({ manifest: other, network: now });
        await plain.install();
        assert.equal(plain.added.length, shell.length);
        assert.deepEqual(plain.fetched, ['precache.json|no-cache']);
    }
});

test('nasazení: název verze podle obsahu (stromu), otisky souborů pro instalaci', () => {
    const root = path.join(__dirname, '..');
    const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'pages.yml'), 'utf8');
    assert.match(workflow, /TREE=\$\(git rev-parse --short=7 HEAD\^\{tree\}\)/);
    assert.match(workflow, /mudrlant-\$\{TREE\}/);
    assert.doesNotMatch(workflow, /mudrlant-\$\{GITHUB_SHA/, 'commit by z větve a sloučení udělal dvě verze');
    // Otisky až po dosazení názvu verze (precache.json nese CACHE_NAME, sw.js ho porovnává)
    assert.ok(workflow.indexOf('node scripts/precache-manifest.js _site/app') > workflow.indexOf("sed -i \"s/const CACHE_NAME"));
    const { build } = require('../scripts/precache-manifest.js');
    const { manifest, missing } = build(root);
    assert.deepEqual(missing, []);
    assert.equal(manifest.cache, 'mudrlant-v3');
    assert.equal(manifest.files['./'], sha1(fs.readFileSync(path.join(root, 'index.html'))), './ = index.html');
    assert.equal(manifest.files['app.js'], sha1(fs.readFileSync(path.join(root, 'app.js'))));
    assert.ok(Object.keys(manifest.files).length > 600);
});
