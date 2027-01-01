// Obrázky minihry Hnízdo (scripts/hnizdo-art.py, docs/OBRAZKY.md č. 560–1303, 1400–1442, 1450–1470, 1500–1526 a 1530–1553): každý zdroj v branding/hnizdo má WebP v icons/hnizdo,
// sovy, super vzácní tvorové, vejce, praskliny i skořápky mají stejný rám (prolínání a přebarvení maskami), samolepky a masky jsou
// průhledné, pozadí ne. Výrazy jsou vrstvy jen s očima (hra je klade přes tělo). Snímky protřepání křídel (fáze 2–5, jen tvorové
// s křídly): vrstva jen s křídly a vlastní maska scény, sedí na tělo pixel po pixelu (dekódováno v Chromiu).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'icons', 'hnizdo');
const Nest = require('../nest.js');
const NestCard = require('../nest-card.js');
const { readSource } = require('./source-read.js');
const DomovyUi = require('../nest-domovy-ui.js');
const Neporadek = require('../nest-neporadek-ui.js');
// Druhy sov podle zdrojů (scripts/hnizdo-art.py je bere stejně): každé branding/hnizdo/hnizdo-<druh>-<1–5>.png
const SPECIES = [...new Set(fs.readdirSync(path.join(ROOT, 'branding', 'hnizdo')).map(f => f.match(/^hnizdo-([a-z0-9-]+)-[1-5]\.png$/)).filter(Boolean).map(m => m[1]))].sort();
const EXPRESSIONS = ['zavrene', 'stastne', 'smutne', 'velke'];
const OWLS = SPECIES.flatMap(s => [1, 2, 3, 4, 5].flatMap(n => [`hnizdo-${s}-${n}`, ...EXPRESSIONS.map(e => `hnizdo-${s}-${n}-${e}`)]));
// Pootevřené jedno oko spícího tvora (odvozené z výrazu zavrene, bez vlastního zdroje): vrstva jen s levým otevřeným okem
const WINKS = SPECIES.flatMap(s => [1, 2, 3, 4, 5].map(n => `hnizdo-${s}-${n}-mrk`));
// Otevřená pusinka bezkřídlých druhů (Nága, oddíl 60)
const MOUTHS = [1, 2, 3, 4, 5].map(n => `hnizdo-naga-${n}-pusa`);
// Přední okraj ptačího hnízda ve Vánočním krmítku (výřez pozadí průhledný nad horní hranou sena, scripts/hnizdo-art.py front)
const FRONTS = ['den', 'soumrak', 'noc'].map(tod => `krmitko-${tod}-predek`);
// Speciální domovy tvorů (docs/OBRAZKY.md oddíl 87): zdroj branding/hnizdo/domovy/<domov>-<doba>.jpg, pozadí domov-<domov>-<doba>
// (768 × 1360, rozlišení zdroje v poměru ostatních pozadí) a přední vrstva domov-<domov>-<doba>-predek (výřez scény průhledný nad hranou pelíšku).
// tajne = Tajemné hnízdo vajec (docs/obrazky/109-tajemne-hnizdo.md), jedna scéna pro všechna jeho místa
const DOMOVY = ['pravek', 'jezirko', 'prales', 'zidka', 'dvorek', 'louka', 'dilna', 'hrad', 'sopka', 'sluj', 'oaza', 'laguna', 'kra', 'utes',
    'nebesa', 'lotos', 'nora', 'ohen', 'stit', 'horska', 'savana', 'potok', 'kmen', 'haj', 'usvit', 'vcelin', 'jezero', 'paseka', 'svatyne', 'tun', 'tundra', 'zeland', 'koruna', 'bazina', 'sad', 'vodopad', 'mauricius', 'hvezdnykruh', 'pahorek', 'duny', 'ctyrlistky', 'obsidian', 'skaly', 'tajne', 'tunka'];
const DOMOV_BGS = DOMOVY.flatMap(d => ['den', 'soumrak', 'noc'].map(tod => `domov-${d}-${tod}`));
const DOMOV_FRONTS = DOMOV_BGS.map(name => `${name}-predek`);
// Snímek protřepání křídel od mláděte (holátko má jen chmýří, protřepe se kódem): vrstva křídel a maska scény s křídly.
// Tvorové bez křídel (axolotl, robot, raptor, ptakopysk, želvička; nest.js wingArt) snímek nemají, protřepou se kódem v každé fázi.
const WINGLESS = SPECIES.filter(s => Nest.SPECIES[s] && Nest.SPECIES[s].wings === false);
const WINGS = SPECIES.filter(s => !WINGLESS.includes(s)).flatMap(s => [2, 3, 4, 5].filter(n => Nest.wingArt(s, n)).map(n => `hnizdo-${s}-${n}-kridla`));
// Vzdálené oko zakryté kůží ve výrazu (scripts/hnizdo-art.py FAR_EYE) leží u malé hlavy amfisbainy ve fázi 4 při protřepání pod
// křídlem (snímek křídel kreslí křídlo před hlavou), kruh toho oka se proto do očí nepočítá: [x, y, poloměr] v px vrstvy 512
const FAR_EYE_UNDER_WING = { 'hnizdo-amfisbaena-4-kridla': [165, 177, 8] };
// Cheprer má křídla až jako brouk (larva a kukla ne, wingsFrom)
const WING_SCENES = WINGS.map(name => `${name}-scena`);
// Zvednutá noha bezkřídlého tvora (scripts/hnizdo-noha.py z hotových těl, bez vlastního zdroje): stejná jména vrstev jako křídla
const LEGS = SPECIES.filter(s => Nest.hasLeg(s)).flatMap(s => [2, 3, 4, 5].flatMap(n => [`hnizdo-${s}-${n}-kridla`, `hnizdo-${s}-${n}-kridla-scena`]));
const EGGS = ['vejce-ovalne-hladke', 'vejce-ovalne-kropenate', 'vejce-ovalne-pruhovane', 'vejce-ovalne-mramorovane', 'vejce-kulate-hladke',
    'vejce-kulate-kropenate', 'vejce-velke-hladke', 'vejce-velke-kropenate', 'vejce-protahle-hladke',
    ...Object.keys(Nest.EGG_SHAPES).filter(id => Nest.EGG_SHAPES[id].tier === 'vzacne' && !Nest.EGG_SHAPES[id].vzor && !['ovalne-kropenate', 'kulate-kropenate', 'velke-kropenate', 'ovalne-pruhovane', 'ovalne-mramorovane'].includes(id)).map(id => `vejce-${id}`)];
const SHELLS = ['skorapka-spodni', 'skorapka-vicko'];
// Super vzácná vejce (barevná, bez masek přebarvení) a jejich skořápky na líhnutí, vyříznuté z vejce
// (vejce, které má zatím jen zástupný obrázek jiného vejce, SUPER_EGGS[…].stand, tu chybí: přibude se svým obrázkem, docs/OBRAZKY.md oddíl 51)
const OWN_EGGS = Object.keys(Nest.SUPER_EGGS).filter(id => !Nest.SUPER_EGGS[id].stand);
// Přírodní vejce 35 běžných a vzácných druhů (realistická vejce, docs/sovicka/82-realisticka-vejce.md, Nest.REAL_EGGS): vejce, skořápky a scéna
// jako super vzácná vejce. Nátěr (scripts/vejce-nater.py, nest-nater.js) má masku na obrysu každého druhu (-skorapka, u vajec s vlastní
// kresbou i hladký -podklad pod vzor) a jednu společnou vrstvu na vzor (nater-<vzor>), kterou hra natáhne na obrys druhu
const NATURAL_EGGS = Object.keys(Nest.REAL_EGGS).map(sp => `prirodni-${sp}`);
const COATS = [...NATURAL_EGGS.map(id => `vejce-${id}-skorapka`), ...Object.keys(Nest.REAL_EGGS).filter(sp => Nest.Nater.EGGS[sp][8]).map(sp => `vejce-prirodni-${sp}-podklad`),
    ...new Set(Object.keys(Nest.EGG_SHAPES).filter(id => !Nest.EGG_SHAPES[id].sp).map(Nest.Nater.patternOf).filter(p => p !== 'hladke').map(p => `nater-${p}`))];
const THEMED = [...OWN_EGGS, ...NATURAL_EGGS].map(id => `vejce-${id}`);
// Prasklá skořápka každého vejce (scripts/vejce-nater.py a hnizdo-art.py): božská, realistická i malovaná
const THEMED_SHELLS = [...OWN_EGGS, ...NATURAL_EGGS, ...EGGS.map(name => name.slice('vejce-'.length))].flatMap(id => [`skorapka-${id}-spodni`, `skorapka-${id}-vicko`]);
const CRACKS = [1, 2, 3].map(n => `vejce-praskliny-${n}`);
const PATTERNED = EGGS.filter(name => !name.endsWith('-hladke'));
const MASKS = [...EGGS, ...SHELLS].map(name => `${name}-skorapka`).concat(PATTERNED.map(name => `${name}-vzor`));
const LAYERS = CRACKS.map(name => `${name}-vrstva`);
// Masky scény bez krémového okraje (sovy podle druhu a fáze, platí i pro výrazy; vejce a skořápky). Vrstvy prasklin vlastní masku nemají:
// hra je natáhne na obrys vejce a ořízne maskou vejce (nest-lihnuti-ui.js, docs/sovicka/76-praskani-a-lihnuti.md)
const SCENES = [...SPECIES.flatMap(s => [1, 2, 3, 4, 5].map(n => `hnizdo-${s}-${n}`)), ...EGGS, ...SHELLS, ...THEMED, ...THEMED_SHELLS].map(name => `${name}-scena`);
const ITEMS = ['pomocnik-babicka-sova', 'pericko', 'pericka-hromadka', 'denni-balicek', 'darek-od-sovy', 'ikona-hnizdo', 'ikona-trznice', 'mudrlant-vejce', 'ikona-fotak',
    // Ikony profilu tvora a okna Víc (docs/OBRAZKY.md oddíl 62, č. 1980–1993): vlastnosti a talent, dlaždice Víc, akce profilu
    ...['moudrost', 'odvaha', 'hravost', 'pouto', 'talent', 'sklad', 'album', 'vyzdoba', 'partak-strazce', 'za-partaka', 'za-strazce', 'prestehovat', 'do-lesa', 'do-hnizda'].map(id => `ikona-${id}`),
    // Zážitky v záložce Užít si (docs/obrazky/131-ikony-zazitku.md)
    ...['pravek', 'jezirko', 'prales', 'zidka', 'dvorek', 'louka', 'dilna', 'hrad', 'ohen', 'sopka', 'sluj', 'stit', 'horska', 'oaza', 'savana', 'potok', 'laguna', 'kra', 'utes', 'nebesa', 'lotos', 'nora', 'kmen', 'haj', 'usvit', 'vcelin', 'jezero', 'paseka', 'svatyne', 'tun', 'tundra', 'zeland', 'koruna', 'bazina', 'sad', 'vodopad', 'mauricius', 'ctyrlistky', 'obsidian', 'mandelik', 'skaly', 'lednacek', 'cetie', 'vlhovec', 'tukan', 'ara', 'kolibrik', 'brylaty', 'tinama', 'husa', 'postolka', 'pav', 'sokol', 'kulik', 'pelikan', 'papuchalk', 'alkoun', 'strakapoud', 'brhlik', 'emu', 'pustovka', 'pohladit', 'pomazlit', 'hvezdnykruh', 'pahorek', 'duny'].map(id => `zazitek-${id}`)];
