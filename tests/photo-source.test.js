// Zdroj obrázku (photo-source.js): název souboru z adresy, očištění HTML metadat Commons, obsah okna před odpovědí a po ní
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Source = require('../photo-source.js');
const Core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const FILE = 'Mona Lisa, by Leonardo da Vinci, from C2RMF retouched.jpg';
const API_REPLY = {
    query: { pages: { '-1': { title: `File:${FILE}`, imageinfo: [{ extmetadata: {
        Artist: { value: '<bdi><a href="https://www.wikidata.org/wiki/Q762" class="extiw">Leonardo da Vinci</a>\n</bdi>&nbsp;(1452&ndash;1519)' },
        LicenseShortName: { value: 'Public domain' },
        LicenseUrl: { value: '//creativecommons.org/publicdomain/mark/1.0/' },
        Credit: { value: '<a href="//commons.wikimedia.org/wiki/C2RMF">C2RMF</a>: Galerie de tableaux en très haute définition' },
        DateTimeOriginal: { value: 'between 1503 and 1519<div style="display: none;">date QS:P571,+1503-00-00T00:00:00Z/9</div>' },
        ImageDescription: { value: '<p><i>Mona Lisa</i> &ndash; portrait of Lisa Gherardini, <b>wife</b> of Francesco del Giocondo.<script>alert(1)</script></p>' },
        ObjectName: { value: 'Mona Lisa' }
    } }] } } }
};
const META = Source.parseMetadata(API_REPLY);

test('photo-source: název souboru z adresy náhledu i původního souboru, jiné adresy ne', () => {
    const name = 'Karlův most v noci.jpg';
    assert.equal(Source.fileFromUrl(Core.commonsPhotoUrl(name, 'ab', 500)), name);
    assert.equal(Source.fileFromUrl(Core.commonsFileUrl(name, 'ab')), name);
    assert.equal(Source.fileFromUrl(Core.commonsPhotoUrl('Lion range.svg', '67', 500)), 'Lion range.svg');
    for (const bad of ['', null, 'https://example.com/a/ab/X.jpg', 'https://gibs.earthdata.nasa.gov/x.jpg', 'icons/logo.webp', 'https://upload.wikimedia.org/wikipedia/en/a/ab/X.jpg']) {
        assert.equal(Source.fileFromUrl(bad), null, String(bad));
    }
    assert.equal(Source.pageUrl(name), 'https://commons.wikimedia.org/wiki/File:Karl%C5%AFv_most_v_noci.jpg');
    const api = new URL(Source.metadataUrl(name));
    assert.equal(api.origin, 'https://commons.wikimedia.org');
    assert.equal(api.searchParams.get('titles'), `File:${name}`);
    assert.equal(api.searchParams.get('iiprop'), 'extmetadata');
    assert.equal(api.searchParams.get('origin'), '*');
});

test('photo-source: HTML na prostý text – bez značek, skrytých dat a skriptů, entity dekódované, mezery sloučené, délka omezená', () => {
    assert.equal(Source.cleanText('<a href="//x">Jan&nbsp;Novák</a>\n\n  <b>ml.</b>'), 'Jan Novák ml.');
    assert.equal(Source.cleanText('1889<span style="display:none">date QS:P571,+1889-00-00T00:00:00Z/9</span>'), '1889');
    assert.equal(Source.cleanText('a<script>alert(1)</script>b<style>p{}</style>c'), 'a b c');
    assert.equal(Source.cleanText('&lt;img src=x onerror=alert(1)&gt; &amp; &quot;x&quot; &#39;y&#39; &#x10D;&#269; &ndash; &bogus;'), '<img src=x onerror=alert(1)> & "x" \'y\' čč – &bogus;');
    assert.equal(Source.cleanText('&amp;lt;b&amp;gt;'), '&lt;b&gt;', 'dekóduje se jen jednou');
    assert.equal(Source.cleanText(null), '');
    // Delší text se nikdy nezkrátí třemi tečkami: zůstanou celé věty, které se vejdou; bez celé věty se údaj vynechá
    assert.equal(Source.cleanText('První věta je krátká. Druhá věta už se do limitu nevejde, protože je dlouhá.', 50), 'První věta je krátká.');
    assert.equal(Source.cleanText('slovo '.repeat(80), 50), '');
    assert.equal(Source.cleanText('Krátký popis bez zkracování', 50), 'Krátký popis bez zkracování');
});

