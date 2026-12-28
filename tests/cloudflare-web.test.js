// Druhá adresa hry https://mudrlant.eu na Cloudflare (scripts/cloudflare-web.js, docs/sovicka/157-hosting-cloudflare.md): rozdělení webu
// na díly, hlídač počtu souborů, hlavičky, přesměrování, náhrada adres a kroky ve workflow.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cf = require('../scripts/cloudflare-web.js');

const ROOT = path.join(__dirname, '..');
const read = (...parts) => fs.readFileSync(path.join(...parts), 'utf8');
const csp = (html) => html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
const sha1 = (text) => crypto.createHash('sha1').update(text).digest('hex');

// Malý web ve tvaru _site: skutečné stránky, místo skriptů dva balíky
const site = (t, navic = {}) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloudflare-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    let prvni = true;
    const index = read(ROOT, 'index.html').replace('href="styles.css"', 'href="styl-0123456789ab.css"')
        .replace(/[ \t]*<script src="[^"]+" defer><\/script>\r?\n?/g, () => { if (!prvni) return ''; prvni = false; return '    <script src="js/1-aaaaaaaaaaaa.js" defer></script>\n    <script src="js/2-bbbbbbbbbbbb.js" defer></script>\n'; });
    const soubory = {
        '.nojekyll': '', '.git/objects/aa': 'x', 'index.html': read(ROOT, 'pages-root', 'index.html'), 'sw.js': '// starý',
        'app/index.html': index, 'app/soukromi.html': read(ROOT, 'soukromi.html'), 'app/licence.html': read(ROOT, 'licence.html'), 'app/sw.js': "const CACHE_NAME = 'mudrlant-abc1234';",
        'app/version.json': '{}', 'app/config.js': '1', 'app/precache.json': JSON.stringify({ cache: 'mudrlant-abc1234', files: { './': sha1(index), 'index.html': sha1(index), 'config.js': sha1('1') } }),
        'app/data/fakt.json': '{"date":"2026-12-28"}', 'app/styl-0123456789ab.css': 'a', 'app/js/1-aaaaaaaaaaaa.js': '1', 'app/js/2-bbbbbbbbbbbb.js': '2', 'app/js/1-cccccccccccc.js': 'starší', 'app/js/seznam.json': '{}',
        'app/icons/logo.webp': 'l', 'app/icons/hnizdo/hnizdo-sova.webp': 's', 'app/icons/hnizdo/barvy/hnizdo-albatros-2-bila.webp': 'a', 'app/icons/hnizdo/barvy/hnizdo-sova-bila.webp': 'sb', ...navic
    };
    for (const [cesta, obsah] of Object.entries(soubory)) { fs.mkdirSync(path.dirname(path.join(dir, 'site', cesta)), { recursive: true }); fs.writeFileSync(path.join(dir, 'site', cesta), obsah); }
    return { site: path.join(dir, 'site'), vystup: path.join(dir, 'vystup'), index };
};
// Pravidla ze souboru _headers: { cesta: [hlavičky] }
const pravidla = (text) => Object.fromEntries(text.trim().split('\n\n').map(blok => { const [cesta, ...radky] = blok.split('\n'); return [cesta, radky.map(radek => radek.trim())]; }));
const nastaveni = (vystup, dil) => JSON.parse(read(vystup, dil, 'wrangler.json'));

test('tabulka dílů: každé písmeno a číslice má právě jeden díl a trasy se neopakují', () => {
    const cesty = cf.DILY.flatMap(dil => dil.cesty);
    assert.equal(new Set(cesty).size, cesty.length);
    for (const znak of 'abcdefghijklmnopqrstuvwxyz0123456789') {
        assert.equal(cesty.filter(cesta => cesta === cf.BARVY + znak).length, 1, znak);
        assert.match(cf.dilPro(`${cf.BARVY}${znak}neco-2-bila.webp`), /^barvy-/, znak);
    }
    assert.equal(cf.dilPro('app/icons/hnizdo/hnizdo-sova.webp'), 'hnizdo');
    assert.equal(cf.dilPro('app/js/1-aaaaaaaaaaaa.js'), 'js');
    assert.equal(cf.dilPro('app/styl-0123456789ab.css'), 'js');
    assert.equal(cf.dilPro('app/styles.css'), cf.HLAVNI);
    assert.equal(cf.dilPro('index.html'), cf.HLAVNI);
});

test('hlídač: obrázek barvy s nečekaným názvem nasazení zastaví', () => {
    for (const nazev of ['sova-bila.webp', 'hnizdo-Sova-bila.webp', 'hnizdo--bila.webp', 'nova/hnizdo-sova.webp']) assert.throws(() => cf.dilPro(`app/icons/hnizdo/barvy/${nazev}`), /nepatří do žádného dílu/, nazev);
});