// Široké obrázky do scény: vlaječky přes celou dutinu (oddíl 52) a pásy nepořádku podle místa a skupiny tvora (oddíl 94, tabulky
// v nest-neporadek-ui.js), oříznuté na obsah, bez čtvercového rámu
// Girlandy (hvězdičky, listí) visí obloukem, jsou o něco vyšší než vlaječky
const GARLANDS = ['predmet-hvezdicky', 'predmet-listi'];
// Hnízdo ve větvích má pás dubu (art), je to stejné hnízdo z větviček
const MESS = [...Object.keys(Neporadek.MESS_PLACE).filter(place => !Neporadek.MESS_PLACE[place].art).map(place => `neporadek-misto-${place}`), ...Object.keys(Neporadek.GROUPS).map(group => `neporadek-tvor-${group}`)];
const WIDE = ['predmet-vlajecka', ...GARLANDS, ...MESS];
// Pozadí na výšku (i dub zvenku pro přechod Hnízdo ↔ Soví les a Vánoční krmítko, oddíl 48) a panorama lesní cesty na šířku
const BACKGROUNDS = ['hnizdo-den', 'hnizdo-soumrak', 'hnizdo-noc', 'sovi-les', 'sovi-les-den', 'sovi-les-noc', 'hnizdo-strom-den', 'hnizdo-strom-soumrak', 'hnizdo-strom-noc',
    'krmitko-den', 'krmitko-soumrak', 'krmitko-noc',
    // Další hnízda ze stavby (docs/OBRAZKY.md oddíl 54): lípa u potoka a skalní výklenek
    'lipa-den', 'lipa-soumrak', 'lipa-noc', 'skala-den', 'skala-soumrak', 'skala-noc', ...['hnizdo', 'lipa', 'skala'].flatMap(p => ['den', 'soumrak', 'noc'].map(t => `zima-${p}-${t}`)),
    // Prázdné místo bez hnízda pro okno Stavba hnízda (oddíl 71), jen den
    'lipa-prazdna', 'skala-prazdna'];
// Šest etap stavby hnízda (oddíl 71): průhledné, v původní velikosti, všech šest jednoho místa ve stejném rámečku (leží přesně na sobě)
const BUILD_STAGES = { lipa: [455, 280], skala: [473, 307] };
const STAGE_NAMES = Object.keys(BUILD_STAGES).flatMap(site => [1, 2, 3, 4, 5, 6].map(n => `stavba-${site}-${n}`));
const PANORAMAS = ['cesta-do-lesa', 'cesta-do-lesa-den', 'cesta-do-lesa-noc'];
// Okolí voliéry Sovího lesa (oddíl 49): týž les dokreslený do stran, nahoru i dolů, čtverec v měřítku sovi-les*.webp
const EXTENDED = ['sovi-les-siroky', 'sovi-les-siroky-den', 'sovi-les-siroky-noc'];
// Popředí přechodu hnízdo ↔ les (kmen těsně před kamerou, průhledné okolí)
const FOREGROUNDS = ['prechod-kmen'];
// Vzhled obrazovek (src/input.css .hn-*): bezešvé textury (strana dlaždice v px) a malé průhledné ozdoby
const TEXTURES = { 'textura-pergamen': 512, 'textura-drevo': 512, 'textura-mech': 256 };
const DECOR = ['ozdoba-vetvicka', 'ozdoba-list'];
// Obal balíčku karet (docs/OBRAZKY.md oddíl 65, obrázek od hráče, bez zdroje v branding/hnizdo): průhledné okolí, oříznutý na obsah
// na výšku (fólie se zubatými sváry), nest-pack.js ho přebarví CSS filtrem podle důvodu balíčku; maska talára a pruhů (místně ze
// scripts/balicek-maska.py, stejný rozměr) omezí přebarvení, ať obličej a ruce sovy zůstanou
const PLAYER = ['balicek-obal', 'balicek-obal-maska'];
// Sběratelské album (docs/OBRAZKY.md oddíl 66, č. 2019–2022, bez zdroje v branding/hnizdo): mosazný roh desek, kroužková mechanika
// a zlatý erb titulního listu jsou průhledné a oříznuté na obsah, karton listu je bezešvá neprůhledná dlaždice; bere je src/input.css
const BOOK = { 'album-roh': { w: 192, alpha: true, max: 16 }, 'album-krouzky': { h: 600, alpha: true, max: 40 }, 'album-erb': { w: 560, alpha: true, max: 100 }, 'album-list': { w: 512, h: 512, alpha: false, max: 12 } };
// Atlas vajec (docs/obrazky/102-atlas-vajec.md): výstelky okének s důlkem uprostřed, čtverec bez průhlednosti; zdroj JPG v branding/hnizdo,
// převod scripts/atlas-vystelky.py; bere je src/input.css (.hn-at-<výstelka>), druhy výstelek má nest-atlas-ui.js PARTS
const ATLAS = { 'atlas-mech': { w: 640, h: 640, alpha: false, max: 70 }, 'atlas-trava': { w: 640, h: 640, alpha: false, max: 75 }, 'atlas-samet': { w: 640, h: 640, alpha: false, max: 25 } };
// Okno Burza (docs/OBRAZKY.md oddíl 68, bez zdroje v branding/hnizdo): malovaný pruh lesního tržiště na šířku bez průhlednosti,
// ikony záložek, odznaky dražby a pevné ceny a pečeť hotového obchodu průhledné a oříznuté na obsah; bere je nest-burza-ui.js
const BURZA = {
    'burza-trziste': { w: 960, alpha: false, max: 60 }, 'burza-nabidky': { w: 128, alpha: true, max: 12 }, 'burza-moje': { w: 128, alpha: true, max: 12 },
    'burza-kamaradi': { w: 128, alpha: true, max: 12 }, 'burza-historie': { w: 128, alpha: true, max: 12 }, 'burza-drazba': { w: 96, alpha: true, max: 8 },
    'burza-cena': { w: 96, alpha: true, max: 8 }, 'burza-pecet': { w: 160, alpha: true, max: 12 }
};

// Malované ikonky záložek péče (docs/obrazky/122-ikonky-zalozek.md): vystřižené z archu branding/hnizdo/zalozky-arch.jpg skriptem
// scripts/hnizdo-zalozky.py, 128 × 128, průhledné; bere je nest-zalozky-ui.js
const ZALOZKY = ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda', 'olej', 'leky', 'uklid', 'uceni', 'teplo', 'zima', 'domov', 'hlidani', 'posily'].map(id => `zalozka-${id}`);
// Obaly dárků od Mudrlanta podle příležitosti (docs/OBRAZKY.md oddíl 70, bez zdroje v branding/hnizdo): stejná krabička, 384 × 384,
// průhledné; jen u dárku, ne v předběžné mezipaměti
const OBALY = ['mudrlant', 'vanoce', 'novy-rok', 'velikonoce', 'valentyn', 'narozeniny', 'leto', 'slavnostni'].map(id => `darek-${id}`);
// Rozměry a průhlednost z hlavičky WebP (VP8X s příznakem alfa, VP8L s bitem alfa, VP8 bez průhlednosti); bez závislostí
const webp = (name) => {
    const b = fs.readFileSync(path.join(OUT, `${name}.webp`));
    assert.equal(b.toString('ascii', 0, 4), 'RIFF', name);
    assert.equal(b.toString('ascii', 8, 12), 'WEBP', name);
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X') return { size: [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)], alpha: Boolean(b[20] & 0x10), bytes: b.length };
    if (kind === 'VP8L') { const bits = b.readUInt32LE(21); return { size: [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)], alpha: Boolean((bits >> 28) & 1), bytes: b.length }; }
    assert.equal(kind, 'VP8 ', name);
    return { size: [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff], alpha: false, bytes: b.length };
};