test('photo-source: metadata z odpovědi API', () => {
    assert.deepEqual(META, {
        artist: 'Leonardo da Vinci (1452–1519)',
        credit: 'C2RMF: Galerie de tableaux en très haute définition',
        date: 'between 1503 and 1519',
        description: 'Mona Lisa – portrait of Lisa Gherardini, wife of Francesco del Giocondo.',
        license: 'Public domain',
        licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/'
    });
    assert.equal(Source.parseMetadata({ query: { pages: { '-1': { missing: '' } } } }), null);
    assert.equal(Source.parseMetadata(null), null);
    const bad = Source.parseMetadata({ query: { pages: { 1: { imageinfo: [{ extmetadata: { LicenseShortName: { value: 'X' }, LicenseUrl: { value: 'javascript:alert(1)' } } }] } } } });
    assert.equal(bad.licenseUrl, '', 'jen odkaz http(s)');
    const objectOnly = Source.parseMetadata({ query: { pages: { 1: { imageinfo: [{ extmetadata: { ObjectName: { value: 'Mona Lisa' } } }] } } } });
    assert.equal(objectOnly.description, 'Mona Lisa', 'bez popisu poslouží název díla');
});

test('photo-source: před odpovědí jen licence a Wikimedia Commons – žádný soubor, autor, popis ani odkaz na soubor', () => {
    for (const status of ['ready', 'loading', 'failed']) {
        const view = Source.buildView({ fileName: FILE, meta: status === 'ready' ? META : null, answered: false, status });
        const html = Source.viewHtml(view);
        assert.equal(view.commonsUrl, '');
        assert.ok(!view.rows.some(row => ['artist', 'description', 'credit', 'date', 'file'].includes(row.key)), status);
        for (const secret of ['Mona', 'Leonardo', 'Vinci', 'Gherardini', 'C2RMF', '1503', 'commons.wikimedia.org/wiki', 'File:']) {
            assert.ok(!html.includes(secret), `${status}: ${secret} je vidět před odpovědí`);
        }
        assert.match(html, /Zdroj<\/dt>.*Wikimedia Commons/);
        assert.match(html, /Autora, název souboru a odkaz uvidíš po odpovědi\./);
        assert.match(html, /href="licence\.html"/);
    }
    const ready = Source.viewHtml(Source.buildView({ fileName: FILE, meta: META, answered: false }));
    assert.match(ready, /Licence<\/dt>.*href="https:\/\/creativecommons\.org\/publicdomain\/mark\/1\.0\/" target="_blank" rel="noopener noreferrer"[^>]*>Public domain/);
    assert.match(Source.viewHtml(Source.buildView({ fileName: FILE, answered: false, status: 'failed' })), /Podrobnosti se teď nepodařilo načíst\./);
});

test('photo-source: po odpovědi autor, datum, popis, licence, soubor a odkaz na Commons', () => {
    const view = Source.buildView({ fileName: FILE, meta: META, answered: true });
    assert.deepEqual(view.rows.map(row => row.key), ['artist', 'date', 'description', 'credit', 'license', 'source', 'file']);
    assert.equal(view.note, '');
    assert.equal(view.error, '');
    const html = Source.viewHtml(view);
    assert.match(html, /Autor<\/dt>.*Leonardo da Vinci \(1452–1519\)/);
    assert.match(html, /Datum<\/dt>.*between 1503 and 1519/);
    assert.match(html, /Popis<\/dt>.*Mona Lisa – portrait/);
    assert.match(html, /Soubor<\/dt>.*Mona Lisa, by Leonardo da Vinci, from C2RMF retouched\.jpg/);
    assert.match(html, /<a data-source-commons href="https:\/\/commons\.wikimedia\.org\/wiki\/File:Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched\.jpg" target="_blank" rel="noopener noreferrer"[^>]*>.*Otevřít na Wikimedia Commons<\/a>/);
    assert.ok(!html.includes('<script'), 'skript z popisu se nevloží');
    assert.ok(!html.includes('uvidíš po odpovědi'));
    // Bez sítě: soubor a odkaz na Commons (nepotřebují síť) a hláška
    const offline = Source.viewHtml(Source.buildView({ fileName: FILE, answered: true, status: 'failed' }));
    assert.match(offline, /Podrobnosti se teď nepodařilo načíst\./);
    assert.match(offline, /Soubor<\/dt>.*Mona Lisa/);
    assert.match(offline, /data-source-commons/);
    assert.ok(!offline.includes('Autor</dt>'));
});