test('skutečné obrázky barev: všechny mají díl a každý díl je pod cílem', () => {
    const pocty = {};
    for (const soubor of fs.readdirSync(path.join(ROOT, 'icons', 'hnizdo', 'barvy'))) { const dil = cf.dilPro(`app/icons/hnizdo/barvy/${soubor}`); pocty[dil] = (pocty[dil] || 0) + 1; }
    assert.ok(Object.values(pocty).every(pocet => pocet <= cf.CIL), `díl nad ${cf.CIL} souborů je čas rozdělit (oddíl 157.4): ${JSON.stringify(pocty)}`);
    assert.ok(cf.CIL < cf.LIMIT && cf.LIMIT < 20000);
});

test('rozdělení: pevné odkazy, každý soubor právě jednou, _site beze změny, hlavní až po dílech', (t) => {
    const web = site(t);
    const { pocty, poradi, varovani } = cf.rozdel(web.site, web.vystup);
    assert.deepEqual(varovani, []);
    assert.deepEqual(poradi, ['js', 'hnizdo', 'barvy-1', 'barvy-7', cf.HLAVNI, cf.WWW], 'prázdné díly se vynechají');
    assert.equal(read(web.vystup, 'poradi.txt').trim().split('\n').join(), poradi.join());
    assert.equal(pocty.js, 5);
    for (const [dil, cesta] of [['barvy-1', 'app/icons/hnizdo/barvy/hnizdo-albatros-2-bila.webp'], ['barvy-7', 'app/icons/hnizdo/barvy/hnizdo-sova-bila.webp'], ['hnizdo', 'app/icons/hnizdo/hnizdo-sova.webp'], [cf.HLAVNI, 'app/icons/logo.webp']]) {
        assert.equal(fs.statSync(path.join(web.vystup, dil, 'web', cesta)).ino, fs.statSync(path.join(web.site, cesta)).ino, `${cesta} je odkaz, ne kopie`);
        assert.equal(poradi.filter(jiny => fs.existsSync(path.join(web.vystup, jiny, 'web', cesta))).length, 1);
    }
    assert.ok(!fs.existsSync(path.join(web.vystup, cf.HLAVNI, 'web', '.git')) && !fs.existsSync(path.join(web.vystup, cf.HLAVNI, 'web', '.nojekyll')));
    assert.equal(read(web.site, 'app/index.html'), web.index, 'dosavadní adresa zůstává beze změny');
    assert.throws(() => cf.rozdel(web.site, web.vystup), /není prázdná/);
});

test('hlídače: příliš souborů, varování před plným dílem, chybějící balík', (t) => {
    const web = site(t);
    assert.throws(() => cf.rozdel(web.site, web.vystup, { limit: 4 }), /Příliš souborů v dílu hlavni \(\d+, nejvýš 4\), js \(5, nejvýš 4\)/);
    assert.ok(!fs.existsSync(web.vystup), 'nic nepřipraví');
    assert.match(cf.rozdel(web.site, web.vystup, { cil: 4 }).varovani.join(), /díl js má 5 souborů/);
    fs.rmSync(path.join(web.site, 'app/js/2-bbbbbbbbbbbb.js'));
    assert.throws(() => cf.rozdel(web.site, `${web.vystup}2`), /chybí balíky js\/2-bbbbbbbbbbbb\.js/);
});

