// Balíky Karetního duelu pro server (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.7 a 98.20). Vyrábí je nasazení (pages.yml):
//   node scripts/duel-motor.js _site/app
// Do složky zapíše:
// - duel-motor-<otisk>.js     engine, katalog, okruhy, rada parťáka a rozhodčí (vstup duel-server.js). Na něm se hra hraje.
// - duel-priprava-<otisk>.js  celé Hnízdo a obrazovka přípravy, jen pro ověření balíčku před hrou (vstup duel-priprava.js).
// - duel-motor.json           { motor, priprava } = otisky právě nasazených balíků. Podle něj je najde Edge Function duel.
// - duel-verze.js             otisk enginu a přípravy pro telefon (v repozitáři jsou prázdné)
// Balík = zdrojové soubory aplikace za sebou, beze změny, v pořadí závislostí (čtou se z require na začátku souborů, takže se žádný
// seznam neudržuje ručně). Jediná výjimka je quiz-core.js (418 kB): bere se z něj jen createSeededRandom, víc duel nepotřebuje.
// Otisk = prvních 32 znaků SHA-256 obsahu a je v názvu souboru, takže obsah pod jedním názvem se nikdy nezmění.
// Hned po zápisu se balíky načtou stejně jako na serveru (loadBox) a zkouška ověří, že se s nimi dá složit balíček a začít hra.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const ENTRIES = { motor: 'duel-server.js', priprava: 'duel-priprava.js' };
const CORE = 'quiz-core.js';
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const hashOf = (text) => crypto.createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 32);
const fileOf = (kind, otisk) => `duel-${kind}-${otisk}.js`;

// Soubory v pořadí závislostí, vstup poslední
const filesFor = (entry) => {
    const out = [];
    const visit = (file, from) => {
        if (out.includes(file)) return;
        if (from.includes(file)) throw new Error(`Závislosti v kruhu: ${[...from, file].join(' → ')}`);
        if (file !== CORE) for (const [, dep] of read(file).matchAll(/require\('\.\/([a-z0-9-]+\.js)'\)/g)) visit(dep, [...from, file]);
        out.push(file);
    };
    visit(entry, []);
    return out;
};
// Z quiz-core.js jen náhoda ze semínka. Je to čistá funkce bez závislostí, bere se její přesný text
const coreSource = () => {
    const { createSeededRandom } = require(path.join(ROOT, CORE));
    return `(function (root) { root.MudrlantCore = { createSeededRandom: ${createSeededRandom.toString()} }; })(typeof self !== 'undefined' ? self : this);`;
};
const bundle = (kind) => {
    const parts = filesFor(ENTRIES[kind]).map(file => `// ===== ${file} =====\n${file === CORE ? coreSource() : read(file).trimEnd()}\n`);
    return `// Karetní duel, balík pro server (${kind}). Vyrobil ho scripts/duel-motor.js ze souborů aplikace, needituje se.\n${parts.join('')}`;
};
const build = () => Object.fromEntries(Object.keys(ENTRIES).map(kind => { const code = bundle(kind); const otisk = hashOf(code); return [kind, { otisk, code, file: fileOf(kind, otisk) }]; }));

// Načtení stejně jako na serveru: kód dostane jen prázdný objekt místo globálních věcí (supabase/functions/duel/sluzba.mjs loadBox)
const HIDDEN = ['module', 'exports', 'require', 'process', 'Deno', 'fetch', 'window', 'document', 'navigator', 'caches', 'WebSocket', 'Worker'];
const loadBox = (code) => { const box = {}; new Function('self', 'globalThis', ...HIDDEN, code)(box, box); return box; };

// Zkouška: nový hráč složí balíček a hra začne a dohraje první tah
const check = (built) => {
    const { MudrlantDuelServer: Server, MudrlantDuel: Duel } = loadBox(built.motor.code);
    const box = loadBox(built.priprava.code);
    const choice = box.MudrlantDuelVyber.autofill(box.MudrlantNest.parse(null), '2026-01-01', { seed: 'zkouska', pick: null, picks: [], others: [], looks: {} });
    const ready = box.MudrlantDuelPriprava.prepare(null, '2026-01-01', 'zkouska', choice);
    if (ready.error) throw new Error(`Příprava balíčku: ${ready.error}`);
    const S = Server.create();
    let { game } = S.newGame({ seed: 'zkouska', first: 0, now: 0, sides: ['A', 'B'].map(name => ({ name, ...ready.side })) });
    for (const side of [0, 1]) game = S.act(game, side, { type: 'mulligan', cards: [] }, 1000).game;
    game = S.act(game, 0, { type: 'topic', i: 0 }, 2000).game;
    if (game.st.phase !== 'question' || Duel.VERSION !== game.st.v) throw new Error('Engine v balíku nehraje.');
    return true;
};

const write = (dir) => {
    const built = build();
    check(built);
    for (const old of fs.readdirSync(dir)) if (/^duel-(?:motor|priprava)-[0-9a-f]{32}\.js$/.test(old)) fs.rmSync(path.join(dir, old));
    for (const { file, code } of Object.values(built)) fs.writeFileSync(path.join(dir, file), code);
    const index = { motor: built.motor.otisk, priprava: built.priprava.otisk };
    fs.writeFileSync(path.join(dir, 'duel-motor.json'), `${JSON.stringify(index)}\n`);
    let version = read('duel-verze.js');
    for (const [name, otisk] of [['MOTOR', index.motor], ['PRIPRAVA', index.priprava]]) {
        if (!version.includes(`const ${name} = '';`)) throw new Error(`duel-verze.js nemá prázdné ${name}`);
        version = version.replace(`const ${name} = '';`, `const ${name} = '${otisk}';`);
    }
    fs.writeFileSync(path.join(dir, 'duel-verze.js'), version);
    return { index, built };
};

module.exports = { ENTRIES, HIDDEN, filesFor, bundle, build, hashOf, fileOf, loadBox, check, write };
if (require.main === module) {
    const dir = process.argv[2];
    if (!dir || !fs.existsSync(dir)) { console.error('Použití: node scripts/duel-motor.js <složka aplikace>'); process.exit(2); }
    const { index, built } = write(dir);
    console.log(`Balíky duelu: engine ${index.motor} (${Math.round(built.motor.code.length / 1024)} kB), příprava ${index.priprava} (${Math.round(built.priprava.code.length / 1024)} kB)`);
}
