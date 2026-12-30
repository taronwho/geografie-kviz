// Vygeneruje icons.js jen s ikonami, které aplikace používá (místo celé knihovny Lucide, 444 kB)
// Spuštění: npm run build:icons
import { writeFileSync } from 'node:fs';
import vm from 'node:vm';

const LUCIDE_VERSION = '1.48.0';
const ICONS = [
    'arrow-right', 'atom', 'beaker', 'bird', 'book-open', 'bug', 'building-2', 'calendar-days', 'calendar-range', 'castle',
    'cat', 'check', 'chevron-down', 'chevron-left', 'chevron-right', 'circle', 'circle-check', 'circle-x', 'loader', 'compass', 'crown', 'dna', 'droplets',
    'lock', 'log-in', 'log-out', 'copy', 'hash', 'pencil', 'play', 'quote', 'satellite', 'square', 'square-check-big', 'type', 'users', 'expand',
    'external-link', 'eye', 'fish', 'flag', 'flame', 'flask-conical', 'flower-2', 'gauge', 'gem', 'git-branch',
    'globe', 'globe-2', 'graduation-cap', 'grid-3x3', 'hourglass', 'house', 'image', 'info', 'keyboard', 'landmark',
    'layers', 'layout-grid', 'leaf', 'magnet', 'map', 'map-pin', 'microscope', 'minus', 'mountain', 'navigation',
    'network', 'orbit', 'palmtree', 'clover', 'paw-print', 'plus', 'repeat', 'rocket', 'ruler', 'scale', 'scroll',
    'search-x', 'send', 'settings-2', 'share-2', 'shell', 'shuffle', 'sigma', 'sprout', 'star', 'swords', 'lightbulb', 'gamepad-2', 'ban', 'shield-check', 'crosshair', 'eye-off', 'calendar-check', 'book-open-check',
    'table', 'tag', 'target', 'telescope', 'test-tube', 'thermometer', 'trash-2', 'trees', 'trophy', 'turtle', 'undo-2',
    'user', 'waves', 'wifi-off', 'x', 'zap',
    // Témata kultura, umění, sport, geologie, mytologie a vlajky
    'music', 'music-2', 'mic-vocal', 'guitar', 'piano', 'disc-3', 'book', 'library', 'feather', 'pen-tool', 'pen-line', 'book-marked',
    'book-open-text', 'scroll-text', 'clapperboard', 'film', 'popcorn', 'video', 'palette', 'brush', 'frame', 'shield', 'sparkles',
    'sun', 'moon', 'ghost', 'medal', 'dumbbell', 'bike', 'footprints', 'church', 'building', 'columns-3', 'pickaxe', 'mountain-snow',
    'hammer', 'clock', 'timer', 'calendar', 'drama', 'person-standing', 'user-round', 'venetian-mask', 'wand-sparkles', 'award', 'goal',
    'volleyball', 'hexagon', 'diamond', 'sword', 'skull', 'pyramid', 'triangle', 'tent', 'bell', 'bell-off',
    // Přátelé (friends.js) a Moje data
    'user-plus', 'user-check', 'user-minus', 'ellipsis', 'download',
    // Přežití (životy) a Nastavení → Zvuky a Vibrace (sound.js)
    'heart', 'volume-2', 'volume-x', 'vibrate',
    // Odměny (rewards.js) a odznak Seřaď
    'list-ordered',
    // Archiv turnajů
    'archive',
    // Skládačka (puzzle.js): odznak režimu, tažení dílku a tip, co se skládá
    'puzzle', 'hand', 'circle-help',
    // Pomůcka Záchrana navíc do Řetězovky (conquest.js ITEMS.chain_rescue, chain.js)
    'shield-plus',
    // Seřaď to (sorting.js): posun karty nahoru a dolů
    'chevron-up',
    // Pomůcka Vzkříšení do Dobývání (conquest.js ITEMS.revive; zástupná pečeť do dodání obrázku č. 361)
    'heart-pulse',
    // Boti v Dobývání (conquest.js BOT_LEVELS; štítek bota do dodání obrázků č. 459–468)
    'bot',
    // Téma Technika a vynálezy (ikona tématu do dodání ilustrace a kategorie)
    'cog', 'car', 'train-front', 'plane', 'ship', 'cpu', 'code', 'factory',
    // Téma Jídlo a pití (topics/jidlo.js: ikona tématu a kategorií)
    'utensils', 'soup', 'croissant', 'milk', 'apple', 'carrot', 'leafy-green', 'coffee', 'wine', 'chef-hat',
    // Jednohubka (snack.js: čip na záložce Hrát a štítek v hlavičce)
    'cookie',
    // Architektura: kategorie Mosty a tunely
    'bridge',
    // Biologie – člověk a zdraví: Lékařství, Slavní lékaři, Psychologie
    'syringe', 'stethoscope', 'brain',
    // Film: kategorie Televizní pořady
    'tv',
    // Fyzika: kategorie Astronomické jevy a pojmy
    'moon-star',
    // Sport a hry: kategorie Deskové a karetní hry, Šachy, Videohry
    'dices', 'chess-knight', 'joystick',
    // Historie: kategorie Archeologie a starověk, Mezinárodní organizace a Lidové tradice, svátky a kroje
    'amphora', 'handshake', 'egg',
    // Literatura: kategorie Divadelní hry a Jazyky a písma
    'theater', 'languages',
    // Výtvarné umění: kategorie Móda a návrháři, Design a nábytek
    'shirt', 'armchair',
    // Geologie: kategorie Přírodní katastrofy, Podnebí a klima, Počasí a oblaka
    'tornado', 'thermometer-sun', 'cloud-sun',
    // Mytologie: kategorie Náboženství, Světci a světice, Záhady a legendy
    'sun-moon', 'cross', 'search',
    // Vlajky a znaky: kategorie Měny a bankovky
    'banknote',
    // Statistiky pro nadšence (statistiky.js): ikona tipu a šipka směru řazení tabulky témat
    'chart-column', 'arrow-up', 'arrow-down',
    // Cestovní pas (passport.js): razítka států
    'stamp',
    // Burza › Nabídky (nest-burza-filtr-ui.js): druh Balíčky (balíčky karet a balíčky věcí od Mudrlanta)
    'package'
];

const toPascalCase = (name) => name.replace(/(^|-)(\w)/g, (_, __, letter) => letter.toUpperCase());

const response = await fetch(`https://unpkg.com/lucide@${LUCIDE_VERSION}/dist/umd/lucide.js`);
if (!response.ok) throw new Error(`Stažení Lucide selhalo: HTTP ${response.status}`);
const sandbox = {};
sandbox.self = sandbox;
vm.runInNewContext(await response.text(), sandbox);

const icons = {};
for (const name of ICONS) {
    const node = sandbox.lucide.icons[toPascalCase(name)];
    if (!node) throw new Error(`Ikona ${name} v Lucide ${LUCIDE_VERSION} neexistuje`);
    icons[name] = node;
}

// Vlastní ikona podle lucide music: přeškrtnutá nota = bez hudby (hudba-ui.js)
icons['music-off'] = [...icons.music, ['path', { d: 'm2 2 20 20' }]];

writeFileSync(new URL('../icons.js', import.meta.url), [
    `// Vygenerováno skriptem scripts/build-icons.mjs z Lucide ${LUCIDE_VERSION} (ISC licence, https://lucide.dev/license)`,
    `window.MUDRLANT_ICONS = ${JSON.stringify(icons)};`,
    ''
].join('\n'));
console.log(`icons.js: ${ICONS.length} ikon`);