test('každý obrázek z branding/hnizdo má WebP v icons/hnizdo', () => {
    const sources = fs.readdirSync(path.join(ROOT, 'branding', 'hnizdo')).filter(f => f.endsWith('.png') && !f.startsWith('vzory-vajec-')).map(f => f.slice(0, -4)); // archy vzorů nátěru zpracuje scripts/vejce-nater.py
    const items = sources.filter(name => name.startsWith('predmet-') && !WIDE.includes(name));
    assert.ok(items.length >= 40, `předměty: ${items.length}`);
    const expected = [...OWLS, ...WINGS, ...EGGS, ...THEMED, ...SHELLS, ...CRACKS, ...items, ...ITEMS, ...WIDE, ...BACKGROUNDS, ...STAGE_NAMES, ...PANORAMAS, ...EXTENDED, ...FOREGROUNDS, ...Object.keys(TEXTURES), ...DECOR, 'kad-les'];
    // ozdoba-hul je jen předloha (hůl, na které visí ozdoby ve scéně, scripts/ozdoby-scena.py), samostatný obrázek ve hře nemá
    assert.deepEqual([...sources].sort(), [...expected, 'ozdoba-hul'].sort(), 'seznam zdrojů odpovídá seznamu v testu (a v scripts/hnizdo-art.py)');
    for (const name of [...expected, ...THEMED_SHELLS, ...MASKS, ...COATS, ...LAYERS, ...SCENES, ...WING_SCENES, ...LEGS, ...WINKS, ...MOUTHS, ...FRONTS, ...DOMOV_BGS, ...DOMOV_FRONTS, 'kad-les-predek']) assert.ok(fs.existsSync(path.join(OUT, `${name}.webp`)), `icons/hnizdo/${name}.webp`);
    // Všech 37 druhů s vlastními obrázky (15 sov, ledňáček, tukan a plameňák, chameleon a ještěrka, 17 super vzácných tvorů včetně
    // Vánočního hýlka a Novoroční želvičky), bez křídel 9 tvorů. Druh se zástupnými obrázky jiného druhu (SPECIES[…].stand, jako dřív
    // Novoroční želvička před dodáním obrázků) by tu chyběl a hra by kreslila ten zástupný. Druh s ready: false (jako tukan a plameňák
    // do 20. 12. 2026, docs/OBRAZKY.md oddíl 59) obrázky ještě nemá a nevylíhne se; až je dostane, smaže se ready: false a test je vyžaduje.
    assert.deepEqual(SPECIES, Nest.SPECIES_IDS.filter(sp => !Nest.SPECIES[sp].stand && Nest.isReadySp(sp)).sort());
    for (const sp of Nest.SPECIES_IDS.filter(id => Nest.SPECIES[id].stand)) assert.ok(SPECIES.includes(Nest.SPECIES[sp].stand), `${sp}: zástupný druh má obrázky`);
    for (const id of Object.keys(Nest.SUPER_EGGS).filter(egg => Nest.SUPER_EGGS[egg].stand)) assert.ok(OWN_EGGS.includes(Nest.SUPER_EGGS[id].stand), `${id}: zástupné vejce má obrázky`);
    assert.deepEqual(WINGLESS, ['agama', 'axolotl', 'barvirska', 'bazilisek', 'beruska', 'brachiosaurus', 'chameleon', 'chobotnice', 'cinskydrak', 'dodo', 'dvoubarva', 'emu', 'gekon', 'golias', 'hydra', 'jednorozec', 'jesterka', 'jezura', 'kareta', 'kivi', 'koi', 'konik', 'krevetka', 'krtnik', 'leguan', 'lochneska', 'mlok', 'naga', 'origami', 'pchanku', 'ptakopysk', 'raptor', 'robot', 'rohac', 'rohatka', 'rosnicka', 'rumenice', 'salamandra', 'snek', 'stegosaurus', 'strasna', 'svetluska', 'tarantule', 'tesarik', 'triceratops', 'trojbarva', 'uzovka', 'varan', 'zelvicka']);
    // Nic navíc (staré názvy po přejmenování)
    const known = new Set([...expected, ...THEMED_SHELLS, ...MASKS, ...COATS, ...LAYERS, ...SCENES, ...WING_SCENES, ...LEGS, ...WINKS, ...MOUTHS, ...FRONTS, ...DOMOV_BGS, ...DOMOV_FRONTS, 'kad-les-predek', ...PLAYER, ...Object.keys(BOOK), ...Object.keys(ATLAS), ...Object.keys(BURZA), ...ZALOZKY, ...OBALY]);
    // Nic navíc (staré názvy po přejmenování); barevné varianty tvorů jsou ve složce barvy (scripts/hnizdo-barvy.py, tests/nest-barvy.test.js), vrstvy
    // letů krajinou ve složce krajina (scripts/krajina-vrstvy.py, tests/nest-kraje.test.js)
    // Ozdoby zasazené do scény (scripts/ozdoby-scena.py) vznikají z ikon, každá patří k předmětu z Tržnice
    const scena = fs.readdirSync(OUT).filter(f => /^scena-/.test(f)).map(f => f.slice(6, -5));
    assert.ok(scena.length >= 15, `ozdoby ve scéně: ${scena.length}`);
    const DILY = ['hul', 'pata', 'vetrnik-vrtulka']; // hůl, trs trávy a vrtulka jsou díly ozdob, ne předměty
    for (const id of scena) { assert.ok(Nest.ITEMS[id] || DILY.includes(id), `ozdoba ve scéně bez předmětu: ${id}`); known.add(`scena-${id}`); }
    for (const file of fs.readdirSync(OUT)) if (!['barvy', 'krajina'].includes(file)) assert.ok(known.has(file.replace(/\.webp$/, '')), `nečekaný soubor icons/hnizdo/${file}`);
});

test('ikonky záložek péče jsou 128 × 128, průhledné a malé', () => {
    for (const name of ZALOZKY) {
        const info = webp(name);
        assert.deepEqual(info.size, [128, 128], `${name}: ${info.size}`);
        assert.ok(info.alpha && info.bytes < 12000, `${name}: ${info.bytes} B`);
    }
});

test('sovy, vejce, praskliny a skořápky mají stejný rám 512 × 512 a průhlednost', () => {
    for (const name of [...OWLS, ...WINGS, ...EGGS, ...THEMED, ...SHELLS, ...THEMED_SHELLS, ...CRACKS, ...MASKS, ...COATS, ...LAYERS, ...SCENES, ...WING_SCENES]) {
        const info = webp(name);
        assert.deepEqual(info.size, [512, 512], `${name}: ${info.size}`);
        assert.ok(info.alpha, `${name}: průhlednost`);
    }
    // Tělo a výrazy: stejné rozměry (prolínání); výraz je vrstva jen s očima, proto malá
    for (const s of SPECIES) for (const n of [1, 2, 3, 4, 5]) {
        const body = webp(`hnizdo-${s}-${n}`);
        for (const e of EXPRESSIONS) {
            const expr = webp(`hnizdo-${s}-${n}-${e}`);
            assert.deepEqual(expr.size, body.size, `hnizdo-${s}-${n}-${e}`);
            assert.ok(expr.bytes < 24000, `hnizdo-${s}-${n}-${e}: ${expr.bytes} B (vrstva jen s očima)`);
        }
        // Jedno pootevřené oko: menší než zavřené oči (jen jedno oko)
        const wink = webp(`hnizdo-${s}-${n}-mrk`);
        assert.deepEqual(wink.size, body.size, `hnizdo-${s}-${n}-mrk`);
        assert.ok(wink.alpha && wink.bytes < webp(`hnizdo-${s}-${n}-zavrene`).bytes + 2000, `hnizdo-${s}-${n}-mrk: ${wink.bytes} B`);
    }
});

test('masky scény: na každé tělo, vejce a skořápku jedna, malé (jen průhlednost)', () => {
    assert.ok(SPECIES.length >= 3, `druhy: ${SPECIES}`);
    for (const name of [...SCENES, ...WING_SCENES]) {
        const info = webp(name);
        assert.ok(info.bytes < 16000, `${name}: ${info.bytes} B`);
    }
    // Vrstva křídel je skoro celá průhledná (jen křídla), proto malá
    for (const name of WINGS) assert.ok(webp(name).bytes < 40000, `${name}: ${webp(name).bytes} B`);
    // nest-ui.js bere masku z obrázku těla (sceneMask: <obrázek>.webp → <obrázek>-scena.webp), výrazy ji sdílejí
    const ui = readSource('nest-ui.js');
    assert.match(ui, /-scena\.webp/);
});

test('předměty a ikony 256 × 256 s průhledností, pozadí neprůhledná na šířku 1080', () => {
    const items = fs.readdirSync(OUT).filter(f => f.startsWith('predmet-')).map(f => f.replace(/\.webp$/, '')).filter(name => !WIDE.includes(name));
    for (const name of [...items, ...ITEMS]) {
        const info = webp(name);
        assert.deepEqual(info.size, [256, 256], `${name}: ${info.size}`);
        assert.ok(info.alpha, `${name}: průhlednost`);
    }
    // Vlaječky a nepořádek: šířka 640, oříznuté na obsah (mnohem širší než vysoké, ve scéně vyplní širokou pozici), s průhledností
    for (const name of WIDE) {
        const info = webp(name);
        assert.equal(info.size[0], 640, `${name}: ${info.size}`);
        assert.ok(info.size[0] / info.size[1] > (GARLANDS.includes(name) ? 2 : 3), `${name}: oříznuté na obsah ${info.size}`);
        assert.ok(info.alpha, `${name}: průhlednost`);
        assert.ok(info.bytes <= 40000, `${name}: ${info.bytes} B`);
    }
    for (const name of BACKGROUNDS) {
        const info = webp(name);
        assert.equal(info.size[0], 1080, name);
        assert.ok(info.size[1] / info.size[0] > 1.7 && info.size[1] / info.size[0] < 1.8, `${name}: poměr stran ${info.size}`);
        assert.ok(!info.alpha, `${name}: bez průhlednosti`);
        assert.ok(info.bytes <= 260000, `${name}: ${info.bytes} B`);
    }
    // Panorama lesní cesty: na šířku 1800 (poměr 2720 : 1536), bez průhlednosti, do 300 kB; nest-ui.js ho při přechodu přednačte
    for (const name of PANORAMAS) {
        const info = webp(name);
        assert.equal(info.size[0], 1800, name);
        assert.ok(Math.abs(info.size[0] / info.size[1] - 2720 / 1536) < 0.01, `${name}: poměr stran ${info.size}`);
        assert.ok(!info.alpha, `${name}: bez průhlednosti`);
        assert.ok(info.bytes <= 300000, `${name}: ${info.bytes} B`);
    }
    const ui = readSource('nest-ui.js');
    assert.match(ui, /hnizdo-strom-\$\{tod\}\.webp/);
    // Lesní cesta a Soví les podle denní doby (soumrak = původní název, den a noc s příponou)
    assert.match(ui, /'cesta-do-lesa' : `cesta-do-lesa-\$\{tod\}`/);
    assert.match(ui, /'sovi-les' : `sovi-les-\$\{tod\}`/);
    // Okolí voliéry: čtverec 2160 × 2160 (původní obrázek 1080 × 1912 na (540, 124), nest-ui.js LES_EXT), bez průhlednosti, malé
    // (zakrytý prostředek je jednolitý); podle denní doby jako Soví les
    for (const name of EXTENDED) {
        const info = webp(name);
        assert.deepEqual(info.size, [2160, 2160], `${name}: ${info.size}`);
        assert.ok(!info.alpha, `${name}: bez průhlednosti`);
        assert.ok(info.bytes <= 340000, `${name}: ${info.bytes} B`);
    }
    assert.match(ui, /'sovi-les-siroky' : `sovi-les-siroky-\$\{tod\}`/);
    assert.match(ui, /LES_EXT = \{ w: 2160, h: 2160, x: 540, y: 124, ow: 1080, oh: 1912 \}/);
    const script = fs.readFileSync(path.join(ROOT, 'scripts', 'hnizdo-art.py'), 'utf8');
    assert.match(script, /EXT_SIZE = 2160\nEXT_AT = \(540, 124\)/);
});

