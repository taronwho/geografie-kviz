// Složka webu jako při nasazení (pages.yml): soubory z „cp -r … _site/app/“, složky s daty a obrázky jen odkazem, pak scripts/duel-motor.js
// (duel-verze.js, bez něj by se service worker nenainstaloval) a scripts/balicky.js.
// Pro tests/balicky.test.js a tests/e2e-balicky.test.js.
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const { build, loadEsbuild } = require('../scripts/balicky.js');

const ROOT = path.join(__dirname, '..');
const copyList = () => fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'pages.yml'), 'utf8').match(/cp -r ([^\n]+) _site\/app\//)[1].trim().split(/\s+/);
const rawSite = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mudrlant-web-'));
    for (const name of copyList()) {
        const from = path.join(ROOT, name);
        if (fs.statSync(from).isDirectory()) fs.symlinkSync(from, path.join(dir, name));
        else fs.copyFileSync(from, path.join(dir, name));
    }
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'duel-motor.js'), dir], { stdio: 'ignore' });
    return dir;
};
const esbuild = () => loadEsbuild(process.env.ESBUILD_DIR || '');
const site = (options = {}) => { const dir = rawSite(); return { dir, out: build(dir, { esbuild: esbuild(), ...options }) }; };
const remove = (dir) => fs.rmSync(dir, { recursive: true, force: true });

module.exports = { ROOT, rawSite, site, remove, esbuild };
