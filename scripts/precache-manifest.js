// Otisky souborů z předběžného seznamu service workeru (APP_SHELL) pro nasazení (.github/workflows/pages.yml):
// <složka>/precache.json = { cache: CACHE_NAME, files: { položka APP_SHELL: sha1 obsahu } }. Nová verze service workeru podle nich
// vezme nezměněné soubory z mezipaměti předchozí verze a ze sítě stáhne jen změněné (sw.js installShell).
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

if (require.main === module) {
    const dir = process.argv[2];
    if (!dir) { console.error('Použití: node scripts/precache-manifest.js <složka aplikace>'); process.exit(2); }
    const { manifest, missing } = build(dir);
    // Chybějící soubor by instalaci nové verze v telefonech stejně shodil (404): nasazení raději neproběhne
    if (missing.length) { console.error(`Chybí soubory z APP_SHELL: ${missing.join(', ')}`); process.exit(1); }
    fs.writeFileSync(path.join(dir, 'precache.json'), JSON.stringify(manifest));
    console.log(`precache.json: ${Object.keys(manifest.files).length} souborů, ${manifest.cache}`);
}

module.exports = { build };