test('photo-source: všechno z metadat se escapuje', () => {
    const evil = { artist: '<img src=x onerror=alert(1)>', credit: '', date: '"><b>', description: '</dd><script>x</script>', license: 'CC "BY"', licenseUrl: 'https://e.example/"onmouseover="x' };
    const html = Source.viewHtml(Source.buildView({ fileName: 'a"<b>.jpg', meta: evil, answered: true }));
    assert.ok(!/<img|<script|<b>|"onmouseover/.test(html), html);
    assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
    const parsed = Source.parseMetadata({ query: { pages: { 1: { imageinfo: [{ extmetadata: { LicenseUrl: { value: 'https://e.example/"x' } } }] } } } });
    assert.equal(parsed.licenseUrl, '', 'odkaz s uvozovkou se zahodí');
});

test('photo-source: metadata se načtou jednou, chyba a výpadek sítě vrátí null a příště se zkusí znovu', async () => {
    const calls = [];
    let fail = true;
    const load = Source.createLoader(async (url) => {
        calls.push(url);
        if (fail) throw new Error('offline');
        return { ok: true, json: async () => API_REPLY };
    });
    assert.equal(await load(FILE), null);
    fail = false;
    assert.deepEqual(await load(FILE), META);
    assert.deepEqual(await load(FILE), META);
    assert.equal(calls.length, 2, 'úspěšný výsledek je v paměti');
    assert.equal(await load(''), null);
    const bad = Source.createLoader(async () => ({ ok: false, status: 500 }));
    assert.equal(await bad(FILE), null);
    const slow = Source.createLoader(() => new Promise(() => {}), { timeout: 20 });
    assert.equal(await slow(FILE), null, 'neodpovídající server neblokuje okno');
});

test('photo-source: tlačítko „i“ je malé na pohled a aspoň 44 px na dotyk, skript je v aplikaci, CSP povoluje Commons API', () => {
    const button = Source.buttonHtml();
    assert.match(button, /data-photo-info/);
    assert.match(button, /aria-label="Zdroj obrázku"/);
    assert.match(button, /class="hidden absolute bottom-0 left-0 [^"]*p-2\.5"/);
    assert.match(button, /h-6 w-6[^"]*rounded-full bg-black\/55/);
    assert.match(Source.buttonHtml({ url: 'https://upload.wikimedia.org/a"b', hidden: false }), /data-url="https:\/\/upload\.wikimedia\.org\/a&quot;b" aria-label/);
    const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.match(read('index.html'), /<script src="photo-source\.js" defer><\/script>/);
    assert.ok(read('index.html').indexOf('photo-source.js') < read('index.html').indexOf('visuals.js'), 'před visuals.js a app.js');
    for (const file of ['index.html', '_headers', 'licence.html', 'soukromi.html']) {
        assert.match(read(file), /connect-src 'self' https:\/\/cs\.wikipedia\.org https:\/\/commons\.wikimedia\.org /, file);
    }
    assert.match(read('tailwind.config.js'), /'\.\/photo-source\.js'/);
});

// --- „i“ ve všech hrách (22. 12. 2026): víc obrázků v jednom okně, tajnost u tlačítka, záloha ze seznamu licencí, podoby tlačítka ---
const OTHER = 'Flag of France.svg';
const FLAG_URL = Core.commonsPhotoUrl(OTHER, 'c3', 120);
const MONA_URL = Core.commonsPhotoUrl(FILE, 'ec', 500);
// Tlačítko pro zdroje bez DOM: WeakMap bere jakýkoli objekt
const fakeButton = (attrs = {}) => ({ dataset: { ...attrs.dataset }, removeAttribute() {}, hasAttribute: (name) => Boolean(attrs[name]) });

test('photo-source: zdroje tlačítka jen v paměti – adresa, víc obrázků, funkce až při klepnutí, jen soubory z Commons a každý jednou', () => {
    const button = fakeButton();
    assert.deepEqual(Source.sourcesOf(button), []);
    Source.setSources(button, MONA_URL);
    assert.deepEqual(Source.sourcesOf(button), [{ url: MONA_URL, label: '', fileName: FILE }]);
    assert.equal(Source.urlOf(button), MONA_URL);
    let loaded = [];
    Source.setSources(button, () => loaded);
    assert.deepEqual(Source.sourcesOf(button), [], 'nic načteného = žádné zdroje');
    loaded = [{ url: MONA_URL, label: 'Fotka' }, { url: 'blob:https://app/1', label: 'Blob' }, { url: 'icons/topics/mapa.webp' }, { url: FLAG_URL, label: 'Vlajka: Francie' }, { url: Core.commonsFileUrl(OTHER, 'c3'), label: 'Znovu' }];
    assert.deepEqual(Source.sourcesOf(button).map(entry => [entry.fileName, entry.label]), [[FILE, 'Fotka'], [OTHER, 'Vlajka: Francie']]);
    Source.setSources(button, () => { throw new Error('rozbité'); });
    assert.deepEqual(Source.sourcesOf(button), [], 'chyba ve funkci okno neshodí');
    // Starý zápis (setUrl) a adresa v atributu (vlaječka v Nastavení, kde obrázek nic neprozradí)
    const old = fakeButton();
    Source.setUrl(old, FLAG_URL);
    assert.equal(Source.urlOf(old), FLAG_URL);
    const open = fakeButton({ dataset: { url: FLAG_URL }, 'data-photo-open': true });
    assert.equal(Source.urlOf(open), FLAG_URL);
    assert.equal(Source.isSecret(open), false);
});

test('photo-source: tajnost u tlačítka – hodnota, funkce (zjistí se při klepnutí), jinak rozhodne okno podle obrazovky', () => {
    const button = fakeButton();
    assert.equal(Source.isSecret(button), undefined);
    Source.setSources(button, [MONA_URL], { secret: true });
    assert.equal(Source.isSecret(button), true);
    let answered = false;
    Source.setSources(button, [MONA_URL], { secret: () => !answered });
    assert.equal(Source.isSecret(button), true);
    answered = true;
    assert.equal(Source.isSecret(button), false);
    Source.setSources(button, [MONA_URL], { secret: () => { throw new Error('x'); } });
    assert.equal(Source.isSecret(button), true, 'při chybě raději tajné');
    Source.setSources(button, [MONA_URL]);
    assert.equal(Source.isSecret(button), undefined);
});

test('photo-source: podoby tlačítka – roh obrázku, malý náhled, v řádku, světlé a papírové, vždy aspoň 44 px na dotyk', () => {
    const cls = (html) => html.match(/<button[^>]*class="([^"]*)"/)[1].split(' ');
    const dot = (html) => html.match(/<span class="([^"]*)" aria-hidden="true">i<\/span>/)[1].split(' ');
    const cases = [
        [{}, ['absolute', 'bottom-0', 'left-0', 'p-2.5'], ['h-6', 'w-6', 'bg-black/55']],
        [{ place: 'br', tone: 'paper', small: true }, ['absolute', 'bottom-0', 'right-0', 'p-3'], ['h-5', 'w-5', 'photo-info-paper']],
        [{ place: 'corner', small: true }, ['absolute', '-bottom-3', '-left-3', 'p-3'], ['h-5', 'w-5']],
        [{ place: 'inline', tone: 'light' }, ['relative', '-m-2.5', 'shrink-0', 'p-2.5'], ['h-6', 'w-6', 'bg-white', 'dark:bg-slate-700']],
        [{ place: 'tr' }, ['absolute', 'right-0', 'top-0'], ['h-6']],
        [{ place: 'nesmysl', tone: 'nesmysl' }, ['absolute', 'bottom-0', 'left-0'], ['bg-black/55']]
    ];
    for (const [options, where, look] of cases) {
        const html = Source.buttonHtml(options);
        for (const name of where) assert.ok(cls(html).includes(name), `${JSON.stringify(options)}: ${name}`);
        for (const name of look) assert.ok(dot(html).includes(name), `${JSON.stringify(options)}: ${name}`);
        assert.ok(cls(html).includes('hidden'), 'výchozí je skryté, dokud se obrázek nenačte');
        assert.match(html, /aria-label="Zdroj obrázku" aria-haspopup="dialog"/);
        // 44 px na dotyk: 24 px + 2 × 10 px, 20 px + 2 × 12 px
        assert.ok((dot(html).includes('h-6') && cls(html).includes('p-2.5')) || (dot(html).includes('h-5') && cls(html).includes('p-3')));
    }
    assert.ok(!cls(Source.buttonHtml({ hidden: false })).includes('hidden'));
    assert.match(Source.buttonHtml({ url: FLAG_URL, hidden: false, open: true }), /data-url="[^"]+" data-photo-open aria-label/);
    // Papírový vzhled je v CSS
    assert.match(fs.readFileSync(path.join(ROOT, 'src/input.css'), 'utf8'), /\.photo-info-paper \{ background: #fbf4e4;/);
});

test('photo-source: okno s víc obrázky – před odpovědí jen pořadí a licence, po odpovědi názvy, autoři a odkazy; věta o úpravách vždy', () => {
    const items = [
        { fileName: FILE, label: 'Fotka: Mona Lisa', status: 'ready', meta: META },
        { fileName: OTHER, label: 'Vlajka: Francie', status: 'failed', meta: null }
    ];
    const before = Source.bodyHtml(items, false);
    for (const secret of ['Mona', 'Francie', 'France', 'Leonardo', 'commons.wikimedia.org/wiki', 'File:']) assert.ok(!before.includes(secret), `před odpovědí: ${secret}`);
    assert.match(before, /Obrázek 1<\/h3>.*Licence<\/dt>.*Public domain/s);
    assert.match(before, /Obrázek 2<\/h3>.*Podrobnosti se teď nepodařilo načíst\./s);
    assert.match(before, /Autory, názvy souborů a odkazy uvidíš po odpovědi\./);
    assert.match(before, /Zdroj: Wikimedia Commons/);
    const after = Source.bodyHtml(items, true);
    assert.match(after, /Fotka: Mona Lisa<\/h3>.*Autor<\/dt>.*Leonardo da Vinci.*Licence<\/dt>.*Public domain.*data-source-commons[^>]*aria-label="Fotka: Mona Lisa: otevřít na Wikimedia Commons"/s);
    assert.match(after, /Vlajka: Francie<\/h3>.*Podrobnosti se teď nepodařilo načíst\..*File:Flag_of_France\.svg/s);
    assert.ok(!after.includes('Datum</dt>') && !after.includes('Popis</dt>'), 'v seznamu jen autor a licence, zbytek na stránce souboru');
    assert.ok(!after.includes('uvidíš po odpovědi'));
    for (const html of [before, after, Source.viewHtml(Source.buildView({ fileName: FILE, meta: META }))]) {
        assert.match(html, /data-source-edited[^>]*>Ve hře může být obrázek oříznutý, rozmazaný, zčásti zakrytý nebo rozdělený na dílky\. <a href="licence\.html"/);
    }
    assert.equal(Source.titleOf(1), 'Zdroj obrázku');
    assert.equal(Source.titleOf(2), 'Zdroje obrázků');
    // Jeden obrázek = stejné okno jako dřív
    assert.equal(Source.bodyHtml([items[0]], true), Source.viewHtml(Source.buildView({ ...items[0], answered: true })));
});

test('photo-source: víc souborů jedním dotazem na Commons (i normalizované názvy), každý soubor jednou za běh', async () => {
    const reply = { query: {
        normalized: [{ from: `File:${OTHER}`, to: `File:${OTHER}` }, { from: 'File:a b.jpg', to: 'File:A b.jpg' }],
        pages: { '-1': { ...API_REPLY.query.pages['-1'] }, '-2': { title: 'File:A b.jpg', imageinfo: [{ extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' }, Artist: { value: 'Jan' } } }] }, '-3': { title: `File:${OTHER}`, missing: '' } }
    } };
    const map = Source.parseMany(reply, [FILE, 'a b.jpg', OTHER]);
    assert.deepEqual(map.get(FILE), META);
    assert.equal(map.get('a b.jpg').license, 'CC BY-SA 4.0');
    assert.equal(map.get(OTHER), null);
    const calls = [];
    const load = Source.createLoader(async (url) => { calls.push(new URL(url).searchParams.get('titles')); return { ok: true, json: async () => reply }; });
    const [one, two, three] = await Promise.all(load.many([FILE, 'a b.jpg', OTHER]));
    assert.deepEqual(one, META);
    assert.equal(two.artist, 'Jan');
    assert.equal(three, null);
    assert.deepEqual(calls, [`File:${FILE}|File:a b.jpg|File:${OTHER}`]);
    await Promise.all(load.many([FILE, 'a b.jpg']));
    assert.equal(calls.length, 1, 'načtené soubory jsou v paměti');
    await load(OTHER);
    assert.equal(calls.length, 2, 'soubor bez metadat se zkusí znovu');
    const chunks = [];
    const big = Source.createLoader(async (url) => { chunks.push(new URL(url).searchParams.get('titles').split('|').length); return { ok: true, json: async () => ({}) }; }, { batch: 2 });
    await Promise.all(big.many(['1.jpg', '2.jpg', '3.jpg']));
    assert.deepEqual(chunks, [2, 1], 'po dávkách');
});

test('photo-source: bez Commons záloha ze seznamu Zdroje a licence (data/licenses.json), před odpovědí zase jen licence', async () => {
    const data = { files: { [FILE]: { a: 'Leonardo da Vinci', l: 'Public domain', u: 'https://creativecommons.org/publicdomain/mark/1.0/', t: [0] }, 'Prazdny.jpg': { t: [1] } } };
    const entry = Source.licenseEntry(data, FILE);
    assert.deepEqual(entry, { artist: 'Leonardo da Vinci', credit: '', date: '', description: '', license: 'Public domain', licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/', offline: true });
    assert.equal(Source.licenseEntry(data, 'Prazdny.jpg'), null);
    assert.equal(Source.licenseEntry(data, 'Chybi.jpg'), null);
    assert.equal(Source.licenseEntry(null, FILE), null);
    assert.equal(Source.licenseEntry({ files: { toString: 1 } }, 'constructor'), null);
    const before = Source.viewHtml(Source.buildView({ fileName: FILE, meta: entry, answered: false }));
    assert.match(before, /Licence<\/dt>.*Public domain/);
    assert.match(before, /data-source-offline[^>]*>Wikimedia Commons teď neodpovídají, údaje jsou ze seznamu Zdroje a licence\./);
    assert.ok(!before.includes('Leonardo') && !before.includes('Mona'));
    const after = Source.viewHtml(Source.buildView({ fileName: FILE, meta: entry, answered: true }));
    assert.match(after, /Autor<\/dt>.*Leonardo da Vinci/);
    assert.match(after, /data-source-commons/);
    // Seznam se stáhne jednou, nepovedené stažení se zkusí znovu, nikdy nespadne
    let calls = 0;
    let fail = true;
    const lookup = Source.createLicenseLookup(async () => { calls += 1; if (fail) throw new Error('offline'); return data; });
    assert.equal(await lookup(FILE), null);
    fail = false;
    assert.deepEqual(await lookup(FILE), entry);
    assert.equal(await lookup('Chybi.jpg'), null);
    assert.equal(calls, 2);
    assert.equal(await Source.createLicenseLookup(async () => ({ nic: 1 }))(FILE), null, 'jiný tvar seznamu');
    assert.equal(await Source.createLicenseLookup(() => new Promise(() => {}), { timeout: 20 })(FILE), null, 'pomalý seznam okno neblokuje');
});

test('photo-source: okno je samostatná část app.js (photo-source-ui.js) načtená před app.js, se zálohou ze seznamu licencí', () => {
    const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
    const html = read('index.html');
    assert.ok(html.indexOf('<script src="photo-source.js"') < html.indexOf('<script src="photo-source-ui.js"'));
    assert.ok(html.indexOf('<script src="photo-source-ui.js"') < html.indexOf('<script src="app.js"'));
    const Ui = require('../photo-source-ui.js');
    assert.equal(typeof Ui.create, 'function');
    assert.equal(Ui.LICENSES, 'data/licenses.json');
    const ui = read('photo-source-ui.js');
    assert.match(ui, /caches\.match\(LICENSES/, 'seznam licencí nejdřív z mezipaměti (bez sítě)');
    assert.match(ui, /load\.many\(/, 'víc obrázků jedním dotazem');
    assert.match(ui, /secret === undefined \? !beforeAnswer\(button\) : !secret/);
    const app = read('app.js');
    assert.match(app, /MudrlantPhotoSourceUi\.create\(\{ Source: PhotoSource, trapFocus, renderIcons, beforeAnswer: photoBeforeAnswer \}\)/);
    assert.ok(!app.includes("overlay.id = 'photo-source'"), 'okno už není v app.js');
});