test('stránky: nová adresa v náhledech, canonical jen tady, stejná verze a správný otisk pro service worker', (t) => {
    const web = site(t);
    cf.rozdel(web.site, web.vystup);
    const hlavni = path.join(web.vystup, cf.HLAVNI, 'web');
    const stranka = read(hlavni, 'app/index.html');
    assert.ok(stranka.includes('<meta property="og:url" content="https://mudrlant.eu/app/">'));
    assert.match(stranka, /<meta property="og:image" content="https:\/\/mudrlant\.eu\/app\/icons\/og-mudrlant\.png/);
    assert.match(stranka, /<meta name="twitter:image" content="https:\/\/mudrlant\.eu\/app\/icons\/og-mudrlant\.png/);
    assert.ok(read(hlavni, 'index.html').includes('<meta property="og:url" content="https://mudrlant.eu/">'));
    for (const html of [stranka, read(hlavni, 'index.html')]) {
        assert.doesNotMatch(html, /taronwho\.github\.io/);
        assert.equal(html.match(/<link rel="canonical" href="https:\/\/mudrlant\.eu\/app\/">/g).length, 1);
    }
    for (const soubor of ['index.html', 'pages-root/index.html']) assert.doesNotMatch(read(ROOT, soubor), /rel="canonical"/, `${soubor} v repozitáři je pro GitHub Pages`);
    const seznam = JSON.parse(read(hlavni, 'app/precache.json'));
    assert.deepEqual(seznam, { cache: 'mudrlant-abc1234', files: { './': sha1(stranka), 'index.html': sha1(stranka), 'config.js': sha1('1') } });
    assert.equal(read(hlavni, 'app/sw.js'), read(web.site, 'app/sw.js'));
});

test('hlavičky: CSP podle stránky, neměnné jen přesné názvy, service worker a stránka vždy s ověřením', (t) => {
    const web = site(t);
    cf.rozdel(web.site, web.vystup);
    const hlavni = pravidla(read(web.vystup, cf.HLAVNI, 'web', '_headers'));
    const ocekavana = `Content-Security-Policy: ${csp(read(ROOT, 'index.html'))}; frame-ancestors 'none'`;
    assert.ok(hlavni['/*'].includes(ocekavana));
    assert.ok(read(ROOT, '_headers').includes(ocekavana), '_headers v repozitáři (podle něj běží testy) má stejnou CSP jako index.html');
    for (const stranka of ['soukromi.html', 'licence.html']) assert.equal(csp(read(ROOT, stranka)), csp(read(ROOT, 'index.html')), stranka);
    for (const hlavicka of ['X-Content-Type-Options: nosniff', 'Referrer-Policy: strict-origin-when-cross-origin', 'Strict-Transport-Security: max-age=15552000']) assert.ok(hlavni['/*'].includes(hlavicka), hlavicka);
    assert.ok(!hlavni['/*'].some(hlavicka => hlavicka.startsWith('Cache-Control')), 'společné pravidlo platí i pro 404, mezipaměť do něj nepatří');
    for (const cesta of ['/app/', '/app/index.html', '/app/soukromi.html', '/app/licence.html']) assert.deepEqual(hlavni[cesta], ['Cache-Control: no-cache, no-transform'], cesta);
    for (const cesta of ['/app/sw.js', '/app/version.json', '/app/precache.json', '/app/obrazky.bin']) assert.deepEqual(hlavni[cesta], ['Cache-Control: no-cache'], cesta);
    const js = pravidla(read(web.vystup, 'js', 'web', '_headers'));
    assert.deepEqual(Object.keys(js).filter(cesta => js[cesta].join().includes('immutable')).sort(), ['/app/js/1-aaaaaaaaaaaa.js', '/app/js/2-bbbbbbbbbbbb.js', '/app/styl-0123456789ab.css']);
    assert.ok(!Object.keys(js).some(cesta => cesta.includes('*') && cesta !== '/*'), 'hvězdička by dala rok i odpovědi 404');
});

test('nastavení wrangleru: trasy vedou na soubory dílu, web není na třetí adrese, stránky bez přesměrování', (t) => {
    const web = site(t);
    const { poradi } = cf.rozdel(web.site, web.vystup);
    for (const dil of poradi) {
        const data = nastaveni(web.vystup, dil);
        assert.equal(data.name, `mudrlant-${dil}`);
        assert.equal(data.workers_dev, false);
        assert.equal(data.preview_urls, false);
        assert.deepEqual(data.assets, { directory: 'web', html_handling: 'none', not_found_handling: 'none' });
        assert.equal(data.main, undefined, 'jen soubory, žádný skript s denním limitem');
        if (dil === cf.HLAVNI) assert.deepEqual(data.routes, [{ pattern: 'mudrlant.eu', custom_domain: true }]);
        else if (dil === cf.WWW) assert.deepEqual(data.routes, [{ pattern: 'www.mudrlant.eu', custom_domain: true }]);
        else assert.deepEqual(data.routes, cf.DILY.find(jiny => jiny.jmeno === dil).cesty.map(cesta => ({ pattern: `mudrlant.eu/${cesta}*`, zone_name: 'mudrlant.eu' })));
    }
    assert.equal(read(web.vystup, cf.HLAVNI, 'web', '_redirects'), '/ /app/ 302\n/index.html /app/ 302\n/app /app/ 301\n/app/ /app/index.html 200\n');
    assert.equal(read(web.vystup, cf.WWW, 'web', '_redirects'), '/* https://mudrlant.eu/:splat 301\n');
});

test('denní zajímavost: vlastní díl na trase app/data/fakt.json, poškozený soubor se nenasadí', (t) => {
    const web = site(t, { 'spatny.json': '{' });
    cf.pripravFakt(path.join(web.site, 'app/data/fakt.json'), web.vystup);
    assert.deepEqual(nastaveni(web.vystup, cf.FAKT).routes, [{ pattern: 'mudrlant.eu/app/data/fakt.json*', zone_name: 'mudrlant.eu' }]);
    assert.equal(read(web.vystup, cf.FAKT, 'web', 'app/data/fakt.json'), '{"date":"2026-12-28"}');
    assert.deepEqual(pravidla(read(web.vystup, cf.FAKT, 'web', '_headers'))['/app/data/fakt.json'], ['Cache-Control: no-cache']);
    assert.throws(() => cf.pripravFakt(path.join(web.site, 'spatny.json'), `${web.vystup}2`));
});

test('kontrola živého webu: v pořádku nic nehlásí, jinak řekne, co přepnout', async (t) => {
    const web = site(t);
    cf.rozdel(web.site, web.vystup);
    const odpoved = (status, obsah, headers) => new Response(status === 200 ? obsah : null, { status, headers });
    const server = (zmeny = {}) => async (adresa) => {
        const url = new URL(adresa);
        const jina = zmeny[url.host + url.pathname] || zmeny[`${url.protocol}//${url.host}`];
        if (jina) return jina();
        if (url.protocol === 'http:') return odpoved(301, '', { location: 'https://mudrlant.eu/app/' });
        if (url.host === 'www.mudrlant.eu') return odpoved(301, '', { location: `https://mudrlant.eu${url.pathname}${url.search}` });
        if (url.pathname === '/') return odpoved(302, '', { location: `/app/${url.search}` });
        const cesta = url.pathname === '/app/' ? 'app/index.html' : url.pathname.slice(1);
        const dil = ['js', 'hnizdo', 'barvy-1', 'barvy-7', cf.HLAVNI].find(jmeno => fs.existsSync(path.join(web.vystup, jmeno, 'web', cesta)));
        return dil ? odpoved(200, fs.readFileSync(path.join(web.vystup, dil, 'web', cesta)), { 'cache-control': 'public, max-age=0, must-revalidate', 'content-security-policy': "frame-ancestors 'none'" }) : odpoved(404);
    };
    assert.deepEqual(await cf.kontrola('https://mudrlant.eu/', web.vystup, { stahni: server() }), []);
    const chyby = await cf.kontrola('https://mudrlant.eu', web.vystup, { stahni: server({
        'mudrlant.eu/app/config.js': () => odpoved(200, '1', { 'cache-control': 'public, max-age=14400' }),
        'http://mudrlant.eu': () => odpoved(200, 'x'),
        'mudrlant.eu/app/sw.js': () => odpoved(200, 'stará verze'),
        'https://www.mudrlant.eu': () => { throw new Error('bez certifikátu'); }
    }) });
    assert.equal(chyby.length, 4, chyby.join('\n'));
    assert.match(chyby.join('\n'), /sw\.js: jiný obsah[\s\S]*Respect Existing Headers[\s\S]*www: bez certifikátu[\s\S]*Always Use HTTPS/);
});

test('workflow: Cloudflare až po zápisu do gh-pages, jen s klíči, pevná verze wrangleru, zajímavost i na nové adrese', () => {
    const pages = read(ROOT, '.github/workflows/pages.yml');
    const fakt = read(ROOT, '.github/workflows/fakt.yml');
    const misto = (text, co) => { const i = text.indexOf(co); assert.ok(i > 0, co); return i; };
    assert.ok(misto(pages, 'name: Sestavení webu') < misto(pages, 'name: Zápis do větve gh-pages'));
    assert.ok(misto(pages, 'name: Zápis do větve gh-pages') < misto(pages, 'name: Cloudflare, jsou klíče'));
    assert.ok(misto(pages, 'node scripts/cloudflare-web.js _site ') < misto(pages, 'deploy -c "$dil/wrangler.json"'));
    const kroky = pages.slice(misto(pages, 'name: Cloudflare, jsou klíče')).split(/\n {6}- /).slice(1);
    assert.equal(kroky.length, 4);
    for (const krok of kroky) assert.match(krok, /if: steps\.cloudflare\.outputs\.ready == 'true'/);
    const verze = [pages, fakt].map(text => text.match(/wrangler@(\d+\.\d+\.\d+)\n/)[1]);
    assert.equal(verze[0], verze[1]);
    assert.match(fakt, /node scripts\/cloudflare-web\.js --fakt /);
    assert.match(fakt, /FETCH_HEAD:app\/data\/fakt\.json/);
    for (const text of [pages, fakt]) {
        assert.match(text, /CLOUDFLARE_API_TOKEN: \$\{\{ secrets\.CLOUDFLARE_API_TOKEN \}\}/);
        assert.match(text, /CLOUDFLARE_ACCOUNT_ID: \$\{\{ secrets\.CLOUDFLARE_ACCOUNT_ID \}\}/);
    }
});