test('textury a ozdoby vzhledu obrazovek: malé dlaždice bez průhlednosti, ozdoby s průhledností, styly je používají', () => {
    for (const [name, size] of Object.entries(TEXTURES)) {
        const info = webp(name);
        assert.deepEqual(info.size, [size, size], `${name}: ${info.size}`);
        assert.ok(!info.alpha, `${name}: bez průhlednosti`);
        assert.ok(info.bytes <= 40000, `${name}: ${info.bytes} B`);
    }
    for (const name of DECOR) {
        const info = webp(name);
        assert.equal(Math.max(...info.size), 192, `${name}: ${info.size}`);
        assert.ok(info.alpha, `${name}: průhlednost`);
        assert.ok(info.bytes <= 20000, `${name}: ${info.bytes} B`);
    }
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    for (const name of [...Object.keys(TEXTURES), ...DECOR]) assert.ok(css.includes(`icons/hnizdo/${name}.webp`), `src/input.css používá ${name}`);
});

test('obal balíčku karet: průhledný na výšku, šířka 640, do 150 kB, používá ho nest-pack.js', () => {
    for (const name of PLAYER) {
        const info = webp(name);
        assert.equal(info.size[0], 640, `${name}: ${info.size}`);
        assert.ok(info.size[1] / info.size[0] > 1.5 && info.size[1] / info.size[0] < 1.7, `${name}: oříznutý na obsah ${info.size}`);
        assert.ok(info.alpha, `${name}: průhlednost`);
        assert.ok(info.bytes <= 150 * 1024, `${name}: ${info.bytes} B`);
    }
    const pack = fs.readFileSync(path.join(ROOT, 'nest-pack.js'), 'utf8');
    assert.ok(pack.includes("'icons/hnizdo/balicek-obal.webp'"), 'nest-pack.js PACK_ART');
    assert.deepEqual(webp('balicek-obal-maska').size, webp('balicek-obal').size, 'maska má rozměr obalu');
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    assert.ok(css.includes('mask-image: url(icons/hnizdo/balicek-obal-maska.webp)'), 'src/input.css používá masku');
});

test('sběratelské album: roh, kroužky a erb průhledné, karton listu bezešvý; malé; používá je src/input.css', () => {
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    for (const [name, want] of Object.entries(BOOK)) {
        const info = webp(name);
        if (want.w) assert.equal(info.size[0], want.w, `${name}: ${info.size}`);
        if (want.h) assert.equal(info.size[1], want.h, `${name}: ${info.size}`);
        assert.equal(info.alpha, want.alpha, `${name}: průhlednost`);
        assert.ok(info.bytes <= want.max * 1024, `${name}: ${info.bytes} B`);
        assert.ok(css.includes(`icons/hnizdo/${name}.webp`), `src/input.css používá ${name}`);
    }
});

test('Atlas vajec: výstelky okének jsou neprůhledné čtverce, malé, se zdrojem; bere je src/input.css, ne předběžná mezipaměť', () => {
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const [name, want] of Object.entries(ATLAS)) {
        const info = webp(name);
        assert.deepEqual(info.size, [want.w, want.h], `${name}: ${info.size}`);
        assert.equal(info.alpha, want.alpha, `${name}: průhlednost`);
        assert.ok(info.bytes <= want.max * 1024, `${name}: ${info.bytes} B`);
        assert.ok(css.includes(`icons/hnizdo/${name}.webp`), `src/input.css používá ${name}`);
        assert.ok(!sw.includes(`icons/hnizdo/${name}`), `${name} se ukládá až při použití`);
        assert.ok(fs.existsSync(path.join(ROOT, 'branding', 'hnizdo', `${name}.jpg`)), `${name}: zdroj`);
    }
});

test('okno Burza: pruh tržiště bez průhlednosti, ikony a odznaky průhledné; malé; používá je nest-burza-ui.js, ne předběžná mezipaměť', () => {
    const ui = fs.readFileSync(path.join(ROOT, 'nest-burza-ui.js'), 'utf8');
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const [name, want] of Object.entries(BURZA)) {
        const info = webp(name);
        assert.equal(info.size[0], want.w, `${name}: ${info.size}`);
        assert.equal(info.alpha, want.alpha, `${name}: průhlednost`);
        assert.ok(info.bytes <= want.max * 1024, `${name}: ${info.bytes} B`);
        assert.ok(ui.includes(`/${name}.webp`), `nest-burza-ui.js používá ${name}`);
        assert.ok(!sw.includes(`${name}.webp`), `${name} není v sw.js`);
    }
    // Pruh je široký a nízký (poměr asi 3,2 : 1), ikony záložek čtvercové
    const hero = webp('burza-trziste');
    assert.ok(hero.size[0] / hero.size[1] > 2.8, `burza-trziste: ${hero.size}`);
    for (const name of ['burza-nabidky', 'burza-moje', 'burza-kamaradi', 'burza-historie']) assert.equal(webp(name).size[1], 128, name);
});

test('etapy stavby hnízda (oddíl 71): šest průhledných obrázků na místo, stejný rámeček, malé, bere je nest-stavba-ui.js, ne předběžná mezipaměť', () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const [site, size] of Object.entries(BUILD_STAGES)) for (let n = 1; n <= 6; n++) {
        const name = `stavba-${site}-${n}`;
        const info = webp(name);
        assert.deepEqual(info.size, size, `${name}: ${info.size}`);
        assert.ok(info.alpha, `${name}: průhlednost`);
        assert.ok(info.bytes <= 60 * 1024, `${name}: ${info.bytes} B`);
        // Obrázky Hnízda se ukládají až při použití (networkFirst), jako ostatní v icons/hnizdo
        assert.ok(!sw.includes(`${name}.webp`), `${name} není v sw.js`);
    }
    assert.equal(Nest.stageArt('lipa', 3), 'icons/hnizdo/stavba-lipa-3.webp');
    assert.equal(Nest.emptyArt('skala'), 'icons/hnizdo/skala-prazdna.webp');
    const ui = readSource('nest-stavba-ui.js');
    assert.match(ui, /Nest\.stageArt\(/);
    assert.match(ui, /Nest\.emptyArt\(/);
});

