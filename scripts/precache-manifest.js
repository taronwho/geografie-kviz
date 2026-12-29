// Otisky souborů z předběžného seznamu service workeru (APP_SHELL) pro nasazení (.github/workflows/pages.yml):
// <složka>/precache.json = { cache: CACHE_NAME, files: { položka APP_SHELL: sha1 obsahu } }. Nová verze service workeru podle nich
// vezme nezměněné soubory z mezipaměti předchozí verze a ze sítě stáhne jen změněné (sw.js installShell).
// Druhý soubor <složka>/obrazky.bin = otisky všech ostatních obrázků a písem (icons/hnizdo a další, přes 27 tisíc souborů): service
// worker podle něj pozná překreslený obrázek a ukáže hned nový, ne starý uložený (sw.js imageFirst). Čísla po 4 bajtech (big endian):
// otisk CACHE_NAME, pak seřazené první 4 bajty SHA-1 z „cesta\nobsah“. Názvy v něm nejsou, takže má jen asi 110 kB.
// Použití: node scripts/precache-manifest.js _site/app (spouští se až po dosazení CACHE_NAME do sw.js)
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');

const build = (dir) => {
    const source = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
    const sandbox = { self: { addEventListener() {}, location: { href: 'https://app.test/sw.js', origin: 'https://app.test' } }, caches: {}, URL, fetch() {}, Request: class {}, Response: class {} };
    vm.createContext(sandbox);
    vm.runInContext(`${source}\n;globalThis.__shell = APP_SHELL; globalThis.__cache = CACHE_NAME;`, sandbox);
    const files = {};
    const missing = [];
    for (const entry of sandbox.__shell) {
        const file = path.join(dir, entry === './' ? 'index.html' : entry);
        if (!fs.existsSync(file)) { missing.push(entry); continue; }
        files[entry] = crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex');
    }
    return { manifest: { cache: sandbox.__cache, files }, missing };
};

const IMAGE = /\.(?:webp|png|jpe?g|gif|svg|avif|woff2?|ttf|otf|mp3)$/i;
const firstWord = (...parts) => { const hash = crypto.createHash('sha1'); for (const part of parts) hash.update(part); return hash.digest().readUInt32BE(0); };
const imageList = (dir, cacheName, shell) => {
    const skip = new Set(shell);
    const words = [];
    const walk = (folder) => {
        for (const entry of fs.readdirSync(path.join(dir, folder), { withFileTypes: true })) {
            const name = folder ? `${folder}/${entry.name}` : entry.name;
            if (entry.isDirectory()) walk(name);
            else if (IMAGE.test(name) && !skip.has(name)) words.push(firstWord(`${name}\n`, fs.readFileSync(path.join(dir, name))));
        }
    };
    walk('');
    words.sort((a, b) => a - b);
    const buffer = Buffer.alloc(4 * (words.length + 1));
    buffer.writeUInt32BE(firstWord(cacheName), 0);
    words.forEach((word, i) => buffer.writeUInt32BE(word, 4 * (i + 1)));
    return buffer;
};

if (require.main === module) {
    const dir = process.argv[2];
    if (!dir) { console.error('Použití: node scripts/precache-manifest.js <složka aplikace>'); process.exit(2); }
    const { manifest, missing } = build(dir);
    // Chybějící soubor by instalaci nové verze v telefonech stejně shodil (404): nasazení raději neproběhne
    if (missing.length) { console.error(`Chybí soubory z APP_SHELL: ${missing.join(', ')}`); process.exit(1); }
    fs.writeFileSync(path.join(dir, 'precache.json'), JSON.stringify(manifest));
    const images = imageList(dir, manifest.cache, Object.keys(manifest.files));
    fs.writeFileSync(path.join(dir, 'obrazky.bin'), images);
    console.log(`obrazky.bin: ${images.length / 4 - 1} obrázků, ${Math.round(images.length / 1024)} kB`);
    console.log(`precache.json: ${Object.keys(manifest.files).length} souborů, ${manifest.cache}`);
}

module.exports = { build, imageList };
