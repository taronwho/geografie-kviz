// „i“ se zdrojem obrázku (autor, licence, odkaz; photo-source.js) u každého obrázku z Wikimedia Commons ve všech hrách a obrazovkách
// (22. 12. 2026, hra bude i komerční: licence CC BY a CC BY-SA chtějí uvést autora a licenci). Každé místo, které obrázek z Commons
// ukazuje, má v seznamu níž svůj obrázek a své „i“. Soubor, který nově začne skládat adresy obrázků z Commons, test shodí, dokud
// se „i“ nedoplní a místo nezapíše sem.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readSource } = require('./source-read.js');
const Core = require('../quiz-core.js');
const Source = require('../photo-source.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const FLAG = Core.commonsPhotoUrl('Flag of the Czech Republic.svg', '3d', 120);

// [místo, soubor s obrázkem, obrázek, soubor s „i“, „i“]
const PLACES = [
    ['fotka otázky, nápovědy, výsledku, karty a okna s popisem (photoFrame)', 'app.js', /const photoFrame = \(attributes\) => `[\s\S]*?data-photo-backdrop/, 'app.js', /const photoFrame = \(attributes\) => `[\s\S]*?\$\{PhotoSource \? PhotoSource\.buttonHtml\(\) : ''\}`;/],
    ['fotka v rámečku dostane adresu a ukáže „i“ (showPhoto)', 'app.js', /const showPhoto = async/, 'app.js', /PhotoSource\.setUrl\(source, url\);\s+source\.classList\.remove\('hidden'\)/],
    ['zvětšená fotka', 'app.js', /const openPhotoZoom = /, 'app.js', /const openPhotoZoom = [\s\S]{0,1600}PhotoSource\.attach\(overlay, \[source\]/],
    ['vlajka, mapa rozšíření, strukturní vzorec, portrét (visuals.js renderImage)', 'visuals.js', /const renderImage = async/, 'visuals.js', /Source\.attach\(frame, \[shown\.url\]\)/],
    ['rozmazaná fotka Tajemné otázky (i v archivu)', 'mystery.js', /data-mystery-photo="blur"/, 'app.js', /\[data-mystery-photo="blur"\][\s\S]{0,500}PhotoSource\.attach\(element\.parentElement, \[url\], \{ place: 'br', hidden: true \}\)/],
    ['ostrá fotka Tajemné otázky', 'mystery.js', /data-mystery-photo="sharp"/, 'mystery.js', /h\.photoFrame\(`id="mystery-photo-\$\{clue\.n\}" data-mystery-photo="sharp"/],
    ['fotka předchozí odpovědi v Řetězovce', 'chain.js', /<img data-chain-photo/, 'chain.js', /Source\.attach\(box, \[\{ url: img\.getAttribute\('src'\)[\s\S]{0,200}secret: \(\) => !\(view && view === current && \['right', 'broken'\]\.includes\(view\.full\.phase\)\)/],
    ['obrázek otázky Mudrlanta v Dobývání', 'conquest.js', /photoImg\('content'/, 'conquest-ui.js', /Source\.attach\(box, \[String\(image\)\], \{ secret, hidden: true \}\)/],
    ['vlajky a znaky v možnostech Dobývání', 'conquest.js', /photoImg\(String\(i\)|data-cq-img/, 'conquest.js', /\$\{question\.images \? SOURCE_SLOT : ''\}/],
    ['vlajky a znaky v možnostech Dobývání: jedno „i“ v záhlaví listu', 'conquest-ui.js', /questionPhotos/, 'conquest-ui.js', /Source\.attach\(slot, question\.choices\.map/],
    ['vlajka a fotka ve Skládačce (během skládání)', 'puzzle.js', /const prepareImage = async/, 'puzzle.js', /mountSource\(g, flagSourceUrl\(g, 500\), \(\) => !\(g\.done \|\| \(g\.guess && g\.guess\.correct\)\)\)/],
    ['malá vlajka u názvu v závěru Skládačky', 'puzzle.js', /const miniFlag = /, 'puzzle.js', /holder\.dataset\.pzFlag = 'shown'; mountSource\(g, url, false\);/],
    ['fotka v závěru Skládačky', 'puzzle.js', /if \(VARIANTS\[g\.variant\]\.photo\)/, 'puzzle.js', /holder\.remove\(\); mountSource\(g, flagSourceUrl\(g, 960\), false\);/],
    ['vlajky v Cestovním pasu', 'passport.js', /Core\.commonsPhotoUrl\(cell\.flag\.file, cell\.flag\.hash, 120\)/, 'passport-ui.js', /PhotoSource\.attach\(slot, Passport\.pageSources\(\{ cells \}\)/],
    ['vlaječka sovy (výběr v Nastavení)', 'look-owl.js', /const flagSrc = /, 'look-satnik.js', /\$\{Owl\.flagSourceHtml\(flag\)\}/],
    ['fotka připíchnutá na spisu v Hádej, co jsem', 'hadej-co-ui.js', /U\.photoHtml\(round\.item/, 'hadej-co-ui.js', /U\.wirePhotos\(wrap\);/],
    ['fotka připíchnutá na spisu: „i“ po načtení (hadej-ui.js)', 'hadej-ui.js', /<img data-hadej-photo/, 'hadej-ui.js', /if \(info\) mountSource\(box, img\)/],
    ['pohlednice v Hádej, kde jsem (fotka, vlajka, znak)', 'hadej-kde-ui.js', /data-hadej-badge-img/, 'hadej-kde-ui.js', /wireSources\(wrap\);/],
    ['miniatury v číselných otázkách', 'numeric-questions.js', /data-numeric-photo=/, 'numeric-questions.js', /Source\.wireThumbs\(root, element => element\.dataset\.numericPhoto, \{\s+onLoad:[^\n]+\n\s+onFail:/],
    ['miniatury v časových otázkách', 'time-questions.js', /data-time-photo=/, 'time-questions.js', /Source\.wireThumbs\(rootElement, element => element\.dataset\.timePhoto, \{\s+onLoad:[^\n]+\n\s+onFail:/]
];

test('„i“ u obrázků z Commons: každé místo s obrázkem má své „i“', () => {
    for (const [place, imageFile, image, infoFile, info] of PLACES) {
        assert.match(readSource(imageFile), image, `${place}: obrázek v ${imageFile} (test neodpovídá kódu)`);
        assert.match(readSource(infoFile), info, `${place}: chybí „i“ v ${infoFile}`);
    }
    // Řetězovka doplní „i“ po každém vykreslení otázky (celá obrazovka i jen karta)
    assert.equal((read('chain.js').match(/fitCard\(\);\n\s+wirePhoto\(\);/g) || []).length, 2);
    // Skládačka: místo pro „i“ v horním řádku hry (jen vlajka) a za názvem v závěru
    assert.match(read('puzzle.js'), /\$\{flagSourceUrl\(g, 500\) && g\.item\.art\.kind === 'image' \? SOURCE_SLOT : ''\}/);
    assert.match(read('puzzle.js'), /<h2 data-pz-name[^\n]*\n\s+\$\{SOURCE_SLOT\}/);
    // Dobývání: „i“ dostane každé vykreslení otázky
    assert.match(read('conquest-ui.js'), /mountPhotos\(holder, move\.question\);\n\s+mountSources\(holder, move\);/);
});

test('„i“ u obrázků z Commons: žádný jiný soubor aplikace obrázky z Commons neskládá', () => {
    // Soubory, které adresy obrázků z Commons skládají a mají „i“ zapsané výš (quiz-core.js adresy jen vytváří)
    const KNOWN = new Set(['quiz-core.js', 'app.js', 'visuals.js', 'conquest.js', 'puzzle.js', 'passport.js', 'look-owl.js', 'hadej-ui.js', 'hadej-kde-ui.js', 'numeric-questions.js', 'time-questions.js']);
    const scripts = [...read('index.html').matchAll(/<script src="([^"]+\.js)"/g)].map(match => match[1]).filter(file => !file.includes('/'));
    assert.ok(scripts.length > 50);
    const users = scripts.filter(file => {
        const code = read(file).split('\n').filter(line => !line.trim().startsWith('//')).join('\n');
        return /\b(commonsPhotoUrl|commonsFileUrl|photoOf)\(|upload\.wikimedia\.org\/wikipedia\/commons/.test(code);
    });
    assert.deepEqual(users.filter(file => !KNOWN.has(file)), [], 'nový soubor s obrázky z Commons: doplň „i“ (photo-source.js attach) a zapiš ho do PLACES');
    for (const file of KNOWN) assert.ok(users.includes(file), `${file} už obrázky z Commons neskládá: oprav seznam`);
});

test('„i“ u obrázků z Commons: miniatury číselných a časových otázek mají značku pro „i“', () => {
    for (const [file, attr] of [['numeric-questions.js', 'data-numeric-photo'], ['time-questions.js', 'data-time-photo']]) {
        const code = read(file);
        const thumbs = [...code.matchAll(new RegExp(`<span ${attr}="\\$\\{[^}]+\\}"([^>]*)>`, 'g'))];
        assert.ok(thumbs.length >= (file === 'time-questions.js' ? 2 : 1), file);
        for (const [whole, rest] of thumbs) assert.match(rest, /^ data-photo-thumb/, `${file}: ${whole}`);
    }
    // Časové otázky: osobnost s „i“ v rohu miniatury, čtyři obrázky možností s „i“ vlevo dole v dlaždici, popisek pro okno
    const Time = require('../time-questions.js');
    const url = Core.commonsPhotoUrl('Albert Einstein Head.jpg', '3e', 480);
    const subject = Time.leadHtml({ time: { type: 'meet', subject: { name: 'Albert Einstein', photo: url }, rows: [] } });
    assert.match(subject, /<span data-photo-host class="relative shrink-0"><span data-time-photo="[^"]+" data-photo-thumb data-photo-label="Albert Einstein"/);
    const row = (name, photo) => ({ id: name, name, detail: 'x', photo, from: 1900, to: 1950, correct: false });
    const grid = Time.leadHtml({ time: { type: 'order', kind: 'obraz', rows: [row('A', url), row('B', url), row('C', url), row('D', url)] } });
    assert.equal((grid.match(/<li data-photo-host="bl" /g) || []).length, 4);
    assert.equal((grid.match(/data-photo-thumb data-photo-label="[ABCD]"/g) || []).length, 4);
    assert.ok(!/<ul[^>]*aria-hidden/.test(grid), 'tlačítka „i“ nejsou ve skrytém seznamu');
    // Číselné otázky: řádky jsou samy tlačítkem, proto jedno „i“ karty (data-photo-group a data-photo-slot), samostatná miniatura v rohu
    const numeric = read('numeric-questions.js');
    assert.equal((numeric.match(/<section data-photo-group class=/g) || []).length, 2, 'karta otázky Seřaď a výsledku');
    assert.equal((numeric.match(/\$\{PHOTO_SLOT\}/g) || []).length, 2);
    assert.equal((numeric.match(/\$\{hostThumb\(row\.photo, 'h-1[26] w-1[26]', row\.name\)\}/g) || []).length, 2, 'odhad: otázka a výsledek');
});

test('„i“ u obrázků z Commons: pas má jedno „i“ na stránce kontinentu se zdroji všech vlajek na ní', () => {
    const Passport = require('../passport.js');
    const Ui = require('../passport-ui.js');
    const COUNTRIES = require('../data/countries.json').countries;
    const czech = require('../data/zemepis.json').items.find(item => item.q === 'Q213');
    const state = Passport.record(Passport.EMPTY, 'zemepis', czech, COUNTRIES, '2026-12-22').state;
    const pass = Passport.book(state, COUNTRIES);
    const index = Passport.firstFreshPage(pass);
    const sources = Passport.pageSources(pass.pages[index]);
    assert.equal(sources.length, 1);
    assert.equal(sources[0].label, 'Vlajka: Česko');
    assert.ok(Source.fileFromUrl(sources[0].url), 'adresa z Commons');
    assert.match(Ui.passHtml(pass, index, {}), /<span data-pas-source class="flex shrink-0 items-center"><\/span>/);
    // Stránka bez razítek, osobní stránka a seznam chybějících států „i“ nemají, stránka na konci cesty ano
    assert.doesNotMatch(Ui.passHtml(pass, index, { missing: true }), /data-pas-source/);
    assert.match(Ui.tripHtml(pass, { area: 'EU', total: 1, correct: 1, stamps: ['Q213'] }), /data-pas-source/);
    const empty = pass.pages.findIndex((page, i) => i > 0 && !page.cells.length);
    assert.deepEqual(Passport.pageSources(pass.pages[empty]), []);
    assert.doesNotMatch(Ui.passHtml(pass, empty, {}), /data-pas-source/);
    assert.deepEqual(Passport.pageSources(pass.pages[0]), []);
});

test('„i“ u obrázků z Commons: vlaječka sovy v Nastavení má „i“ s adresou (stát je napsaný, okno ukáže vše hned)', () => {
    const code = read('look-owl.js');
    assert.match(code, /Source\.buttonHtml\(\{ url, hidden: false, place: 'inline', tone: 'light', open: true \}\)/);
    const button = Source.buttonHtml({ url: FLAG, hidden: false, place: 'inline', tone: 'light', open: true });
    assert.match(button, /data-photo-open/);
    assert.ok(!/class="hidden/.test(button));
});

test('„i“ u obrázků z Commons: Hádej má papírový štítek, který nezakryje připínáček, vlajku ani znak', () => {
    const ui = read('hadej-ui.js');
    // Fotka na spisu: vpravo dole (připínáček je nahoře uprostřed), pohlednice vlevo dole (vpravo dole je znak, vpravo nahoře vlajka)
    assert.match(ui, /Source\.attach\(box, \(\) => \[\{ url: img\.getAttribute\('src'\), label: `Fotka: \$\{img\.getAttribute\('alt'\) \|\| ''\}` \}\], \{ secret: false, place: 'br', tone: 'paper', small: true \}\)/);
    const kde = read('hadej-kde-ui.js');
    assert.match(kde, /Source\.attach\(box, loaded, \{ secret: false, place: 'bl', tone: 'paper', small: true, hidden: true \}\)/);
    assert.match(kde, /U\.wirePhotos\(wrap, \{ info: false \}\)/);
    const css = read('src/input.css');
    assert.match(css, /\.hadej-pin \{ position: absolute; left: 50%; top: -0\.6rem;/);
    assert.match(css, /\.hadej-postcard-arms \{ left: 40%; top: 60%;/);
    assert.match(css, /\.hadej-postcard-flag \{ left: 79\.2%; top: 13\.2%;/);
});

// --- Miniatury bez rozměru a nenačtené obrázky (chyba z 22. 12. 2026: Kvíz dne, Řehoř XIII. bez fotky a „i“ přes první písmeno jména) ---
// Malý DOM jen pro wireThumbs a mount časových otázek: značky z HTML řetězce, atributy, třídy, closest a querySelectorAll s [atribut]
const VOID = new Set(['br', 'img', 'input']);
class FakeElement {
    constructor(tag, attrs = {}) {
        this.tagName = tag.toUpperCase();
        this.attrs = new Map(Object.entries(attrs));
        this.children = [];
        this.parentElement = null;
        this.style = {};
        this.classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
    }
    get classList() {
        const set = this.classes;
        return { add: (name) => set.add(name), remove: (name) => set.delete(name), contains: (name) => set.has(name), replace: (from, to) => (set.delete(from) ? (set.add(to), true) : false) };
    }
    get dataset() { return Object.fromEntries([...this.attrs].filter(([name]) => name.startsWith('data-')).map(([name, value]) => [name.slice(5).replace(/-([a-z])/g, (whole, ch) => ch.toUpperCase()), value])); }
    hasAttribute(name) { return this.attrs.has(name); }
    getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null; }
    removeAttribute(name) { this.attrs.delete(name); }
    append(child) { child.parentElement = this; this.children.push(child); return child; }
    remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(child => child !== this); this.parentElement = null; }
    get lastElementChild() { return this.children[this.children.length - 1] || null; }
    get nextElementSibling() { const list = this.parentElement ? this.parentElement.children : []; return list[list.indexOf(this) + 1] || null; }
    matches(selector) { const match = /^\[([\w-]+)\]$/.exec(selector); return match ? this.hasAttribute(match[1]) : this.tagName === selector.toUpperCase(); }
    closest(selector) { for (let node = this; node; node = node.parentElement) if (node.matches(selector)) return node; return null; }
    querySelectorAll(selector) { const out = []; const walk = (node) => node.children.forEach(child => { if (child.matches(selector)) out.push(child); walk(child); }); walk(this); return out; }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    insertAdjacentHTML(position, html) { parseInto(this, html); }
}
const parseInto = (parent, html) => {
    const stack = [parent];
    for (const [, close, tag, rest] of html.matchAll(/<(\/?)([a-z]+)([^>]*)>/g)) {
        if (close) { stack.pop(); continue; }
        const attrs = Object.fromEntries([...rest.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(([, name, value]) => [name, value === undefined ? '' : value.replace(/&quot;/g, '"').replace(/&amp;/g, '&')]));
        const element = stack[stack.length - 1].append(new FakeElement(tag, attrs));
        if (!VOID.has(tag)) stack.push(element);
    }
    return parent;
};
const tick = () => new Promise(resolve => setImmediate(resolve));
const GREGORY = Core.commonsPhotoUrl('Lavinia Fontana - Portrait of Pope Gregory XIII.jpg', '12', 480);

test('„i“ u miniatur: miniatura v obalu má vlastní rozměr (block), jinak by obal neměl rozměr a „i“ leželo přes jméno', () => {
    const Time = require('../time-questions.js');
    const subject = Time.leadHtml({ time: { type: 'during', subject: { name: 'Řehoř XIII.', detail: 'papež · Papežský stát', photo: GREGORY }, rows: [] } });
    // Obal „i“ obsahuje jen miniaturu a ta je block s výškou a šířkou (řádkový span by v bloku rozměr neměl)
    const host = /<span data-photo-host class="relative shrink-0">(<span data-time-photo[^>]*>)<\/span><\/span>/.exec(subject);
    assert.ok(host, 'obal s miniaturou');
    const classes = /class="([^"]+)"/.exec(host[1])[1].split(' ');
    for (const name of ['block', 'h-20', 'w-20', 'short:h-12', 'short:w-12']) assert.ok(classes.includes(name), name);
    // Hned za obalem skrytá náhrada (ikona jako u osobnosti bez fotky) pro obrázek, který se nenačte
    assert.match(subject, /<\/span><\/span><span data-time-nophoto class="hidden"><span class="h-20 w-20 short:h-12 short:w-12 flex shrink-0 items-center justify-center rounded-xl/);
    // Osobnost bez fotky: jen náhrada, žádný obal pro „i“
    const bare = Time.leadHtml({ time: { type: 'during', subject: { name: 'Řehoř XIII.', photo: null }, rows: [] } });
    assert.doesNotMatch(bare, /data-photo-host|data-photo-thumb|data-time-nophoto/);
    // Číselné otázky: samostatná miniatura v obalu je také block
    const numeric = read('numeric-questions.js');
    assert.match(numeric, /data-photo-thumb\$\{label \? [^\n]+ class="\$\{size\} block shrink-0 rounded-xl/);
    // Žádná miniatura s data-photo-thumb v obou souborech není bez display třídy (block, flex, absolute)
    for (const file of ['numeric-questions.js', 'time-questions.js']) {
        for (const [tag] of read(file).matchAll(/<span data-(?:numeric|time)-photo="[^\n]*?data-photo-thumb[^\n]*?>/g)) {
            assert.match(tag, /class="[^"]*\b(block|flex|absolute)\b/, `${file}: ${tag}`);
        }
    }
});

test('„i“ u miniatur: ukáže se až po načtení obrázku, při chybě zmizí a hra dostane onFail', async () => {
    const build = (offset) => {
        const root = parseInto(new FakeElement('div'), `<div><span data-photo-host class="relative shrink-0"><span data-x="${GREGORY}" data-photo-thumb data-photo-label="Řehoř XIII." class="h-20 w-20 block"></span></span><p>Řehoř XIII.</p></div>`);
        const thumb = root.querySelector('[data-photo-thumb]');
        if (offset !== undefined) { thumb.offsetWidth = offset; thumb.offsetHeight = offset; }
        return { root, thumb, host: root.querySelector('[data-photo-host]') };
    };
    const infoOf = (host) => host.querySelector('[data-photo-info]');
    // Načtený obrázek: „i“ nejdřív skryté, po načtení vidět, onLoad s adresou
    {
        const { root, thumb, host } = build(80);
        let release = null;
        const loaded = [];
        Source.wireThumbs(root, element => element.dataset.x, { load: () => new Promise(resolve => { release = resolve; }), onLoad: (element, src) => loaded.push([element, src]) });
        assert.ok(infoOf(host).classList.contains('hidden'), 'před načtením skryté');
        await tick();
        release(GREGORY);
        await tick();
        assert.ok(!infoOf(host).classList.contains('hidden'), 'po načtení vidět');
        assert.deepEqual(loaded, [[thumb, GREGORY]]);
        assert.equal(Source.urlOf(infoOf(host)), GREGORY);
        assert.ok(infoOf(host).classList.contains('-bottom-3') && infoOf(host).classList.contains('-left-3'), 'v rohu miniatury');
    }
    // Obrázek se nenačte: „i“ zmizí, onFail dostane miniaturu
    {
        const { root, thumb, host } = build(80);
        const failed = [];
        Source.wireThumbs(root, element => element.dataset.x, { load: () => Promise.resolve(null), onFail: element => failed.push(element) });
        await tick(); await tick();
        assert.equal(infoOf(host), null, 'bez obrázku bez „i“');
        assert.deepEqual(failed, [thumb]);
    }
    // Chyba načítání (výjimka) je totéž co nenačtený obrázek
    {
        const { root, host } = build(80);
        let failed = 0;
        Source.wireThumbs(root, element => element.dataset.x, { load: () => Promise.reject(new Error('offline')), onFail: () => { failed++; } });
        await tick(); await tick();
        assert.equal(infoOf(host), null);
        assert.equal(failed, 1);
    }
    // Miniatura bez rozměru (obrázek se načetl, ale na obrazovce není vidět): „i“ zůstane skryté, nikdy samo přes text
    {
        const { root, host } = build(0);
        Source.wireThumbs(root, element => element.dataset.x, { load: url => Promise.resolve(url) });
        await tick(); await tick();
        assert.ok(infoOf(host).classList.contains('hidden'));
    }
    // Bez prohlížeče (Image chybí) se obrázek nenačte: výchozí loadThumb vrátí null a „i“ zmizí
    {
        const { root, host } = build(80);
        let failed = 0;
        Source.wireThumbs(root, element => element.dataset.x, { onFail: () => { failed++; } });
        await tick(); await tick(); await tick();
        assert.equal(infoOf(host), null);
        assert.equal(failed, 1);
    }
});

test('„i“ u miniatur: společné „i“ skupiny jen s obrázky, které se načetly', async () => {
    const other = Core.commonsPhotoUrl('Flag of the Czech Republic.svg', '3d', 120);
    const root = parseInto(new FakeElement('div'), `<section data-photo-group><span data-photo-slot></span><button><span data-x="${GREGORY}" data-photo-thumb data-photo-label="A" class="h-10 w-10"></span></button><button><span data-x="${other}" data-photo-thumb data-photo-label="B" class="h-10 w-10"></span></button></section>`);
    const failed = [];
    Source.wireThumbs(root, element => element.dataset.x, { load: url => Promise.resolve(url === GREGORY ? url : null), onFail: element => failed.push(element.getAttribute('data-photo-label')) });
    const info = root.querySelector('[data-photo-slot]').querySelector('[data-photo-info]');
    assert.ok(info.classList.contains('hidden'));
    await tick(); await tick();
    assert.ok(!info.classList.contains('hidden'));
    assert.deepEqual(Source.sourcesOf(info).map(entry => entry.label), ['A'], 'v okně jen načtený obrázek');
    assert.deepEqual(failed, ['B']);
});

test('„i“ u miniatur: náhled, který Commons nevrátí (menší originál), nahradí původní soubor', async () => {
    assert.equal(Source.fileUrlOf(GREGORY), 'https://upload.wikimedia.org/wikipedia/commons/1/12/Lavinia_Fontana_-_Portrait_of_Pope_Gregory_XIII.jpg');
    assert.equal(Source.fileUrlOf(FLAG), 'https://upload.wikimedia.org/wikipedia/commons/3/3d/Flag_of_the_Czech_Republic.svg');
    assert.equal(Source.fileUrlOf('https://upload.wikimedia.org/wikipedia/commons/1/12/X.jpg'), null, 'původní soubor nemá náhrada');
    assert.equal(Source.fileUrlOf('https://example.org/thumb/1/12/X.jpg/500px-X.jpg'), null);
    const tried = [];
    const probe = (ok) => (url) => { tried.push(url); return Promise.resolve(ok.includes(url)); };
    assert.equal(await Source.loadThumb(GREGORY, probe([GREGORY])), GREGORY);
    assert.equal(await Source.loadThumb(GREGORY, probe([Source.fileUrlOf(GREGORY)])), Source.fileUrlOf(GREGORY));
    assert.equal(await Source.loadThumb(GREGORY, probe([])), null);
    assert.equal(await Source.loadThumb('', probe([])), null);
    assert.equal(await Source.loadThumb(GREGORY, () => Promise.reject(new Error('x'))), null);
    assert.equal(await Source.probeImage(GREGORY), false, 'mimo prohlížeč se nic nenačte');
});

test('„i“ u miniatur: časová otázka s nenačtenou fotkou ukáže náhradu místo prázdné plochy a žádné „i“', async () => {
    const Time = require('../time-questions.js');
    const previous = globalThis.self;
    globalThis.self = { MudrlantPhotoSource: Source };
    try {
        // Osobnost: obal miniatury i s „i“ se skryje, ukáže se ikona (Image v Node chybí, obrázek se tedy „nenačte“)
        const subject = parseInto(new FakeElement('div'), Time.leadHtml({ time: { type: 'during', subject: { name: 'Řehoř XIII.', detail: 'papež · Papežský stát', photo: GREGORY }, rows: [] } }));
        Time.mount(subject);
        const thumb = subject.querySelector('[data-time-photo]');
        assert.match(thumb.style.backgroundImage, /^url\("https:\/\/upload\.wikimedia\.org\//);
        assert.ok(subject.querySelector('[data-photo-info]').classList.contains('hidden'), '„i“ skryté, dokud se obrázek nenačte');
        await tick(); await tick(); await tick();
        assert.ok(subject.querySelector('[data-photo-host]').classList.contains('hidden'), 'obal miniatury skrytý');
        assert.equal(subject.querySelector('[data-photo-info]'), null, 'bez „i“');
        const fallback = subject.querySelector('[data-time-nophoto]');
        assert.ok(!fallback.classList.contains('hidden') && fallback.classList.contains('contents'), 'náhrada vidět');
        // Čtyři obrázky možností: když se některý nenačte, skryjí se všechny a v panelu je věta, bez „i“. Platí i po dalším vykreslení
        const row = (name, photo) => ({ id: name, name, detail: 'x', photo, from: 1900, to: 1950, correct: false });
        const data = { time: { type: 'order', kind: 'obraz', rows: [row('A', GREGORY), row('B', GREGORY), row('C', GREGORY), row('D', GREGORY)] } };
        const grid = parseInto(new FakeElement('div'), Time.leadHtml(data));
        const hidden = (element) => element.querySelector('[data-time-photos]').classList.contains('hidden') && element.querySelector('[data-time-nophoto]').classList.contains('contents');
        Time.mount(grid, data);
        assert.ok(!hidden(grid), 'dokud se načítá, obrázky zůstávají');
        await tick(); await tick(); await tick();
        assert.ok(hidden(grid), 'všechny obrázky skryté, věta vidět');
        const again = parseInto(new FakeElement('div'), Time.leadHtml(data));
        Time.mount(again, data);
        assert.ok(hidden(again), 'po dalším vykreslení (nápověda) se obrázky neukážou znovu');
    } finally {
        if (previous === undefined) delete globalThis.self; else globalThis.self = previous;
    }
});

test('„i“ u miniatur: fotky položek Časových souvislostí mají správnou cestu na Commons a záznam v seznamu licencí', () => {
    const crypto = require('node:crypto');
    const licenses = JSON.parse(read('data/licenses.json')).files;
    const index = JSON.parse(read('data/souvislosti.json'));
    const topics = new Map();
    const itemsOf = (topic) => {
        if (!topics.has(topic)) {
            const file = path.join(ROOT, 'data', `${topic}.json`);
            topics.set(topic, new Map(fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')).items || []).map(item => [item.q, item]) : []));
        }
        return topics.get(topic);
    };
    const problems = [];
    let photos = 0;
    for (const entry of [...index.people, ...index.dated]) {
        const item = itemsOf(entry.tp).get(entry.q);
        if (!item || !item.im) continue;
        photos++;
        const hash = crypto.createHash('md5').update(item.im.replace(/ /g, '_')).digest('hex').slice(0, 2);
        if (item.ih !== hash) problems.push(`${entry.n}: cesta ${item.ih}, má být ${hash}`);
        const license = licenses[item.im];
        if (!license || !license.l) problems.push(`${entry.n}: ${item.im} bez licence v data/licenses.json`);
    }
    assert.ok(photos > 3000, `fotek ${photos}`);
    assert.deepEqual(problems, []);
    // Řehoř XIII. z hlášení: fotka je v datech, s licencí (Public domain)
    const gregory = itemsOf('historie').get('Q83029');
    assert.equal(gregory.im, 'Lavinia Fontana - Portrait of Pope Gregory XIII.jpg');
    assert.equal(licenses[gregory.im].l, 'Public domain');
});
