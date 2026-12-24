// Kontrola po nasazení: jsou balíky Karetního duelu pro server opravdu na stránce? (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.20)
//   node scripts/duel-motor-kontrola.js [adresa aplikace]
// Stáhne duel-motor.json, oba balíky a duel-verze.js, ověří otisky, porovná je s balíky ze zdrojových souborů v téhle složce a zkusí s nimi
// složit balíček a začít hru. Pouští se ze stejného commitu, který se nasadil. Stahuje curl, ať platí nastavení sítě z prostředí.
'use strict';
const { spawnSync } = require('node:child_process');
const Motor = require('./duel-motor.js');

const BASE = (process.argv[2] || 'https://taronwho.github.io/geografie-kviz/app/').replace(/\/?$/, '/');
const get = (file, fresh = false) => {
    const r = spawnSync('curl', ['-fsS', '--max-time', '30', `${BASE}${file}${fresh ? `?t=${Date.now()}` : ''}`], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
    if (r.status !== 0) throw new Error(`${file} na stránce není (${r.stderr.trim()})`);
    return r.stdout;
};
try {
    const local = Motor.build();
    const index = JSON.parse(get('duel-motor.json', true));
    const live = {};
    for (const kind of Object.keys(Motor.ENTRIES)) {
        const otisk = String(index[kind] || '');
        if (otisk !== local[kind].otisk) throw new Error(`${kind}: na stránce je ${otisk || 'nic'}, zdrojové soubory dávají ${local[kind].otisk}. Buď se ještě nenasadilo, nebo jsi v jiném commitu`);
        const code = get(Motor.fileOf(kind, otisk));
        if (Motor.hashOf(code) !== otisk) throw new Error(`${kind}: obsah nesedí na otisk v názvu`);
        live[kind] = { otisk, code };
    }
    if (!get('duel-verze.js', true).includes(`const MOTOR = '${index.motor}';`)) throw new Error('duel-verze.js nese jiný otisk, telefony by se nespárovaly');
    if (!get('duel-verze.js', true).includes(`const PRIPRAVA = '${index.priprava}';`)) throw new Error('duel-verze.js nese jiný otisk přípravy');
    Motor.check(live);
    console.log(`V pořádku: engine ${index.motor}, příprava ${index.priprava}, hra jde založit.`);
} catch (e) {
    console.error(`CHYBA: ${e.message}`);
    process.exit(1);
}