test('icons/hnizdo je celkem menší než 23 MB a nasadí se na GitHub Pages', () => {
    // Do mezipaměti se neukládá při instalaci (jen při použití); snímky křídel přidaly asi 1,5 MB (52 vrstev a masek scény).
    // Super vzácní tvorové (oddíl 46) se vešli díky výrazům jen s očima (dřív celé tělo, 30–45 kB na výraz).
    // Jen soubory: složku barvy hlídá tests/nest-barvy.test.js a samotný záznam složky barvy má na disku přes 1 MiB
    const total = fs.readdirSync(OUT).map(file => fs.statSync(path.join(OUT, file))).reduce((sum, st) => sum + (st.isFile() ? st.size : 0), 0);
    // Další hnízda ze stavby (oddíl 54) přidala 6 pozadí a 3 ikony materiálu (asi 1,3 MB), proto strop 20 MB
    // 22 MiB: od 1. 12. 2026 legendární pták Noh a hipogryf (docs/OBRAZKY.md oddíl 56) a tři noví ptáci ze vzácných vajec, výr
    // Blakistonův, kulíšek trpasličí a ledňáček (oddíl 59, asi 1,4 MiB: 5 těl, výrazy jen s očima, mrk, křídla a masky scény na druh),
    // celkem asi 20,6 MiB. Do mezipaměti se při instalaci neukládá, hráč stahuje jen obrázky svého tvora; menší WebP by zhoršily těla tvorů.
    // 23 MiB: od 14. 12. 2026 prázdná místa a šest etap stavby pro lípu i skálu (oddíl 71, asi 0,85 MiB), celkem asi 22,1 MiB
    // Krtník (oddíl 73, 19. 12. 2026, bez křídel) přidal asi 0,4 MiB, celkem asi 22,5 MiB.
    // 25 MiB: od 19. 12. 2026 (rozhodnutí správce) i pro tukana a plameňáka (20. 12. 2026 +0,56 MiB, celkem asi 24 MiB) a další tvory. Strop hlídá jen velikost složky
    // na webu, hráč stahuje jen obrázky svého tvora a při instalaci se složka neukládá; silnější komprese by zhoršila těla tvorů.
    // 28 MiB: od 20. 12. 2026 šest běžných ptáků (sýkora, kos, vrabec, čáp, vlaštovka, kachna, oddíl 78, asi 1,8 MiB), celkem asi 26,1 MiB.
    // 30 MiB: od 20. 12. 2026 28 nových vzácných vajec (oddíly 79 a 80, vždy vejce, skořápka, vzor a scéna, asi 1,9 MiB), celkem asi 28,6 MiB.
    // 34 MiB: od 20. 12. 2026 i pro 9 nových vzácných ptáků (papuchalk, kivi, páv, kolibřík, husa, labuť, pelikán, kakadu, ara; +2,8 MiB, celkem asi 31,4 MiB).
    // 36 MiB: od 20. 12. 2026 i pro 4 nové legendární tvory (salamandra, kokatrice, wyverna, amfisbaena).
    // 46 MiB: od 21. 12. 2026 speciální domovy tvorů (oddíl 87): 22 domovů po třech pozadích 1080 × 1912 a třech předních vrstvách
    // (asi 11,6 MiB), celkem asi 44,2 MiB. Domovy se jako ostatní obrázky Hnízda ukládají až při použití (v sw.js nejsou).
    // 48 MiB: od 21. 12. 2026 i pro 8 super vzácných bezobratlých (vážka, světluška, tarantule, roháč, šnek, ruměnice, tesařík, goliáš; +2,3 MiB).
    // 51 MiB: od 22. 12. 2026 i pro 35 přírodních vajec (realistická vejce, oddíl 82: vejce, dvě skořápky a jejich masky scény, +2,3 MiB,
    // celkem asi 48,3 MiB). Ukládají se až při použití jako ostatní obrázky Hnízda. Starý kmen (23. domov, 22. 12. 2026) +0,6 MiB, celkem asi 49 MiB.
    // Užovka, varan a ježura (docs/obrazky/97, 22. 12. 2026) +1 MiB, celkem asi 49,97 MiB.
    // 53 MiB: od 22. 12. 2026 i 42 pásů nepořádku a tři nástroje úklidu (oddíl 94, +0,9 MiB). Ukládají se až při použití, hráč stáhne dva pásy
    // a jeden nástroj svého místa a tvora (asi 50 kB). Blahovičníkový háj (24. domov, oddíl 100, 22. 12. 2026) a dva pásy k němu +0,6 MiB, celkem asi 51,5 MiB.
    // 58 MiB: od 22. 12. 2026 i čtyři běžné sovy ze světa (docs/obrazky/98, +1,8 MiB, celkem asi 53,3 MiB) a rezerva na osm běžných ptáků.
    // Tři výstelky Atlasu vajec (oddíl 102) a krásnější super vzácná vejce (oddíl 105) +0,4 MiB, celkem asi 53,7 MiB.
    // Podklady nátěru realistických vajec na obrysu druhu a 24 společných vzorů (oddíl 82, scripts/vejce-nater.py) +1,4 MiB, celkem asi 55 MiB.
    // Hráč stáhne jen masku a vzor svého vejce (asi 45 kB).
    // 59 MiB: od 22. 12. 2026 osm běžných ptáků (docs/obrazky/99: těla, výrazy, křídla, masky scény, přírodní vejce a jejich nátěr,
    // +3,4 MiB), celkem asi 58,3 MiB. Přírodní vejce devíti bezobratlých s podklady nátěru (docs/obrazky/106) +0,6 MiB a masky scény
    // vajec, skořápek a bezobratlých uložené bezztrátově (stejné bod po bodu) −0,2 MiB. S novými křídly kokatrice, amfisbaeny a husy (docs/obrazky/107)
    // celkem asi 59,1 MiB, proto limit 60 MiB.
    // 23. 12. 2026: 72 pozadí domovů v rozlišení zdroje (768 × 1360 místo zvětšených 1080 × 1912, oddíl 87) −3,4 MiB, celkem asi 56,2 MiB. Limit zůstává.
    // Zbylých 580 masek scény bezztrátově (oddíl 101) −0,4 MiB, celkem asi 55,8 MiB. Tajemné hnízdo (oddíl 109) +0,25 MiB, celkem asi 56,1 MiB.
    // 62 MiB: od 25. 12. 2026 Garuda, Aruna a cikavac, dvě vejce, dva domovy a dva pásy nepořádku (docs/obrazky/113, +2,3 MiB), celkem asi 59,8 MiB.
    // 67 MiB: od 25. 12. 2026 Lochneska a jednorožec (oddíl 115) a osm vzácných ptáků s pestrými vejci (alkoun, drozd, cetie, emu, tinama, sokol, kulík, vlhovec; oddíl 117:
    // těla, výrazy, křídla, masky scény, přírodní vejce, skořápky a podklady nátěru), celkem asi 64,4 MiB.
    // 70 MiB: od 28. 12. 2026 52 ikon nových předmětů a nálezů (docs/obrazky/127, +0,8 MiB), celkem asi 67,7 MiB.
    // 75 MiB: od 28. 12. 2026 čtyři dinosauři, kapr koi, krevetka, šest vajec, Podvodní zahrada a káď (docs/obrazky/126, +3 MiB), celkem asi 70,2 MiB.
    // 78 MiB: od 29. 12. 2026 Hydra a bazilišek, dvě vejce, domov Bažina, její nepořádek a zážitek (docs/obrazky/136), celkem asi 76 MiB.
    // 83 MiB: od 29. 12. 2026 pět legendárních tvorů, pět vajec, domovy Sad, Vodopád a Ostrovní les (docs/obrazky/137), celkem asi 80,4 MiB.
    // 88 MiB: od 30. 12. 2026 tři božští tvorové, tři vejce a domovy Hvězdný kruh, První pahorek a Zlaté duny (docs/obrazky/139), celkem asi 83,7 MiB.
    // 95 MiB: od 30. 12. 2026 mlynařík dlouhoocasý a další čeští ptáci (docs/obrazky/144).
    // 105 MiB: od 30. 12. 2026 křivka obecná, brkoslav severní a králíček obecný (docs/obrazky/151).
    // 107 MiB: od 30. 12. 2026 zasněžený dub, lípa a skála (oddíl 153, devět pozadí, +2 MiB), stahuje se jen obrázek vlastního hnízda
    assert.ok(total < 107 * 1024 * 1024, `celkem ${total} B`);
    // GitHub Pages kopírují celou složku icons
    assert.match(fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'pages.yml'), 'utf8'), /cp -r [^\n]* icons [^\n]*_site\/app\//);
});

// Masky scény jsou bezztrátové (WebP VP8L, docs/obrazky/101-mezery-v-maskach.md): stejná průhlednost bod po bodu a menší soubor.
// Vyrábějí je dva skripty, oba je tak musí i ukládat, ať další převod nevrátí starý formát (VP8X se zvláštní průhledností).
test('masky scény jsou uložené bezztrátově a skripty je tak ukládají', () => {
    const masks = fs.readdirSync(OUT).filter(file => file.endsWith('-scena.webp'));
    assert.ok(masks.length > 900, `masek je ${masks.length}`);
    const old = masks.filter(file => fs.readFileSync(path.join(OUT, file)).toString('latin1', 12, 16) !== 'VP8L');
    assert.deepEqual(old, [], 'masky ve starém formátu');
    const script = (name) => fs.readFileSync(path.join(ROOT, 'scripts', name), 'utf8');
    assert.match(script('hnizdo-art.py'), /if name\.endswith\('-scena'\): opts = \{'lossless': True, 'quality': 100\}/);
    assert.match(script('hnizdo-mezery.py'), /\.save\(mask_path\(name\), 'WEBP', lossless=True, quality=100, method=4\)/);
});

// Snímky křídel sedí na tělo: dekódování WebP v Chromiu (jako ve hře), porovnání pixelů ve 512 × 512.
//  - oči a obličej zůstanou z těla a výrazů: vrstva křídel je v místě očí (rozdíl těla a zavřených očí) průhledná,
//  - šev: kde vrstva křídel přechází do průhledna (měkký okraj), se výsledek skoro neliší od těla (medián; posun by tu zdvojil čáry),
//  - mimo křídla jsou masky scény těla a s křídly stejné (při výměně masky se nic jiného nepohne),
//  - křídla se opravdu pohnula (vrstva i obrys sovy se změnily),
//  - tělo nemá v obličeji díry (šedý závoj sýce rousného a puštíka bradatého není mezera mezi nohama); snímek s křídly mimo
//    křídla kopíruje masku těla (předchozí bod), pod zvednutým křídlem smí být mezera.
let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) { /* bez Playwrightu se kontrola pixelů přeskočí */ }
// Schválené mezery v maskách scény (scripts/hnizdo-mezery.py, slovník MEZERY): body okem zkontrolovaných míst mezi křídlem, zády,
// ocasem a nohama, kde má být vidět pozadí. Klíč je obrázek (druh-fáze), hodnota seznam [x, y] ve 512 × 512.
const GAPS = (() => {
    const script = fs.readFileSync(path.join(ROOT, 'scripts', 'hnizdo-mezery.py'), 'utf8');
    const block = script.match(/^MEZERY = \{\n([\s\S]*?)^\}/m)[1];
    return Object.fromEntries([...block.matchAll(/'([a-z]+-\d(?:-kridla)?)': \[([^\]]*)\]/g)].map(([, name, list]) =>
        [name, [...list.matchAll(/\((\d+(?:\.\d+)?), (\d+(?:\.\d+)?)/g)].map(p => [Math.round(p[1]), Math.round(p[2])])]));
})();
// Strop pro plochu schválených mezer v horní polovině těla (px): nejvíc jich má dospívající amfisbaena, 835 px uvnitř stočeného ocasu
const GAP_MAX = 900;

