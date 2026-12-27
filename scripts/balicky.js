// Balíky aplikace pro nasazení (docs/sovicka/140-start-balicky.md): z 256 skriptů v index.html udělá pár souborů s otiskem obsahu
// v názvu. V repozitáři a v testech zůstávají skripty zvlášť, balí se až hotová složka webu (pages.yml):
//   node scripts/balicky.js _site/app [--stare=<složka app z předchozího nasazení>] [--esbuild=<složka balíčku esbuild>]
// Proč: krátce po nasazení mohl prohlížeč dostat novou stránku a staré skripty (GitHub Pages je nechává 10 minut v mezipaměti) a hra se
// nespustila. Jméno s otiskem se s obsahem mění, takže stránka vždy dostane právě ty skripty, ke kterým patří. Staré balíky se drží
// KEEP_DAYS dní, aby našla své i stránka otevřená z mezipaměti.
// Co udělá ve složce: js/<číslo>-<otisk>.js, styl-<otisk>.css a js/seznam.json, index.html s odkazy na ně, sw.js s dosazenými BALIKY
// (precache bere balíky místo jednotlivých skriptů). Původní soubory zůstanou na místě pro stránky z dřívějška.
// Pořadí skriptů se nemění. Každý skript běží ve vlastní funkci a jeho chyba nezastaví ty za ním, jako když byly zvlášť.
// S esbuild se vynechají komentáře a mezery (jména zůstanou, aby šly číst chyby z provozu), bez něj se skripty jen spojí.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DIR = 'js';
const LIST = 'seznam.json';
const CHUNK = 900 * 1024; // od téhle velikosti (zhuštěného kódu) začne další balík
const KEEP_DAYS = 7;
const FIRST = 'start-hlidac.js'; // zůstává zvlášť a první: hlídá, jestli se ostatní načetly
const TAG = /<script src="([^"]+)" defer><\/script>/g;
const hashOf = (text) => crypto.createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 12);

// Skripty jsou zabalené v (function …)() a na nejvyšší úrovni nic nedeklarují. Kdyby ano, ve vlastní funkci by to ostatní neviděly
const GLOBAL = /^(?:const|let|var|class|function|async function) /m;
const checkGlobals = (code, file) => {
    if (GLOBAL.test(code)) throw new Error(`${file}: deklarace mimo obal, do balíku nejde`);
    return code;
};
const wrap = (code) => `try{(function(){${code}\n}).call(self)}catch(e){setTimeout(function(){throw e})}\n`;
// Balík se spustí, jen když běžely všechny před ním. Hra bez některého z nich by padala nebo ukládala neúplný postup
const guard = (code, i) => `if((self.MudrlantBaliky||0)===${i}){self.MudrlantBaliky=${i + 1};\n${code}}\n`;
const loadEsbuild = (dir) => { try { return require(dir ? path.resolve(dir) : 'esbuild'); } catch (error) { return null; } };
const squeeze = (esbuild, code, loader) => {
    if (!esbuild) return code;
    return esbuild.transformSync(code, { loader, minifyWhitespace: true, charset: 'utf8', legalComments: 'inline', target: 'esnext' }).code;
};

