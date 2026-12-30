// Licence obrázků: parsování odpovědí Wikimedia Commons (scripts/build-licenses.mjs), vykreslení seznamu (licence.js)
// a kontrola, že právní stránky nemají inline skripty ani styly (CSP) a odkazují na sebe.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const lib = () => import('../scripts/build-licenses.mjs');
const licence = require('../licence.js');

test('licence: normalizeName a stránka souboru', async () => {
    const { normalizeName, toTitle, filePageUrl } = await lib();
    assert.equal(normalizeName('File:flag_of_Cyprus.svg'), 'Flag of Cyprus.svg');
    assert.equal(normalizeName('  Soubor:a__b.jpg '), 'A b.jpg');
    assert.equal(toTitle('x_y.png'), 'File:X y.png');
    assert.equal(filePageUrl('Flag of Cyprus.svg'), 'https://commons.wikimedia.org/wiki/File:Flag_of_Cyprus.svg');
});

test('licence: stripHtml zbaví značek a zkrátí', async () => {
    const { stripHtml } = await lib();
    assert.equal(stripHtml('<a href="x">Jan &amp; Eva</a><br>Novák'), 'Jan & Eva, Novák');
    assert.equal(stripHtml('<script>alert(1)</script>ahoj'), 'alert(1)ahoj');
    assert.ok(stripHtml('x'.repeat(500)).length <= 120);
});

const meta = (fields) => Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, { value }]));
test('licence: flagFor rozpozná nekomerční, bez odvozenin, fair use a chybějící licenci', async () => {
    const { flagFor } = await lib();
    assert.equal(flagFor(meta({ LicenseShortName: 'CC BY-SA 4.0' })), '');
    assert.equal(flagFor(meta({ LicenseShortName: 'CC0' })), '');
    assert.equal(flagFor(meta({ LicenseShortName: 'Public domain', Copyrighted: 'False' })), '');
    assert.equal(flagFor(meta({ Copyrighted: 'False' })), '');
    assert.equal(flagFor(meta({ LicenseShortName: 'CC BY-NC 4.0' })), 'nc');
    assert.equal(flagFor(meta({ LicenseShortName: 'CC BY-ND 2.0' })), 'nd');
    assert.equal(flagFor(meta({ LicenseShortName: 'CC BY-NC-ND 3.0' })), 'nc-nd');
    assert.equal(flagFor(meta({ LicenseShortName: 'Fair use' })), 'fair');
    assert.equal(flagFor(meta({ Copyrighted: 'True' })), 'none');
    assert.equal(flagFor(null), 'none');
});