test('snímky křídel sedí na tělo pixel po pixelu, oči a obličej zůstanou z těla', { skip: !chromium && 'Playwright není nainstalovaný' }, async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    try {
        const page = await browser.newPage();
        const data = (name) => `data:image/webp;base64,${fs.readFileSync(path.join(OUT, `${name}.webp`)).toString('base64')}`;
        const results = [];
        for (const wings of WINGS) {
            const body = wings.replace(/-kridla$/, '');
            const r = await page.evaluate(async ([urls, far, gaps]) => {
                const read = async (url) => {
                    const img = new Image();
                    img.src = url;
                    await img.decode();
                    const canvas = document.createElement('canvas');
                    canvas.width = 512;
                    canvas.height = 512;
                    const ctx = canvas.getContext('2d', { willReadFrequently: true });
                    ctx.drawImage(img, 0, 0);
                    return ctx.getImageData(0, 0, 512, 512).data;
                };
                const [body, closed, layer, sceneBody, sceneWings] = await Promise.all(urls.map(read));
                // Výraz zavřených očí je vrstva jen s očima: oko = kde vrstva kreslí a liší se od těla
                const n = 512 * 512;
                let eyePx = 0, eyeMax = 0, outPx = 0, outBad = 0, ghost = 0, wingPx = 0, sceneChanged = 0;
                const seam = [];
                // Okolí křídel: vrstva (průhlednost > 0) rozšířená o 40 px (posuvné okno přes součty v řádcích a pak ve sloupcích)
                const R = 40;
                const grow = (mask, step, len, lines, lineStep) => {
                    const out = new Uint8Array(n);
                    for (let l = 0; l < lines; l++) {
                        let count = 0;
                        const at = (i) => l * lineStep + i * step;
                        for (let i = 0; i < Math.min(R, len); i++) count += mask[at(i)];
                        for (let i = 0; i < len; i++) {
                            if (i + R < len) count += mask[at(i + R)];
                            if (i - R - 1 >= 0) count -= mask[at(i - R - 1)];
                            out[at(i)] = count > 0 ? 1 : 0;
                        }
                    }
                    return out;
                };
                const has = new Uint8Array(n);
                for (let i = 0; i < n; i++) has[i] = layer[i * 4 + 3] > 0 ? 1 : 0;
                const near = grow(grow(has, 1, 512, 512, 512), 512, 512, 512, 1);
                for (let i = 0; i < n; i++) {
                    const k = i * 4;
                    const la = layer[k + 3];
                    const eye = closed[k + 3] > 200 && Math.max(Math.abs(body[k] - closed[k]), Math.abs(body[k + 1] - closed[k + 1]), Math.abs(body[k + 2] - closed[k + 2])) > 60 && body[k + 3] > 250
                        && !(far && Math.hypot(i % 512 - far[0], Math.floor(i / 512) - far[1]) <= far[2]);
                    if (eye) { eyePx++; eyeMax = Math.max(eyeMax, la); }
                    // Měkký okraj vrstvy: o kolik se tu výsledek (vrstva přes tělo) liší od těla
                    if (la > 5 && la < 120 && body[k + 3] > 250) seam.push(la / 255 * (Math.abs(layer[k] - body[k]) + Math.abs(layer[k + 1] - body[k + 1]) + Math.abs(layer[k + 2] - body[k + 2])) / 3);
                    // Daleko od křídel stejné masky scény; nikde nesmí maska s křídly odkrýt místo, kde vrstva nic nemaluje
                    // (ukázalo by se tam jen světlo scény). Mezera pod zvednutým křídlem (tělo zmizí) je v pořádku.
                    if (la === 0 && !near[i]) { outPx++; if (Math.abs(sceneBody[k + 3] - sceneWings[k + 3]) > 12) outBad++; }
                    if (la === 0 && sceneWings[k + 3] - sceneBody[k + 3] > 40) ghost++;
                    if (la > 128) wingPx++;
                    if (Math.abs(sceneBody[k + 3] - sceneWings[k + 3]) > 128) sceneChanged++;
                }
                const solid = (scene, x, y) => scene[(y * 512 + x) * 4 + 3] > 128;
                let top = 512, bottom = 0;
                for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) if (solid(sceneBody, x, y)) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
                // Průhledná místa spojená s okrajem obrázku (reach 1) a uzavřené díry na schválené mezeře (reach 2). Schválená je celá
                // souvislá díra, jen když v ní leží bod z MEZERY pro tentýž obrázek; bod na neprůhledném místě neplatí.
                const reach = new Uint8Array(n);
                const flood = (starts, mark) => {
                    const stack = [];
                    const open = (p) => { if (!reach[p] && sceneBody[p * 4 + 3] <= 128) { reach[p] = mark; stack.push(p); } };
                    starts.forEach(open);
                    while (stack.length) {
                        const p = stack.pop();
                        const x = p % 512;
                        if (x > 0) open(p - 1);
                        if (x < 511) open(p + 1);
                        if (p >= 512) open(p - 512);
                        if (p < n - 512) open(p + 512);
                    }
                };
                flood(Array.from({ length: 512 }, (_, i) => [i, 511 * 512 + i, i * 512, i * 512 + 511]).flat(), 1);
                flood(gaps.map(([x, y]) => y * 512 + x), 2);
                // Díry v obličeji: průhledné místo (maska scény) v horní polovině sovy, obklopené sovou ze všech stran ve stejném řádku i sloupci
                let holes = 0;
                // Uzavřené díry: průhledná místa v horní polovině těla, která nejsou spojená s okrajem obrázku (tvorové mají v obrysu
                // přirozené zářezy – rohy, ostny, dlouhý krk –, které by předchozí odhad počítal jako díry). Schválené mezery se sčítají zvlášť.
                let enclosed = 0, approved = 0;
                for (let y = top; y < top + (bottom - top) * 0.5; y++) for (let x = 0; x < 512; x++) {
                    if (solid(sceneBody, x, y)) continue;
                    const mark = reach[y * 512 + x];
                    if (mark === 2) { approved++; continue; }
                    if (!mark) enclosed++;
                    let l = false, rr = false, u = false;
                    for (let d = 1; d < 120 && !(l && rr && u); d++) { l = l || (x - d >= 0 && solid(sceneBody, x - d, y)); rr = rr || (x + d < 512 && solid(sceneBody, x + d, y)); u = u || (y - d >= 0 && solid(sceneBody, x, y - d)); }
                    if (l && rr && u) holes++;
                }
                seam.sort((x, y) => x - y);
                return { eyePx, eyeMax, seam: seam.length ? seam[seam.length >> 1] : 99, seamPx: seam.length, outBad: outBad / outPx, ghost, wing: wingPx / n, scene: sceneChanged / n, holes, enclosed, approved };
            }, [[data(body), data(`${body}-zavrene`), data(wings), data(`${body}-scena`), data(`${wings}-scena`)], FAR_EYE_UNDER_WING[wings] || null, GAPS[body.replace(/^hnizdo-/, '')] || []]);
            results.push([wings, r]);
            if (process.env.WINGS_DEBUG) console.log(wings, JSON.stringify(r));
            // Sovy mají velké oči zepředu; tvorové z profilu (dospělý tučňák) mají oko malé
            // Ptáci, kteří nejsou sovy (ledňáček, oddíl 59), jako tvorové: z poloprofilu, dlouhý zobák dělá v obrysu zářezy
            const owl = !Nest.isCreatureSp(body.replace(/^hnizdo-/, '').replace(/-\d$/, ''));
            assert.ok(r.eyePx > (owl ? 300 : 30), `${wings}: oči nalezené (${r.eyePx} px)`);
            assert.ok(r.eyeMax <= 24, `${wings}: vrstva křídel nesahá na oči (${JSON.stringify(r)})`);
            // Tvorové s úzkým tělem pod křídlem (amfisbaena ve fázi 3) mají kratší šev: posun hlídá medián, délka jen to, že šev je vidět
            assert.ok(r.seamPx > (owl ? 500 : 200) && r.seam < 4, `${wings}: šev bez posunu (${JSON.stringify(r)})`);
            // U tvorů s dlouhými složenými křídly (pterodaktyl) zmizí se zvednutím i jejich špička dál od nové vrstvy: trochu víc rozdílu
            // Bennu ve fázi 5 má složené křídlo až přes ocas, s rozpjatými křídly jeho špička zmizí (oddíl 137)
            // Modřinka: stejně zmizí špička složeného křídla u ocasu, z malého ptáčka je to větší podíl (oddíl 138)
            const outMax = owl ? 0.0005 : /^hnizdo-modrinka-/.test(wings) ? 0.03 : wings === 'hnizdo-bennu-5-kridla' ? 0.005 : 0.003;
            assert.ok(r.outBad < outMax, `${wings}: mimo křídla stejná maska scény (${JSON.stringify(r)})`);
            assert.ok(r.ghost < 40, `${wings}: maska s křídly neodkryje místo bez peří (${JSON.stringify(r)})`);
            assert.ok(r.wing > 0.012, `${wings}: křídla se pohnula (${JSON.stringify(r)})`);
            assert.ok(r.scene > 0.003, `${wings}: obrys sovy s křídly je jiný (${JSON.stringify(r)})`);
            // Výr Blakistonův má rozcuchaná ouška svěšená do stran: se zvednutým křídlem vznikne pod nimi přirozený zářez (žádná uzavřená
            // díra), proto se u něj počítají jen uzavřené díry jako u tvorů (docs/OBRAZKY.md oddíl 59)
            const notch = /^hnizdo-blakiston-/.test(body);
            // Díra se nepočítá, jen když v ní leží schválený bod z MEZERY (okem zkontrolované místo, kde je vidět pozadí: smyčka ocasu
            // amfisbaeny 4, mezery mezi krkem, hřbetem a křídly dráčka 2). Jinak by test nutil nechat v masce krémová místa z okraje
            // samolepky. Všechny ostatní díry, hlavně v obličeji, se dál sčítají proti 80 px. Schválené mezery mají vlastní strop,
            // aby omylem vyříznutý velký kus těla kolem schváleného bodu neprošel.
            assert.ok((owl && !notch ? r.holes : r.enclosed) < 80, `${wings}: bez děr v obličeji (${JSON.stringify(r)})`);
            // Ohnivák ve fázi 5: vějíř ocasních per má mezi pery čtyři velké mezery (oddíl 137), zkontrolované okem
            assert.ok(r.approved < (wings === 'hnizdo-ohnivak-5-kridla' ? 1000 : GAP_MAX), `${wings}: schválené mezery nejsou větší než dosud (${JSON.stringify(r)})`);
        }
        assert.equal(results.length, WINGS.length);
    } finally {
        await browser.close();
    }
});

