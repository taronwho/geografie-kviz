// Druhá adresa hry https://mudrlant.eu na Cloudflare (docs/sovicka/157-hosting-cloudflare.md): z hotové složky webu _site (tatáž jde na
// GitHub Pages) připraví složky a nastavení pro wrangler. Tarif zdarma dovolí 20 000 souborů na jeden Worker a web jich má přes 41 tisíc,
// proto je rozdělený na díly. Každý díl má svou cestu na téže doméně, takže adresy v aplikaci se nemění a pro prohlížeč je to jeden web.
//   node scripts/cloudflare-web.js _site <výstup>              díly do <výstup>/<díl>/ (wrangler.json a web/), pořadí v poradi.txt
//   node scripts/cloudflare-web.js --fakt <fakt.json> <výstup>  jen díl s denní zajímavostí (fakt.yml)
//   node scripts/cloudflare-web.js --kontrola <adresa> <výstup> porovná živý web s připravenými díly
// Obsah se nekopíruje, soubory jsou pevné odkazy do _site. Změněné soubory (index.html, precache.json) se zapisují nové, _site zůstává.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DOMENA = 'mudrlant.eu';
const NOVA = `https://${DOMENA}/`;
const STARA = 'https://taronwho.github.io/geografie-kviz/';
const KOMPATIBILITA = '2026-12-01'; // verze chování Workerů, mění se jen vědomě
const LIMIT = 18000; // Cloudflare dovolí 20 000 souborů na Worker, nasazení se zastaví s rezervou
const CIL = 12000; // od tohohle počtu jen varování: díl je čas rozdělit
const MAX_SOUBOR = 25 * 1024 * 1024;
const MAX_PRAVIDEL = 100;

// Pevná tabulka dílů: začátky cest. Soubor patří dílu s nejdelším začátkem, který sedí (stejně vybírá Cloudflare trasu), ostatní jsou
// v hlavním. Písmena se mezi díly NEPŘESOUVAJÍ (trasa smí patřit jen jednomu Workeru). Když se díl zaplní, přidá se nový s delším
// začátkem, třeba BARVY + 'sk' (postup v dokumentaci, 157.4).
const BARVY = 'app/icons/hnizdo/barvy/hnizdo-';
const pismena = (text) => [...text].map(pismeno => BARVY + pismeno);
const DILY = [
    { jmeno: 'js', cesty: ['app/js/', 'app/styl-'] },
    { jmeno: 'hnizdo', cesty: ['app/icons/hnizdo/'] },
    { jmeno: 'barvy-1', cesty: pismena('ab') },
    { jmeno: 'barvy-2', cesty: pismena('cdef') },
    { jmeno: 'barvy-3', cesty: pismena('ghij') },
    { jmeno: 'barvy-4', cesty: pismena('k') },
    { jmeno: 'barvy-5', cesty: pismena('lmnowxyz0123456789') },
    { jmeno: 'barvy-6', cesty: pismena('pqr') },
    { jmeno: 'barvy-7', cesty: pismena('s') },
    { jmeno: 'barvy-8', cesty: pismena('tuv') }
];
const HLAVNI = 'hlavni';
const WWW = 'www';
const FAKT = 'fakt';
const FAKT_CESTA = 'app/data/fakt.json';
const BARVY_SLOZKA = 'app/icons/hnizdo/barvy/';

const dilPro = (cesta) => {
    let nejlepsi = null;
    for (const dil of DILY) for (const zacatek of dil.cesty) if (cesta.startsWith(zacatek) && (!nejlepsi || zacatek.length > nejlepsi.zacatek.length)) nejlepsi = { jmeno: dil.jmeno, zacatek };
    // Obrázek barvy s nečekaným názvem by skončil v dílu hnizdo, který by nenápadně přerostl
    if (cesta.startsWith(BARVY_SLOZKA) && !(nejlepsi && nejlepsi.zacatek.startsWith(BARVY))) throw new Error(`${cesta}: název nepatří do žádného dílu s barvami (tabulka DILY)`);
    return nejlepsi ? nejlepsi.jmeno : HLAVNI;
};