const build = (dir, { stare = '', esbuild = null, today = new Date().toISOString().slice(0, 10) } = {}) => {
    const at = (...parts) => path.join(dir, ...parts);
    const html = fs.readFileSync(at('index.html'), 'utf8');
    const scripts = [...html.matchAll(TAG)].map(m => m[1]);
    if (scripts.length < 2 || new Set(scripts).size !== scripts.length) throw new Error('index.html: skripty se nepodařilo přečíst');
    if ((html.match(/<script\b/g) || []).length !== scripts.length + 1 || !html.includes(`<script src="${FIRST}"></script>`)) throw new Error(`index.html: kromě ${FIRST} čekám jen <script src="…" defer></script>`);
    // Balíky po sobě, v pořadí index.html
    const chunks = [];
    for (const file of scripts) {
        const code = wrap(squeeze(esbuild, checkGlobals(fs.readFileSync(at(file), 'utf8'), file), 'js'));
        const last = chunks[chunks.length - 1];
        if (!last || last.code.length >= CHUNK) chunks.push({ code, files: [file] });
        else { last.code += code; last.files.push(file); }
    }
    fs.mkdirSync(at(DIR), { recursive: true });
    const names = chunks.map((chunk, i) => {
        const code = guard(chunk.code, i);
        const name = `${DIR}/${i + 1}-${hashOf(code)}.js`;
        fs.writeFileSync(at(name), code);
        return name;
    });
    // Styly zůstanou v kořeni aplikace: adresy obrázků v nich (i ty, které kód vkládá do proměnných) jsou relativní k němu
    const css = fs.readFileSync(at('styles.css'), 'utf8');
    const style = `styl-${hashOf(css)}.css`;
    fs.writeFileSync(at(style), css);
    // Stránka: první skript nahradí všechny balíky, ostatní řádky zmizí
    let first = true;
    const page = html.replace(/[ \t]*<script src="[^"]+" defer><\/script>\r?\n?/g, () => { if (!first) return ''; first = false; return names.map(name => `    <script src="${name}" defer></script>\n`).join(''); })
        .replace('<link rel="stylesheet" href="styles.css">', `<link rel="stylesheet" href="${style}">`);
    if (!page.includes(style) || !names.every(name => page.includes(name)) || [...page.matchAll(TAG)].length !== names.length) throw new Error('index.html se nepodařilo přepsat');
    fs.writeFileSync(at('index.html'), page);
    // Ostatní stránky (soukromí, licence) mají jen styly
    for (const other of fs.readdirSync(dir).filter(name => name.endsWith('.html') && name !== 'index.html')) {
        const text = fs.readFileSync(at(other), 'utf8');
        fs.writeFileSync(at(other), text.replace('href="styles.css"', `href="${style}"`));
    }
    // Service worker: balíky místo skriptů, které jsou v nich
    const inside = ['styles.css', ...scripts];
    const files = [style, ...names];
    const sw = fs.readFileSync(at('sw.js'), 'utf8');
    const line = 'const BALIKY = null;';
    if (sw.split(line).length !== 2) throw new Error(`sw.js: chybí řádek ${line}`);
    fs.writeFileSync(at('sw.js'), sw.replace(line, () => `const BALIKY = ${JSON.stringify({ files, inside })};`));
    // Balíky předchozích nasazení, dokud je může chtít stránka z mezipaměti
    const seen = Object.fromEntries(files.map(name => [name, today]));
    const limit = new Date(Date.parse(today) - KEEP_DAYS * 86400000).toISOString().slice(0, 10);
    let kept = 0;
    try {
        for (const [name, day] of Object.entries(stare ? JSON.parse(fs.readFileSync(path.join(stare, DIR, LIST), 'utf8')) : {})) {
            const from = path.join(stare, name);
            if (seen[name] || !/^(?:js\/\d+-[0-9a-f]{12}\.js|styl-[0-9a-f]{12}\.css)$/.test(name) || !(day >= limit) || !fs.existsSync(from)) continue;
            fs.copyFileSync(from, at(name));
            seen[name] = day;
            kept++;
        }
    } catch (error) { console.log(`Balíky předchozího nasazení nejsou: ${error.message}`); }
    fs.writeFileSync(at(DIR, LIST), JSON.stringify(seen));
    return { names, style, scripts, kept, bytes: chunks.reduce((sum, chunk) => sum + chunk.code.length, 0) };
};

if (require.main === module) {
    const dir = process.argv[2];
    const arg = (name) => { const hit = process.argv.find(value => value.startsWith(`--${name}=`)); return hit ? hit.slice(name.length + 3) : ''; };
    if (!dir || dir.startsWith('--')) { console.error('Použití: node scripts/balicky.js <složka aplikace> [--stare=<složka>] [--esbuild=<složka>]'); process.exit(2); }
    const esbuild = loadEsbuild(arg('esbuild'));
    if (!esbuild) console.log('::warning::esbuild chybí, balíky jsou bez zhuštění');
    const out = build(dir, { stare: arg('stare'), esbuild });
    console.log(`${out.scripts.length} skriptů → ${out.names.length} balíků (${Math.round(out.bytes / 1024)} kB), ponechaných starších ${out.kept}`);
}

module.exports = { build, wrap, guard, loadEsbuild, CHUNK, KEEP_DAYS, FIRST, DIR, LIST };