test('karta s roztaženými křídly: jen jeden pár křídel, čistý okraj samolepky a žádný tmavý zbytek v mezeře', { skip: !chromium && 'Playwright není nainstalovaný' }, async () => {
    // Obrys dává maska scény -kridla-scena, stejná pro všechny barvy i vzory (nest-card.js wingShape a wingedBody)
    for (const name of WINGS) {
        const [, s, n] = name.match(/^hnizdo-([a-z]+)-(\d)-kridla$/);
        for (const look of [s, `${s}~ledova`]) {
            const file = NestCard.wingShape(Nest.wingArt(look, Number(n)));
            assert.equal(file, `icons/hnizdo/${name}-scena.webp`);
            assert.ok(fs.existsSync(path.join(ROOT, file)), file);
        }
    }
    assert.equal(NestCard.wingShape(Nest.wingArt('wyverna~astralni', 5)), 'icons/hnizdo/hnizdo-wyverna-5-kridla-scena.webp');
    assert.equal(NestCard.wingShape(''), '');
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    try {
        const page = await browser.newPage();
        for (const file of ['nest-cards.js', 'nest-nater.js', 'nest-card.js']) await page.addScriptTag({ path: path.join(ROOT, file) });
        const data = (name) => `data:image/webp;base64,${fs.readFileSync(path.join(OUT, `${name}.webp`)).toString('base64')}`;
        for (const wings of WINGS) {
            const body = wings.replace(/-kridla$/, '');
            const r = await page.evaluate(async (urls) => {
                const [bodyImg, eyes, layer, mask] = await Promise.all(urls.map(async url => { const img = new Image(); img.src = url; await img.decode(); return img; }));
                const N = 512;
                const read = (image) => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.drawImage(image, 0, 0); return g.getImageData(0, 0, N, N).data; };
                const out = read(window.MudrlantNestCard.wingedBody([bodyImg, eyes, layer], mask));
                const shape = read(mask);
                // Vzdálenost od obrysu: 4 px (celá obrysová čára) a 10 px (celý okraj samolepky)
                const near = (r) => {
                    const row = new Uint8Array(N * N), res = new Uint8Array(N * N);
                    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let d = -r; d <= r && !row[y * N + x]; d++) if (x + d >= 0 && x + d < N && shape[(y * N + x + d) * 4 + 3] > 20) row[y * N + x] = 1;
                    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let d = -r; d <= r && !res[y * N + x]; d++) if (y + d >= 0 && y + d < N && row[(y + d) * N + x]) res[y * N + x] = 1;
                    return res;
                };
                const ink = near(4), rim = near(10);
                let dark = 0, far = 0, hole = 0;
                for (let i = 0; i < N * N; i++) {
                    const a = out[i * 4 + 3];
                    if (!ink[i] && a > 60 && Math.min(out[i * 4], out[i * 4 + 1], out[i * 4 + 2]) < 190) dark++;
                    if (!rim[i] && a > 20) far++;
                    if (shape[i * 4 + 3] > 250 && a < 235) hole++;
                }
                return { dark, far, hole };
            }, [data(body), data(`${body}-stastne`), data(wings), data(`${wings}-scena`)]);
            assert.deepEqual([r.dark, r.far], [0, 0], `${wings}: mimo obrys jen světlý okraj (${JSON.stringify(r)})`);
            assert.ok(r.hole < 60, `${wings}: tělo a křídla bez děr (${JSON.stringify(r)})`);
        }
    } finally {
        await browser.close();
    }
});

test('Vánoční krmítko: přední okraj hnízda je vrstva z obrázku (výřez pozadí s průhledností), ne maska v CSS', () => {
    const script = fs.readFileSync(path.join(ROOT, 'scripts', 'hnizdo-art.py'), 'utf8');
    const box = script.match(/^FRONT_BOX = \((\d+), (\d+), (\d+), (\d+)\)/m).slice(1).map(Number);
    const ui = readSource('nest-ui.js');
    // nest-ui.js klade vrstvu přesně na výřez FRONT_BOX (pixely pozadí 1080 × 1912)
    assert.deepEqual(ui.match(/const KRM_FRONT = \[(\d+), (\d+), (\d+), (\d+)\];/).slice(1).map(Number), box);
    assert.match(ui, /krmitko-\$\{tod\}-predek\.webp/);
    for (const name of FRONTS) {
        const info = webp(name);
        assert.deepEqual(info.size, [box[2] - box[0], box[3] - box[1]], `${name}: ${info.size}`);
        assert.ok(info.alpha, `${name}: průhlednost`);
        assert.ok(info.bytes < 40000, `${name}: ${info.bytes} B`);
    }
    // Žádná eliptická maska přes pozadí (hranice musí kopírovat seno)
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    assert.doesNotMatch(css.match(/\.hn-front-krm \{[^}]*\}/)[0], /mask/);
});

// Speciální domovy (docs/OBRAZKY.md oddíl 87): každý domov má tři denní doby se stejnou kompozicí ze zdrojů v branding/hnizdo/domovy,
// pozadí v rozlišení zdroje (768 × 1360, poměr 1080 : 1912, bez průhlednosti, do 240 kB) a přední vrstvu přesně ve výřezu domov_box() ze scripts/hnizdo-art.py
// (hra ji klade na x0, y0 v pixelech pozadí: x0 = nejmenší x hrany, y0 = nejmenší y hrany − přechod − zvlnění − 2, x1 = největší x,
// y1 = DOMOV_BOTTOM, jinak nejnižší bod hrany, nejmíň 1260)
test('speciální domovy: tři denní doby, pozadí 768 × 1360 v poměru ostatních a přední vrstva ve výřezu podle hrany pelíšku', () => {
    const script = fs.readFileSync(path.join(ROOT, 'scripts', 'hnizdo-art.py'), 'utf8');
    const list = script.match(/^DOMOVY = \[([^\]]+)\]/m)[1].match(/'([a-z]+)'/g).map(x => x.slice(1, -1));
    assert.deepEqual(list, DOMOVY, 'seznam domovů v testu odpovídá scripts/hnizdo-art.py');
    const sources = fs.readdirSync(path.join(ROOT, 'branding', 'hnizdo', 'domovy')).sort();
    assert.deepEqual(sources, DOMOVY.flatMap(d => ['den', 'soumrak', 'noc'].map(tod => `${d}-${tod}.jpg`)).sort(), 'zdroje domovů');
    const block = script.slice(script.indexOf('DOMOV_EDGE = {'), script.indexOf('\n}\n', script.indexOf('DOMOV_EDGE = {')));
    const wobble = Object.fromEntries([...script.match(/^DOMOV_WOBBLE = \{[^}]+\}/m)[0].matchAll(/'([a-z]+)': (\d+)/g)].map(m => [m[1], Number(m[2])]));
    const bottoms = Object.fromEntries([...script.match(/^DOMOV_BOTTOM = \{[^}]*\}/m)[0].matchAll(/'([a-z]+)': (\d+)/g)].map(m => [m[1], Number(m[2])]));
    // Průsvitná hladina nad hranou (Tajemná tůňka): vrstva začíná u čáry ponoru
    const water = Object.fromEntries([...script.match(/^DOMOV_WATER = \{[^}]*\}/m)[0].matchAll(/'([a-z]+)': \((\d+), (\d+)/g)].map(m => [m[1], Number(m[2]) - Number(m[3]) - 4]));
    const edges = Object.fromEntries([...block.matchAll(/'([a-z]+)': \(([\d.]+), \[([^\]]+)\]\)/g)].map(m => [m[1], { feather: Number(m[2]), pts: [...m[3].matchAll(/\((\d+), (\d+)\)/g)].map(p => [Number(p[1]), Number(p[2])]) }]));
    assert.deepEqual(Object.keys(edges).sort(), [...DOMOVY].sort(), 'každý domov má hranu přední vrstvy');
    for (const domov of DOMOVY) {
        const { feather, pts } = edges[domov];
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        for (let i = 1; i < xs.length; i++) assert.ok(xs[i] > xs[i - 1], `${domov}: hrana zleva doprava`);
        // Pelíšek je uprostřed: hrana kryje střed šířky a uprostřed (x 540) nejde hlouběji než 100 px pod nohy v dubu (y 1147);
        // rovné plochy (list, leknín, kra, polštář) mají hranu až pod stínem tvora, zídka po kraji horní desky
        assert.ok(xs[0] < 540 && xs[xs.length - 1] > 540, `${domov}: hrana přes střed`);
        assert.ok(Math.min(...ys) > 1000 && Math.min(...ys) < 1250, `${domov}: vršek hrany ${Math.min(...ys)}`);
        const mid = pts.findIndex(p => p[0] >= 540);
        // Hnízdo na Prvním pahorku má nižší přední okraj, tvor v něm proto sedí o kousek hlouběji
        const deep = domov === 'pahorek' ? 1265 : 1247;
        assert.ok(pts[mid][1] <= deep && pts[mid - 1][1] <= deep, `${domov}: hrana uprostřed ${pts[mid][1]}`);
        const box = [Math.trunc(Math.min(...xs)), Math.trunc(Math.min(Math.min(...ys) - feather - (wobble[domov] || 0) - 2, water[domov] || Infinity)), Math.ceil(Math.max(...xs)), bottoms[domov] || Math.max(1260, Math.max(...ys))];
        // Hra klade vrstvu přesně na tenhle výřez (nest-domovy-ui.js FRONT_PX)
        assert.deepEqual(DomovyUi.FRONT_PX[domov], box, `${domov}: výřez přední vrstvy ve hře`);
        // Tvor usazený v pelíšku (BED_PX, na zídce BED_Y): vrstva sahá aspoň 100 px pod jeho nohy (ocasy, rámeček tvora ve fázi 5)
        const feet = 1147 + DomovyUi.BED_PX[domov] + (DomovyUi.BED_Y[domov] || 0);
        assert.ok(DomovyUi.BED_PX[domov] >= 0 && feet + 100 <= box[3], `${domov}: spodní kraj vrstvy ${box[3]} pod nohama v ${feet}`);
        for (const tod of ['den', 'soumrak', 'noc']) {
            const bg = webp(`domov-${domov}-${tod}`);
            assert.deepEqual(bg.size, [768, 1360], `domov-${domov}-${tod}: ${bg.size}`);
            assert.ok(!bg.alpha, `domov-${domov}-${tod}: bez průhlednosti`);
            // Stejný poměr stran jako ostatní pozadí: hra počítá v pixelech 1080 × 1912, na celé výšce smí chybět nejvýš 1 px
            assert.ok(Math.abs(bg.size[1] * 1080 / bg.size[0] - 1912) <= 1, `domov-${domov}-${tod}: poměr stran`);
            assert.ok(bg.bytes <= 240000, `domov-${domov}-${tod}: ${bg.bytes} B`);
            const front = webp(`domov-${domov}-${tod}-predek`);
            assert.deepEqual(front.size, [box[2] - box[0], box[3] - box[1]], `domov-${domov}-${tod}-predek: ${front.size}, výřez ${box}`);
            assert.ok(front.alpha, `domov-${domov}-${tod}-predek: průhlednost`);
            assert.ok(front.bytes < 60000, `domov-${domov}-${tod}-predek: ${front.bytes} B`);
        }
    }
    // Obrázky domovů (asi 9,5 MiB) se jako ostatní obrázky Hnízda neukládají při instalaci, stáhnou se až při použití
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert.ok(!/icons\/hnizdo\/domov-/.test(sw), 'domovy nejsou v předběžné mezipaměti sw.js');
});