// --- Hlavičky (soubor _headers). Pravidlo platí i pro odpověď 404, proto smí mít „immutable“ jen přesné adresy, které v dílu opravdu jsou:
// během nasazení by jinak nová stránka mohla od starší verze dostat 404 a prohlížeč by si ji pamatoval rok
const SPOLECNE = ['X-Content-Type-Options: nosniff', 'Strict-Transport-Security: max-age=15552000'];
const OVERIT = 'Cache-Control: no-cache'; // uložit smí, ale před každým použitím se zeptá serveru
const STRANKA = 'Cache-Control: no-cache, no-transform'; // no-transform: Cloudflare do stránky nic nevkládá (měření návštěv, skrývání e-mailů)
const NEMENNE = 'Cache-Control: public, max-age=31536000, immutable';
const cspStranky = (html) => {
    const nalez = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
    if (!nalez) throw new Error('app/index.html: chybí Content-Security-Policy');
    return `${nalez[1]}; frame-ancestors 'none'`;
};
const zapisPravidla = (pravidla) => {
    if (pravidla.length > MAX_PRAVIDEL) throw new Error(`_headers: ${pravidla.length} pravidel, nejvýš ${MAX_PRAVIDEL}`);
    const text = pravidla.map(([cesta, ...hlavicky]) => [cesta, ...hlavicky.map(hlavicka => `  ${hlavicka}`)].join('\n')).join('\n\n');
    const dlouhy = text.split('\n').find(radek => radek.length > 2000);
    if (dlouhy) throw new Error(`_headers: řádek přes 2000 znaků: ${dlouhy.slice(0, 60)}`);
    return `${text}\n`;
};
const hlavickyHlavni = (csp) => zapisPravidla([
    ['/*', `Content-Security-Policy: ${csp}`, 'Referrer-Policy: strict-origin-when-cross-origin', 'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()', ...SPOLECNE],
    ...['/app/', '/app/index.html', '/app/soukromi.html', '/app/licence.html'].map(cesta => [cesta, STRANKA]),
    ...['/app/sw.js', '/app/version.json', '/app/precache.json', '/app/obrazky.bin', `/${FAKT_CESTA}`].map(cesta => [cesta, OVERIT])
]);
// Skripty a styly z právě nasazované stránky; balíky starších verzí jen s ověřením
const otisky = (html) => [...html.matchAll(/(?:src|href)="((?:js\/|styl-)[^"]+)"/g)].map(nalez => nalez[1]);
const hlavickyJs = (html) => zapisPravidla([['/*', ...SPOLECNE], ...otisky(html).map(soubor => [`/app/${soubor}`, NEMENNE])]);

// Přesměrování hlavního dílu. S html_handling „none“ vrací každý soubor přesně svou adresu (/app/soukromi.html bez přesměrování, jinak by
// se rozbila předběžná mezipaměť service workeru), jen /app/ se musí doplnit. Parametry (?vyzva=KÓD) Cloudflare přenáší sám.
const PRESMEROVANI = ['/ /app/ 302', '/index.html /app/ 302', '/app /app/ 301', '/app/ /app/index.html 200', ''].join('\n');
const PRESMEROVANI_WWW = `/* ${NOVA}:splat 301\n`;

const nastaveni = (jmeno, trasy) => ({
    name: `mudrlant-${jmeno}`,
    compatibility_date: KOMPATIBILITA,
    // Hra smí být jen na mudrlant.eu: na další adrese by měl hráč druhé úložiště s jiným postupem
    workers_dev: false,
    preview_urls: false,
    send_metrics: false,
    routes: trasy,
    assets: { directory: 'web', html_handling: 'none', not_found_handling: 'none' }
});
const trasa = (zacatek) => ({ pattern: `${DOMENA}/${zacatek}*`, zone_name: DOMENA });
const domena = (jmeno) => ({ pattern: jmeno, custom_domain: true });

// --- Zápis dílů
const projdi = (koren, slozka = '') => fs.readdirSync(path.join(koren, slozka), { withFileTypes: true }).flatMap(polozka => {
    if (polozka.name.startsWith('.')) return []; // .git (zápis do gh-pages) a .nojekyll
    const cesta = slozka ? `${slozka}/${polozka.name}` : polozka.name;
    return polozka.isDirectory() ? projdi(koren, cesta) : [cesta];
});
const odkaz = (odkud, kam) => {
    fs.mkdirSync(path.dirname(kam), { recursive: true });
    try { fs.linkSync(odkud, kam); } catch (chyba) {
        if (chyba.code !== 'EXDEV') throw chyba;
        fs.copyFileSync(odkud, kam); // jiný disk
    }
};
const zapis = (kam, obsah) => { fs.mkdirSync(path.dirname(kam), { recursive: true }); fs.rmSync(kam, { force: true }); fs.writeFileSync(kam, obsah); };
const sha1 = (obsah) => crypto.createHash('sha1').update(obsah).digest('hex');

const novaAdresa = (html, soubor) => {
    const vysledek = html.split(STARA).join(NOVA);
    const radek = /^([ \t]*)<meta property="og:url" content="[^"]+">\r?\n/m;
    if (vysledek === html || !radek.test(vysledek) || vysledek.includes('taronwho.github.io')) throw new Error(`${soubor}: adresu webu se nepodařilo nahradit`);
    return vysledek.replace(radek, (cely, odsazeni) => `${cely}${odsazeni}<link rel="canonical" href="${NOVA}app/">\n`);
};