test('licence: parsePage vezme autora, licenci a odkaz; chybějící soubor je označen', async () => {
    const { parsePage, parseResponse } = await lib();
    const page = {
        title: 'File:Flag of Cyprus.svg',
        imageinfo: [{ descriptionurl: 'https://commons.wikimedia.org/wiki/File:Flag_of_Cyprus.svg', extmetadata: meta({ Artist: '<a href="//x">Autor Test</a>', LicenseShortName: 'CC BY-SA 4.0', LicenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0' }) }]
    };
    assert.deepEqual(parsePage(page), { a: 'Autor Test', l: 'CC BY-SA 4.0', u: 'https://creativecommons.org/licenses/by-sa/4.0' });
    assert.deepEqual(parsePage({ title: 'File:Nic.jpg', missing: true }), { flag: 'missing' });
    const parsed = parseResponse({ query: { pages: [page] } }, ['Flag of Cyprus.svg']);
    assert.equal(parsed.get('Flag of Cyprus.svg').l, 'CC BY-SA 4.0');
    // javascript: odkaz na licenci se do dat nedostane
    const evil = parsePage({ title: 'File:E.jpg', imageinfo: [{ extmetadata: meta({ LicenseShortName: 'X', LicenseUrl: 'javascript:alert(1)' }) }] });
    assert.equal(evil.u, undefined);
});

test('licence: data/licenses.json má všechny obrázky z dat a platný tvar', async () => {
    const { collectFiles } = await lib();
    const data = JSON.parse(read('data/licenses.json'));
    const collected = collectFiles();
    assert.deepEqual(data.topics, collected.topics);
    assert.equal(Object.keys(data.files).length, collected.files.size, 'seznam souborů odpovídá datům (spusť node scripts/build-licenses.mjs --offline)');
    for (const [name, entry] of Object.entries(data.files)) {
        assert.ok(Array.isArray(entry.t) && entry.t.length, `${name}: téma`);
        if (entry.u) assert.match(entry.u, /^https?:\/\//, name);
    }
});

// Nezávislá kontrola úplnosti: každý řetězec s příponou obrázku kdekoli v datech (i v polích, která skript zatím nezná) musí být
// v seznamu licencí. Znak města v Hádej, kde jsem má před názvem dva znaky hashe cesty (z: "05Kraslice znak.svg")
test('licence: každý soubor z Commons použitý kdekoli v datech je v data/licenses.json', async () => {
    const { normalizeName } = await lib();
    const files = JSON.parse(read('data/licenses.json')).files;
    const skip = new Set(['licenses.json', 'photo-masks.json', 'photo-text.json']);
    const image = /\.(svg|png|jpe?g|gif|tiff?|webp|pdf|djvu)$/i;
    const missing = new Set();
    let seen = 0;
    const walk = (value) => {
        if (typeof value === 'string') {
            if (!image.test(value.trim())) return;
            seen++;
            const name = normalizeName(value);
            if (files[name] || (/^[0-9a-f]{2}./.test(value) && files[normalizeName(value.slice(2))])) return;
            missing.add(value);
        } else if (Array.isArray(value)) value.forEach(walk);
        else if (value && typeof value === 'object') Object.values(value).forEach(walk);
    };
    for (const file of fs.readdirSync(path.join(ROOT, 'data')).filter(name => name.endsWith('.json') && !skip.has(name))) walk(JSON.parse(read(`data/${file}`)));
    assert.ok(seen > 40000, `${seen} odkazů na obrázky`);
    assert.deepEqual([...missing].slice(0, 20), [], `${missing.size} souborů chybí v seznamu licencí (spusť node scripts/build-licenses.mjs)`);
});

test('licence: obrázky položek ze všech polí (im, rm, sv, z, f.map, fl, Hádej co)', async () => {
    const { itemImages, topicOfFile } = await lib();
    assert.deepEqual(itemImages({ im: 'A.jpg', rm: 'B range.svg', sv: 'C.svg', z: '05Kraslice znak.svg', f: { map: 'D.png' } }), ['A.jpg', 'B range.svg', 'C.svg', 'Kraslice znak.svg', 'D.png']);
    assert.deepEqual(itemImages({ fl: ['Coat of arms of Prague.svg', 'd3'] }), ['Coat of arms of Prague.svg']);
    assert.deepEqual(itemImages(['Q100', 'Boston', 'mesto', 1, [], ['Boston.jpg', 'e6']]), ['Boston.jpg']);
    assert.deepEqual(itemImages({ z: 'bez hashe' }), []);
    assert.equal(topicOfFile('dobyvani-evropa.json'), 'dobyvani');
    assert.equal(topicOfFile('hadej-co.json'), 'hadej-co');
});

test('licence: seznam povolených licencí pro komerční užití', async () => {
    const { isAllowedLicense } = await lib();
    for (const l of ['Public domain', 'CC0', 'CC BY-SA 3.0', 'CC BY-SA 3.0 de', 'CC BY 2.0', 'CC BY-SA 3.0 igo', 'CC BY-SA 2.1 jp', 'CC SA 1.0', 'FAL', 'OGL 3', 'OGL v1.0',
        'Licence Ouverte', 'KOGL Type 1', 'GODL-India', 'Attribution', 'Copyrighted free use', 'No restrictions', 'PDM-owner', 'MIT', 'Apache License 2.0']) {
        assert.ok(isAllowedLicense({ l }), l);
    }
    for (const l of ['GFDL', 'GFDL 1.2', 'GPL', 'GPLv3', 'AGPL', 'CeCILL', 'APL', 'South Korean currency', 'Hungarian banknote', 'CC BY-NC 4.0', 'CC BY-ND 2.0']) {
        assert.ok(!isAllowedLicense({ l }), l);
    }
    assert.ok(!isAllowedLicense({ l: 'CC BY 4.0', flag: 'missing' }));
    assert.ok(!isAllowedLicense({ flag: 'none' }));
    assert.ok(!isAllowedLicense({}));
});

test('licence: druhá licence CC z kategorií souboru na Commons', async () => {
    const { ccFromCategories } = await lib();
    assert.deepEqual(ccFromCategories(['GFDL', 'CC-BY-SA-3.0-migrated', 'License migration redundant']), { l: 'CC BY-SA 3.0', u: 'https://creativecommons.org/licenses/by-sa/3.0/' });
    assert.deepEqual(ccFromCategories(['CC-BY-SA-3.0,2.5,2.0,1.0', 'GFDL']), { l: 'CC BY-SA 3.0', u: 'https://creativecommons.org/licenses/by-sa/3.0/' });
    assert.deepEqual(ccFromCategories(['CC-BY-SA-2.0-DE']), { l: 'CC BY-SA 2.0 de', u: 'https://creativecommons.org/licenses/by-sa/2.0/de/' });
    assert.equal(ccFromCategories(['CC-BY-2.0', 'CC-BY-SA-4.0']).l, 'CC BY 2.0');
    assert.equal(ccFromCategories(['CC-Zero']).l, 'CC0');
    assert.equal(ccFromCategories(['GFDL', 'Self-published work', 'Images by Ralf Roletschek']), null);
});

// Hra nesmí použít obrázek, jehož licenci nemá v seznamu povolených (GFDL bez druhé licence CC, GPL, AGPL, licence bankovek, bez licence):
// takový soubor se nahradí v PHOTO_REPLACEMENTS (scripts/lib/wikidata.mjs) a npm run build:fotky, nebo se z položky odebere
test('licence: v datech není žádný obrázek s licencí mimo seznam povolených', async () => {
    const { outsideAllowed, isFetched } = await lib();
    const data = JSON.parse(read('data/licenses.json'));
    const unfetched = Object.entries(data.files).filter(([, entry]) => !isFetched(entry)).map(([name]) => name);
    assert.deepEqual(unfetched.slice(0, 20), [], `${unfetched.length} souborů bez metadat (spusť node scripts/build-licenses.mjs)`);
    const outside = outsideAllowed(data).map(([name, entry]) => `${name} (${entry.l || entry.flag || 'bez licence'})`);
    assert.deepEqual(outside, []);
});

// Výjimka po ruční kontrole (eurobankovky) má důvod a soubor je v datech, jinak je zastaralá
test('licence: výjimky z povolených licencí jsou zdůvodněné a použité', async () => {
    const { LICENSE_EXCEPTIONS, outsideAllowed, isAllowedLicense } = await lib();
    const data = JSON.parse(read('data/licenses.json'));
    for (const [name, reason] of Object.entries(LICENSE_EXCEPTIONS)) {
        assert.ok(data.files[name], `${name}: v datech`);
        assert.ok(!isAllowedLicense(data.files[name]), `${name}: licence je v seznamu povolených, výjimka není potřeba`);
        assert.ok(typeof reason === 'string' && reason.length > 20, `${name}: důvod`);
    }
    const files = { 'Euro Series Banknotes (2019) - centered.png': { l: 'Euro banknote' }, 'Won.jpg': { l: 'South Korean currency' } };
    assert.deepEqual(outsideAllowed({ files }).map(([name]) => name), ['Won.jpg']);
});

test('licence: náhrady obrázků (npm run build:fotky) ve všech polích, prázdná náhrada obrázek odebere', async () => {
    const { replaceInItem, replacementFor } = await import('../scripts/build-fotky.mjs');
    const { thumbHash, PHOTO_REPLACEMENTS } = await import('../scripts/lib/wikidata.mjs');
    const table = { 'Stará fotka.jpg': 'Nová fotka.jpg', 'Mapa.svg': 'Mapa.png', 'Vzorec.svg': '', 'Paleo.png': 'Paleo2.png', 'Znak.svg': 'Znak2.svg', 'Vlajka.svg': '' };
    assert.equal(replacementFor('Stará_fotka.jpg', table), 'Nová fotka.jpg');
    assert.equal(replacementFor('stará fotka.jpg', table), 'Nová fotka.jpg');
    assert.equal(replacementFor('Jiná.jpg', table), undefined);
    const item = { q: 'Q1', n: 'Věc', im: 'Stará fotka.jpg', ih: 'aa', rm: 'Mapa.svg', rh: 'bb', sv: 'Vzorec.svg', sh: 'cc', f: { map: 'Paleo.png', mh: 'dd', y: 5 },
        z: '00Znak.svg', fl: ['Vlajka.svg', 'ee'], k: 1 };
    assert.equal(replaceInItem(item, table), 6);
    assert.deepEqual(item, { q: 'Q1', n: 'Věc', im: 'Nová fotka.jpg', ih: thumbHash('Nová fotka.jpg'), rm: 'Mapa.png', rh: thumbHash('Mapa.png'),
        f: { map: 'Paleo2.png', mh: thumbHash('Paleo2.png'), y: 5 }, z: `${thumbHash('Znak2.svg')}Znak2.svg`, k: 1 });
    const row = ['Q2', 'Osoba', 'osoba', 1, [], ['Stará fotka.jpg', 'aa']];
    assert.equal(replaceInItem(row, table), 1);
    assert.deepEqual(row[5], ['Nová fotka.jpg', thumbHash('Nová fotka.jpg')]);
    const bare = ['Q3', 'Osoba', 'osoba', 1, [], ['Vzorec.svg', 'cc']];
    assert.equal(replaceInItem(bare, table), 1);
    assert.equal(bare.length, 5);
    // Bankovky se zvláštní licencí států, které Commons:Currency nepovoluje, jsou z dat pryč, euro zůstává jako výjimka
    for (const file of ['One Pound 1983 obverse.jpg', 'Femkronan 1976 fram high.jpg', '2Sk 1995 revers.jpg', 'CAD 4 dollar bill.jpg']) assert.equal(PHOTO_REPLACEMENTS[file], '', file);
    assert.ok(!Object.hasOwn(PHOTO_REPLACEMENTS, 'Euro Series Banknotes (2019) - centered.png'));
    const { collectFiles, normalizeName } = await lib();
    const { files } = collectFiles();
    for (const [from, to] of Object.entries(PHOTO_REPLACEMENTS)) {
        if (normalizeName(from) === normalizeName(to)) continue;
        assert.ok(!files.has(normalizeName(from)), `${from}: v datech zůstal soubor, který má náhradu (npm run build:fotky)`);
    }
});

test('licence: stránka escapuje názvy a autory a neodkazuje na nebezpečné adresy', () => {
    const html = licence.rowHtml('<img src=x onerror=alert(1)>.jpg', { a: '"><script>x</script>', l: 'CC BY 4.0', u: 'javascript:alert(1)' });
    assert.ok(!/<img|<script/.test(html), html);
    assert.ok(!/href="javascript/.test(html), html);
    const good = licence.rowHtml('A.jpg', { a: 'Jan', l: 'CC BY 4.0', u: 'https://creativecommons.org/licenses/by/4.0', flag: 'nc' });
    assert.match(good, /href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0"/);
    assert.match(good, /rel="noopener noreferrer"/);
    assert.match(good, /NC|nekomerční/);
    assert.match(good, /commons\.wikimedia\.org\/wiki\/File:A\.jpg/);
});

test('licence: groupByTopic a hledání', () => {
    const data = { topics: ['zemepis', 'vlajky'], files: { 'B.jpg': { a: 'Eva', l: 'CC0', t: [0, 1] }, 'A.jpg': { a: 'Jan', l: 'CC BY 4.0', t: [0] } } };
    const groups = licence.groupByTopic(data);
    assert.deepEqual(groups[0].map(([name]) => name), ['A.jpg', 'B.jpg']);
    assert.deepEqual(groups[1].map(([name]) => name), ['B.jpg']);
    assert.ok(licence.matches('A.jpg', data.files['A.jpg'], 'jan'));
    assert.ok(!licence.matches('A.jpg', data.files['A.jpg'], 'eva'));
    const html = licence.tableHtml(groups[0], 'cc0');
    assert.match(html, /B\.jpg/);
    assert.ok(!/A\.jpg/.test(html));
});

for (const file of ['licence.html', 'soukromi.html']) {
    test(`${file}: bez inline skriptů a stylů (CSP), s CSP a odkazy na sousední stránku`, () => {
        const html = read(file);
        assert.ok(!/\sstyle\s*=/.test(html), 'inline atribut style');
        assert.ok(!/<style[\s>]/.test(html), 'blok style');
        assert.ok(!/\son[a-z]+\s*=/i.test(html), 'inline obsluha události');
        assert.ok(!/<script(?![^>]*\ssrc=)[^>]*>/.test(html), 'inline skript');
        assert.match(html, /Content-Security-Policy/);
        assert.match(html, /style-src 'self'/);
        assert.match(html, /<meta name="viewport"/);
        assert.match(html, file === 'licence.html' ? /href="soukromi\.html/ : /href="licence\.html"/);
    });
}

test('soukromi.html: žádné údaje k doplnění, provozovatel, popis mazání účtu a co se ukládá', () => {
    const html = read('soukromi.html');
    assert.doesNotMatch(html, /DOPLNIT|\[doplnit/i);
    assert.match(html, /podpora@mudrlant\.eu/);
    assert.match(html, /aspoň 16 let/);
    // Doby uložení musí odpovídat úklidu na serveru (schema.sql osobni_uklid) a cesta ke smazání nabídce ve hře
    assert.match(html, /Hlášení technických chyb:<\/strong> 90 dní/);
    assert.match(html, /karta <strong>Hra<\/strong> → dole <strong>Moje data/);
    assert.match(html, /Smazat účet a data/);
    assert.match(html, /Stáhnout moje data/);
    assert.match(html, /Google/);
    assert.match(html, /Supabase/);
    assert.match(html, /přezdívk/i);
});

test('licence.html: atribuce Wikipedie, Wikidat a Wikimedia Commons s licencemi', () => {
    const html = read('licence.html');
    assert.match(html, /CC BY-SA 4\.0/);
    assert.match(html, /Wikidat/);
    assert.match(html, /Wikimedia Commons/);
    assert.match(html, /cs\.wikipedia\.org/);
});

test('sw.js a nasazení: právní stránky jsou v mezipaměti aplikace i v pages.yml', () => {
    const sw = read('sw.js');
    const pages = read('.github/workflows/pages.yml');
    for (const file of ['soukromi.html', 'licence.html', 'licence.js']) {
        assert.ok(sw.includes(`'${file}'`), `${file} v sw.js`);
        assert.ok(pages.includes(file), `${file} v pages.yml`);
    }
});

test('app: odkazy na zásady a licence v Nastavení i v uvítání, tlačítka Moje data', () => {
    const app = read('app.js');
    assert.ok((app.match(/href="soukromi\.html"/g) || []).length >= 3);
    assert.ok((app.match(/href="licence\.html"/g) || []).length >= 3);
    for (const hook of ['data-export-data', 'data-delete-account', 'data-delete-confirm', 'data-delete-cancel']) assert.ok(app.includes(hook), hook);
    assert.ok(!/sb_secret_|service_role/.test(app + read('social.js') + read('config.js')));
});

test('licence: dávka se posílá metodou POST (dlouhé názvy by v adrese překročily limit) a 4xx odmítnutí se nezkouší dokola', async () => {
    const { fetchBatch } = await lib();
    const seen = [];
    const ok = async (url, options) => { seen.push({ url, method: options.method, body: options.body }); return { ok: true, json: async () => ({ query: { pages: [{ title: 'File:A.jpg', imageinfo: [{ extmetadata: meta({ LicenseShortName: 'CC0' }) }] }] } }) }; };
    const result = await fetchBatch(['A.jpg'], { fetchImpl: ok, log: { warn() {} } });
    assert.equal(seen[0].method, 'POST');
    assert.ok(!seen[0].url.includes('titles='), 'názvy nejsou v adrese');
    assert.match(seen[0].body, /titles=File%3AA\.jpg/);
    assert.equal(result.get('A.jpg').l, 'CC0');
    let calls = 0;
    const bad = async () => { calls++; return { ok: false, status: 414, headers: { get: () => null } }; };
    await assert.rejects(fetchBatch(['A.jpg'], { fetchImpl: bad, log: { warn() {} } }), /414/);
    assert.equal(calls, 1);
});