// Rovné plochy (přání hráče 21. 12. 2026, beruška na louce): hrana přední vrstvy uprostřed souvislé plochy by stín pod nohama usekla
// rovnou čarou. U listu, leknínu, kry, polštáře a plochého vršku starého kmene proto vede až pod stínem dospělého tvora na telefonu (scéna 364 × 440 = box tvora
// 810 px pozadí, stín .hn-shadow 58 % × 9 % boxu se středem v 88,5 %, za soumraku o 4 % boxu vlevo; hlídá se viditelné jádro stínu,
// 80 % poloměru). Zídka stojí na horní desce o DomovyUi.BED_Y výš, hrana jde po jejím předním kraji a kryje prsty jen tam, kde je kraj výš.
// V dílně stojí tvor o DomovyUi.BED_Y výš uprostřed horní plochy polštáře, ne u předního švu (přání hráče 21. 12. 2026, robot).
test('speciální domovy: na rovných plochách hrana přední vrstvy neusekne stín, ještěrka stojí na desce zídky, robot uprostřed polštáře', () => {
    const script = fs.readFileSync(path.join(ROOT, 'scripts', 'hnizdo-art.py'), 'utf8');
    const block = script.slice(script.indexOf('DOMOV_EDGE = {'), script.indexOf('\n}\n', script.indexOf('DOMOV_EDGE = {')));
    const edges = Object.fromEntries([...block.matchAll(/'([a-z]+)': \(([\d.]+), \[([^\]]+)\]\)/g)].map(m => [m[1], [...m[3].matchAll(/\((\d+), (\d+)\)/g)].map(p => [Number(p[1]), Number(p[2])])]));
    // Monotónní kubická křivka (Fritsch–Carlson) jako scripts/hnizdo-art.py monotone_curve
    const curve = (pts, x) => {
        const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), n = X.length;
        const h = X.slice(1).map((v, i) => v - X[i]), d = h.map((hv, i) => (Y[i + 1] - Y[i]) / hv);
        const m = Y.map(() => 0); m[0] = d[0]; m[n - 1] = d[n - 2];
        for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
        let i = 0; while (i < n - 2 && x >= X[i + 1]) i++;
        const t = (x - X[i]) / h[i];
        return Y[i] * (2 * t ** 3 - 3 * t ** 2 + 1) + h[i] * m[i] * (t ** 3 - 2 * t ** 2 + t) + Y[i + 1] * (-2 * t ** 3 + 3 * t ** 2) + h[i] * m[i + 1] * (t ** 3 - t ** 2);
    };
    const box = 810;
    for (const domov of ['louka', 'jezirko', 'kra', 'dilna', 'kmen']) {
        assert.equal(DomovyUi.BED_PX[domov], 0, `${domov}: tvor stojí na ploše`);
        for (const shift of [0, -0.04]) {
            const cx = 540 + (DomovyUi.BED_X[domov] || 0) + shift * box, cy = 1147 + (DomovyUi.BED_Y[domov] || 0) + 0.005 * box, hw = 0.29 * box * 0.8, hh = 0.045 * box * 0.8;
            for (let x = Math.ceil(cx - hw); x <= cx + hw; x += 2) {
                const bottom = cy + hh * Math.sqrt(Math.max(0, 1 - ((x - cx) / hw) ** 2));
                assert.ok(curve(edges[domov], x) >= bottom, `${domov}: hrana ${curve(edges[domov], x).toFixed(0)} nad stínem ${bottom.toFixed(0)} v x ${x}`);
            }
        }
    }
    // Zídka: tvor stojí na horní desce (zadní kraj asi v 940, přední šikmo v 1020–1070), celý před jejím předním krajem
    const feet = 1147 + DomovyUi.BED_Y.zidka;
    assert.ok(feet > 990 && feet < 1035, `zídka: nohy v ${feet}`);
    for (const x of [330, 400, 460, 540, 620]) assert.ok(curve(edges.zidka, x) >= feet, `zídka: noha v x ${x} na desce`);
    // Dílna: horní plocha polštáře je asi v 997–1180, robot stojí uprostřed ní, ne u předního švu (přání hráče 21. a 30. 12. 2026)
    const cushion = 1147 + DomovyUi.BED_Y.dilna;
    assert.ok(Math.abs(cushion - (997 + 1180) / 2) <= 15, `dílna: nohy v ${cushion}`);
});

// Prskavka dospělé želvičky (docs/OBRAZKY.md oddíl 51, scripts/hnizdo-art.py SPARKLERS): statické paprsky a jiskry jsou z těla, výrazů,
// masky scény i barevných variant pryč (jiskry animuje hra, nest-album.js sparkler), zůstala tyčinka a malá záře na hrotu (Nest.SPARKLER).
test('prskavka želvičky: kolem hrotu nejsou statické jiskry, jen tyčinka a záře', { skip: !chromium && 'Playwright není nainstalovaný' }, async () => {
    const [tx, ty] = Nest.SPARKLER.zelvicka;
    const barvy = fs.readdirSync(path.join(OUT, 'barvy')).filter(f => /^hnizdo-zelvicka-5-(?!kridla)[a-z-]+\.webp$/.test(f)).map(f => `barvy/${f.replace(/\.webp$/, '')}`);
    const names = ['hnizdo-zelvicka-5', 'hnizdo-zelvicka-5-scena', ...EXPRESSIONS.map(e => `hnizdo-zelvicka-5-${e}`), 'hnizdo-zelvicka-5-mrk', ...barvy];
    assert.ok(barvy.length >= 7 * 6, `barevné varianty: ${barvy.length}`);
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    try {
        const page = await browser.newPage();
        for (const name of names) {
            const url = `data:image/webp;base64,${fs.readFileSync(path.join(OUT, `${name}.webp`)).toString('base64')}`;
            const r = await page.evaluate(async ({ url, tx, ty }) => {
                const img = new Image();
                img.src = url;
                await img.decode();
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 512;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                ctx.drawImage(img, 0, 0);
                const d = ctx.getImageData(0, 0, 512, 512).data;
                const cx = tx * 512, cy = ty * 512;
                // Tyčinka míří od hrotu dolů doleva (ke tlapce): pás 11 px kolem ní se nepočítá (dřív tu bylo přes 2000 neprůhledných pixelů jisker)
                const ux = -0.27, uy = 0.963;
                let ring = 0, opaque = 0;
                for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
                    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
                    // Mezikruží, kde bývaly paprsky; vlevo od hrotu jen kousek (dál je hlava)
                    if (r < 14 || r > 56 || dx < -12) continue;
                    const t = dx * ux + dy * uy;
                    if (t > 0 && Math.abs(dx * uy - dy * ux) < 11) continue;
                    ring++;
                    if (d[(y * 512 + x) * 4 + 3] > 40) opaque++;
                }
                const k = (Math.round(cy) * 512 + Math.round(cx)) * 4;
                return { ring, opaque, tip: d[k + 3], bright: d[k] + d[k + 1] + d[k + 2] };
            }, { url, tx, ty });
            assert.ok(r.ring > 4000, `${name}: ${JSON.stringify(r)}`);
            assert.ok(r.opaque < 40, `${name}: kolem hrotu nejsou statické jiskry (${JSON.stringify(r)})`);
            // Tělo a jeho barevné varianty: na hrotu svítí záře (výrazy jsou vrstvy jen s očima, maska scény jen průhlednost)
            if (!/-(zavrene|stastne|smutne|velke|mrk|scena)(-|$)/.test(name)) assert.ok(r.tip > 100 && r.bright > 600, `${name}: záře na hrotu (${JSON.stringify(r)})`);
        }
    } finally {
        await browser.close();
    }
});

test('obaly dárků (oddíl 70): osm stejně velkých průhledných obrázků 384 × 384, malé, ne v předběžné mezipaměti', () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const name of OBALY) {
        const info = webp(name);
        assert.deepEqual(info.size, [384, 384], `${name}: ${info.size}`);
        assert.equal(info.alpha, true, `${name}: průhlednost`);
        assert.ok(info.bytes <= 32 * 1024, `${name}: ${info.bytes} B`);
        assert.ok(!sw.includes(`${name}.webp`), `${name} není v sw.js`);
    }
    // Aplikace používá právě tyhle obaly (nest-obaly.js, oddíl 34c), ve stejném pořadí jako výběr Vzhled dárku
    assert.deepEqual(Nest.WRAP_IDS.map(id => Nest.wrapArt(id).replace(/^icons\/hnizdo\/|\.webp$/g, '')), OBALY);
});
