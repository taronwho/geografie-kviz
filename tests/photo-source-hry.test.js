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
    ['vlajka ve Skládačce (během skládání)', 'puzzle.js', /const prepareFlag = async/, 'puzzle.js', /mountSource\(g, flagSourceUrl\(g, 500\), \(\) => !\(g\.done \|\| \(g\.guess && g\.guess\.correct\)\)\)/],
    ['malá vlajka u názvu v závěru Skládačky', 'puzzle.js', /const miniFlag = /, 'puzzle.js', /holder\.dataset\.pzFlag = 'shown'; mountSource\(g, url, false\);/],
    ['vlajky v Cestovním pasu', 'passport.js', /Core\.commonsPhotoUrl\(cell\.flag\.file, cell\.flag\.hash, 60\)/, 'app.js', /PhotoSource\.attach\(sourceSlot, Passport\.pageSources\(page\)/],
    ['vlaječka sovy (výběr v Nastavení)', 'look-owl.js', /const flagSrc = /, 'look-owl.js', /\$\{flagSourceHtml\(flagChosen\)\}/],
    ['fotka připíchnutá na spisu v Hádej, co jsem', 'hadej-co-ui.js', /U\.photoHtml\(round\.item/, 'hadej-co-ui.js', /U\.wirePhotos\(wrap\);/],
    ['fotka připíchnutá na spisu: „i“ po načtení (hadej-ui.js)', 'hadej-ui.js', /<img data-hadej-photo/, 'hadej-ui.js', /if \(info\) mountSource\(box, img\)/],
    ['pohlednice v Hádej, kde jsem (fotka, vlajka, znak)', 'hadej-kde-ui.js', /data-hadej-badge-img/, 'hadej-kde-ui.js', /wireSources\(wrap\);/],
    ['miniatury v číselných otázkách', 'numeric-questions.js', /data-numeric-photo=/, 'numeric-questions.js', /Source\.wireThumbs\(root, element => element\.dataset\.numericPhoto\)/],
    ['miniatury v časových otázkách', 'time-questions.js', /data-time-photo=/, 'time-questions.js', /Source\.wireThumbs\(rootElement, element => element\.dataset\.timePhoto\)/]
];

test('„i“ u obrázků z Commons: každé místo s obrázkem má své „i“', () => {
    for (const [place, imageFile, image, infoFile, info] of PLACES) {
        assert.match(readSource(imageFile), image, `${place}: obrázek v ${imageFile} (test neodpovídá kódu)`);
        assert.match(readSource(infoFile), info, `${place}: chybí „i“ v ${infoFile}`);
    }
    // Řetězovka doplní „i“ po každém vykreslení otázky (celá obrazovka i jen karta)
    assert.equal((read('chain.js').match(/fitSubject\(\);\n\s+wirePhoto\(\);/g) || []).length, 2);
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
    const grid = Time.leadHtml({ time: { type: 'order', kind: 'obraz', rows: [row('A', url), row('B', url), row('C', null), row('D', url)] } });
    assert.equal((grid.match(/<li data-photo-host="bl" /g) || []).length, 3);
    assert.equal((grid.match(/data-photo-thumb data-photo-label="[ABD]"/g) || []).length, 3);
    assert.ok(!/<ul[^>]*aria-hidden/.test(grid), 'tlačítka „i“ nejsou ve skrytém seznamu');
    // Číselné otázky: řádky jsou samy tlačítkem, proto jedno „i“ karty (data-photo-group a data-photo-slot), samostatná miniatura v rohu
    const numeric = read('numeric-questions.js');
    assert.equal((numeric.match(/<section data-photo-group class=/g) || []).length, 2, 'karta otázky Seřaď a výsledku');
    assert.equal((numeric.match(/\$\{PHOTO_SLOT\}/g) || []).length, 2);
    assert.equal((numeric.match(/\$\{hostThumb\(row\.photo, 'h-1[26] w-1[26]', row\.name\)\}/g) || []).length, 2, 'odhad: otázka a výsledek');
});

test('„i“ u obrázků z Commons: pas má jedno „i“ na stránce kontinentu se zdroji všech vlajek na ní', () => {
    const Passport = require('../passport.js');
    const COUNTRIES = require('../data/countries.json').countries;
    const czech = require('../data/zemepis.json').items.find(item => item.q === 'Q213');
    const state = Passport.record(Passport.EMPTY, 'zemepis', czech, COUNTRIES, '2026-12-22').state;
    const pass = Passport.book(state, COUNTRIES);
    const index = Passport.firstFreshPage(pass);
    const sources = Passport.pageSources(pass.pages[index]);
    assert.equal(sources.length, 1);
    assert.equal(sources[0].label, 'Vlajka: Česko');
    assert.ok(Source.fileFromUrl(sources[0].url), 'adresa z Commons');
    assert.match(Passport.passHtml(pass, index, {}), /<span data-pas-source class="flex shrink-0 items-center"><\/span>/);
    // Stránka bez razítek a obálka „i“ nemají
    const empty = pass.pages.findIndex((page, i) => i > 0 && page.kind === 'continent' && !page.cells.some(cell => cell.have));
    assert.deepEqual(Passport.pageSources(pass.pages[empty]), []);
    assert.doesNotMatch(Passport.passHtml(pass, empty, {}), /data-pas-source/);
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