const zapisDil = (vystup, jmeno, trasy, soubory) => {
    zapis(path.join(vystup, jmeno, 'wrangler.json'), `${JSON.stringify(nastaveni(jmeno, trasy), null, 2)}\n`);
    for (const [cesta, obsah] of Object.entries(soubory)) zapis(path.join(vystup, jmeno, 'web', cesta), obsah);
};

const rozdel = (site, vystup, { limit = LIMIT, cil = CIL } = {}) => {
    const cti = (cesta) => fs.readFileSync(path.join(site, cesta), 'utf8');
    if (fs.existsSync(vystup) && fs.readdirSync(vystup).length) throw new Error(`${vystup}: složka není prázdná`);
    const pocty = Object.fromEntries([HLAVNI, ...DILY.map(dil => dil.jmeno)].map(jmeno => [jmeno, 0]));
    const soubory = projdi(site).map(cesta => ({ cesta, dil: dilPro(cesta) }));
    const velky = soubory.find(({ cesta }) => fs.statSync(path.join(site, cesta)).size > MAX_SOUBOR);
    if (velky) throw new Error(`${velky.cesta}: soubor je větší než 25 MB, Cloudflare ho nevezme`);
    for (const { dil } of soubory) pocty[dil]++;
    const plne = Object.entries(pocty).filter(([, pocet]) => pocet > limit);
    if (plne.length) throw new Error(`Příliš souborů v dílu ${plne.map(([jmeno, pocet]) => `${jmeno} (${pocet}, nejvýš ${limit})`).join(', ')}: rozděl ho podle docs/sovicka/157-hosting-cloudflare.md`);

    const index = novaAdresa(cti('app/index.html'), 'app/index.html');
    const koren = novaAdresa(cti('index.html'), 'index.html');
    const chybi = otisky(index).filter(soubor => !fs.existsSync(path.join(site, 'app', soubor)));
    if (!otisky(index).length || chybi.length) throw new Error(`app/index.html: chybí balíky ${chybi.join(', ')}`);
    // Otisk stránky v seznamu pro service worker musí sedět s tou, která se opravdu nasadí. Název verze (CACHE_NAME) je na obou adresách stejný
    const seznam = JSON.parse(cti('app/precache.json'));
    for (const klic of ['./', 'index.html']) if (seznam.files[klic]) seznam.files[klic] = sha1(index);

    for (const { cesta, dil } of soubory) odkaz(path.join(site, cesta), path.join(vystup, dil, 'web', cesta));
    zapisDil(vystup, HLAVNI, [domena(DOMENA)], {
        'app/index.html': index, 'index.html': koren, 'app/precache.json': JSON.stringify(seznam), _headers: hlavickyHlavni(cspStranky(index)), _redirects: PRESMEROVANI
    });
    for (const dil of DILY) if (pocty[dil.jmeno]) zapisDil(vystup, dil.jmeno, dil.cesty.map(trasa), { _headers: dil.jmeno === 'js' ? hlavickyJs(index) : zapisPravidla([['/*', ...SPOLECNE]]) });
    // www jen přesměruje. Soubor je tam proto, že Worker bez souborů nejde nasadit, přesměrování má vždy přednost
    zapisDil(vystup, WWW, [domena(`www.${DOMENA}`)], { 'index.html': `<!DOCTYPE html><title>Mudrlant</title><a href="${NOVA}app/">Mudrlant</a>\n`, _headers: zapisPravidla([['/*', ...SPOLECNE]]), _redirects: PRESMEROVANI_WWW });
    // Hlavní až po dílech: nová stránka se objeví, teprve když jsou na místě její skripty a obrázky
    const poradi = [...DILY.map(dil => dil.jmeno).filter(jmeno => pocty[jmeno]), HLAVNI, WWW];
    fs.writeFileSync(path.join(vystup, 'poradi.txt'), `${poradi.join('\n')}\n`);
    return { pocty, poradi, varovani: Object.entries(pocty).filter(([, pocet]) => pocet > cil).map(([jmeno, pocet]) => `díl ${jmeno} má ${pocet} souborů (cíl do ${cil}), brzy ho rozděl`) };
};

const pripravFakt = (soubor, vystup) => {
    const obsah = fs.readFileSync(soubor, 'utf8');
    JSON.parse(obsah); // poškozený soubor se nenasadí
    zapisDil(vystup, FAKT, [trasa(FAKT_CESTA)], { [FAKT_CESTA]: obsah, _headers: zapisPravidla([['/*', ...SPOLECNE], [`/${FAKT_CESTA}`, OVERIT]]) });
};

// --- Kontrola živého webu po nasazení: vrátí seznam toho, co nesedí
const kontrola = async (adresa, vystup, { stahni = fetch, cely = true } = {}) => {
    const zaklad = adresa.replace(/\/+$/, '');
    const chyby = [];
    const over = (podminka, text) => { if (!podminka) chyby.push(text); };
    const dostan = (cesta) => stahni(/^https?:/.test(cesta) ? cesta : zaklad + cesta, { redirect: 'manual', cache: 'no-store' });
    const krok = async (jmeno, prace) => { try { await prace(); } catch (chyba) { chyby.push(`${jmeno}: ${chyba.cause?.code || chyba.message}`); } };
    for (const jmeno of fs.readFileSync(path.join(vystup, 'poradi.txt'), 'utf8').trim().split('\n').filter(dil => dil !== WWW)) {
        await krok(jmeno, async () => {
            const web = path.join(vystup, jmeno, 'web');
            const cesty = jmeno === HLAVNI ? ['app/index.html', 'app/sw.js', 'app/version.json', 'app/precache.json', 'app/soukromi.html', 'app/licence.html'] : projdi(web).filter(cesta => !cesta.startsWith('_')).slice(0, 1);
            for (const cesta of cesty) {
                const odpoved = await dostan(`/${cesta}`);
                over(odpoved.status === 200, `/${cesta}: stav ${odpoved.status}, čekám 200`);
                over(Buffer.from(await odpoved.arrayBuffer()).equals(fs.readFileSync(path.join(web, cesta))), `/${cesta}: jiný obsah, než se nasadil`);
            }
        });
    }
    await krok('hlavičky', async () => {
        const stranka = await dostan('/app/');
        over(stranka.status === 200, `/app/: stav ${stranka.status}, čekám 200`);
        over((stranka.headers.get('content-security-policy') || '').includes("frame-ancestors 'none'"), '/app/: chybí hlavička Content-Security-Policy');
        const skript = await dostan('/app/config.js');
        over(/max-age=0\b/.test(skript.headers.get('cache-control') || ''), `/app/config.js: Cache-Control „${skript.headers.get('cache-control')}“, v Cloudflare přepni Browser Cache TTL na Respect Existing Headers`);
        over((await dostan('/app/tohle-tu-neni.js')).status === 404, 'neznámá adresa nevrací 404');
        const koren = await dostan('/?vyzva=ZKOUSKA');
        over(koren.status === 302 && (koren.headers.get('location') || '').endsWith('/app/?vyzva=ZKOUSKA'), `/: přesměrování na „${koren.headers.get('location')}“`);
    });
    if (cely) {
        await krok('www', async () => {
            const www = await dostan(`https://www.${DOMENA}/app/?vyzva=ZKOUSKA`);
            over(www.status === 301 && www.headers.get('location') === `${NOVA}app/?vyzva=ZKOUSKA`, `www: stav ${www.status}, přesměrování na „${www.headers.get('location')}“`);
        });
        await krok('http', async () => {
            const http = await dostan(`http://${DOMENA}/app/`);
            over(http.status >= 301 && http.status <= 308 && (http.headers.get('location') || '').startsWith('https://'), 'http:// nepřesměruje na https://, v Cloudflare zapni Always Use HTTPS');
        });
    }
    return chyby;
};

if (require.main === module) {
    const [prvni, druhy, treti] = process.argv.slice(2);
    if (prvni === '--fakt' && druhy && treti) pripravFakt(druhy, treti);
    else if (prvni === '--kontrola' && druhy && treti) {
        kontrola(druhy, treti).then(chyby => {
            for (const chyba of chyby) console.log(`::warning::${chyba}`);
            console.log(chyby.length ? `Nesedí ${chyby.length} věcí` : `${druhy}: všechno sedí`);
            process.exitCode = chyby.length ? 1 : 0;
        });
    } else if (prvni && druhy && !prvni.startsWith('--')) {
        const { pocty, varovani } = rozdel(prvni, druhy);
        for (const text of varovani) console.log(`::warning::Cloudflare: ${text}`);
        console.log(Object.entries(pocty).map(([jmeno, pocet]) => `${jmeno}: ${pocet}`).join(', '));
    } else { console.error('Použití: node scripts/cloudflare-web.js <_site> <výstup> | --fakt <fakt.json> <výstup> | --kontrola <adresa> <výstup>'); process.exit(2); }
}

module.exports = { DOMENA, NOVA, STARA, LIMIT, CIL, BARVY, DILY, HLAVNI, WWW, FAKT, dilPro, cspStranky, rozdel, pripravFakt, kontrola };
