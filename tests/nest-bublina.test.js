// Bubliny v Hnízdě a obecná hláška nahoře (14. 12. 2026, docs/sovicka/48-bubliny-a-hlasky.md): dělení textu bubliny na části,
// doby čtení, poloha bublinky u karty a zapojení v kódu (fakt a vše hotovo přes bublinu Mudrlanta, nedostupná karta přes bublinku
// u karty, obecná hláška nahoře se zavíráním).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Bublina = require('../nest-bublina-ui.js');
const Nest = require('../nest.js');
const { readSource } = require('./source-read.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
// Vejde se nejvýš n znaků (náhrada měření v prohlížeči)
const upTo = (n) => (text) => text.length <= n;

test('věty: dělí na konci věty před velkým písmenem, ne uvnitř data ani zkratky s malým písmenem', () => {
    assert.deepEqual(Bublina.sentences('Jedna věta. Druhá věta! Třetí? „Čtvrtá“ s uvozovkou.'), ['Jedna věta.', 'Druhá věta!', 'Třetí?', '„Čtvrtá“ s uvozovkou.']);
    assert.deepEqual(Bublina.sentences('Hra z roku 1920. Žádné dělení v 1. díle ani v tzv. hře.'), ['Hra z roku 1920.', 'Žádné dělení v 1. díle ani v tzv. hře.']);
    assert.deepEqual(Bublina.sentences(''), []);
});

test('části: krátký text celý, delší po plných částech, které končí větou, když to jde; nic se neztratí', () => {
    const fact = Nest.ITEMS.rasy.fact;
    assert.deepEqual(Bublina.pages(fact, upTo(400)), [fact], 'vejde se celý');
    for (const n of [60, 90, 110, 140, 180]) {
        const parts = Bublina.pages(fact, upTo(n));
        assert.equal(parts.join(' '), fact, `nic se neztratí (${n})`);
        assert.ok(parts.every(part => part.length <= n), `každá část se vejde (${n})`);
        assert.ok(parts.every(part => part.trim() === part && part), `bez prázdných částí (${n})`);
        assert.ok(parts.every(part => !/…|\.\.\.$/.test(part)), 'bez tří teček');
    }
    // Plné části: ne víc, než je potřeba (každá dvojice sousedních částí by se do jedné nevešla)
    const parts = Bublina.pages(fact, upTo(110));
    for (let i = 1; i < parts.length; i++) assert.ok(`${parts[i - 1]} ${parts[i]}`.length > 110, 'části nejsou zbytečně krátké');
    // Dlouhá věta přes dvě části: konec nezůstane osamělý (dvě slova), dorovná se slovy z předchozí části
    const tail = Bublina.pages(fact, upTo(110));
    assert.ok(tail[tail.length - 1].split(' ').length >= 4, tail.join(' | '));
    // Konec věty: dvě věty, které se vejdou jen každá zvlášť, jdou do dvou částí přesně po větách
    assert.deepEqual(Bublina.pages('Krátká první věta tady. Druhá věta je tu taky.', upTo(30)), ['Krátká první věta tady.', 'Druhá věta je tu taky.']);
});

test('části: když se nevejde ani první slovo (měření nevyšlo), zůstane celý text v jedné bublině', () => {
    assert.deepEqual(Bublina.pages('Dlouhý text o několika slovech.', () => false), ['Dlouhý text o několika slovech.']);
    assert.deepEqual(Bublina.pages('', upTo(10)), ['']);
});

test('doby čtení: bublina Mudrlanta 4–12 s podle délky, bublinka u karty 2,6–5 s', () => {
    assert.equal(Bublina.sayLife('Krátké.'), 4000);
    assert.equal(Bublina.sayLife('x'.repeat(500)), 12000);
    assert.ok(Bublina.sayLife('x'.repeat(100)) > Bublina.sayLife('x'.repeat(60)));
    assert.equal(Bublina.tipLife('Krátké.'), 2600);
    assert.equal(Bublina.tipLife('x'.repeat(200)), 5000);
    const why = Bublina.tipLife('Na dnes je naučeno. Další otázka přijde za pár dní.');
    assert.ok(why > 3000 && why <= 5000, String(why));
});

test('bublinka u karty: nad středem karty, ale celá v řádku; ocásek míří na kartu', () => {
    // Uprostřed řádku: bublinka vystředěná nad kartou, ocásek uprostřed
    assert.deepEqual(Bublina.tipPlace({ left: 10, right: 350, center: 180, width: 100 }), { x: 120, tail: 50 });
    // U levého okraje: bublinka začne na okraji řádku, ocásek posunutý ke kartě
    assert.deepEqual(Bublina.tipPlace({ left: 10, right: 350, center: 40, width: 120 }), { x: 0, tail: 30 });
    // U pravého okraje: končí na okraji řádku
    const right = Bublina.tipPlace({ left: 10, right: 350, center: 340, width: 120 });
    assert.equal(10 + right.x + 120, 350);
    assert.equal(right.tail, Math.min(340 - (10 + right.x), 120 - 12));
    // Ocásek nikdy úplně na rohu
    assert.equal(Bublina.tipPlace({ left: 0, right: 300, center: 0, width: 100 }).tail, 12);
    assert.equal(Bublina.tipPlace({ left: 0, right: 300, center: 300, width: 100 }).tail, 88);
});

test('obrázky Mudrlanta v bublině existují a jsou v precache', () => {
    const sw = read('sw.js');
    for (const src of Object.values(Bublina.ART)) {
        assert.ok(fs.existsSync(path.join(ROOT, src)), src);
        assert.ok(sw.includes(`'${src.replace(/^icons\/topics\/(.+)\.webp$/, '$1')}'`), `${src} v sw.js (seznam icons/topics)`);
    }
});

test('UI: fakt od Mudrlanta a vše hotovo jdou do bubliny ve scéně, nedostupná karta do bublinky u karty, ne do obecné hlášky', () => {
    const pece = read('nest-pece-ui.js');
    assert.match(pece, /if \(treatText \|\| waterText\) say\(treatText \|\| waterText\);/);
    assert.match(pece, /if \(doneNote\) say\(doneNote, \{ art: 'radost', life: true \}\);/);
    assert.doesNotMatch(pece, /toast\(doneNote\)|toast\(`Mudrlant:/);
    const ui = read('nest-ui.js');
    assert.match(ui, /BublinaUi\.create\(\{ calm, here, root: \(\) => root\(\), hold: /);
    assert.match(ui, /bublina\.card\(button, button\.dataset\.why \|\| 'Teď to nejde\.'\)/);
    assert.match(ui, /if \(button\.hasAttribute\('data-card-how'\)\) \{\s+bublina\.say\(/);
    assert.doesNotMatch(ui, /data-ready === '0'\) \{ deps\.showToast/);
    // Mudrlant ve scéně jen u karty bez potřeby (tučňák v zimě); karta strážce v Náladě má důvod u karty
    assert.match(ui, /if \(button\.dataset\.kind === 'info' && !button\.dataset\.need\) bublina\.say\(/);
    assert.match(ui, /if \(isHome\(name\)\) bublina\.redraw\(\);/);
    assert.match(ui, /const leave = \(\) => \{ bublina\.clear\(\);/);
    // Bublina: křížek s popiskem, role status, poloha jen přes style.setProperty (CSP)
    const src = read('nest-bublina-ui.js');
    assert.match(src, /aria-label="Zavřít bublinu"/);
    assert.match(src, /setAttribute\('role', 'status'\)/);
    assert.doesNotMatch(src, /style="/);
    assert.match(src, /style\.setProperty\('--hn-bublina-max'/);
    assert.match(src, /style\.setProperty\('--hn-why-b'/);
    assert.match(readSource('nest-ui.js'), /const BublinaUi = /);
});

test('obecná hláška: vždy nahoře pod bezpečnou oblastí, nad okny, křížek a zavření klepnutím, švihnutí nahoru', () => {
    const app = read('app.js');
    const start = app.indexOf('const hideToast = ');
    const end = app.indexOf('showToast.timer = setTimeout(hideToast, toastLife(message));');
    assert.ok(start > 0 && end > start);
    const src = app.slice(start, end);
    assert.match(src, /setAttribute\('role', 'status'\)/);
    assert.match(src, /setAttribute\('aria-label', 'Zavřít hlášku'\)/);
    assert.match(src, /toast\.addEventListener\('click', hideToast\)/);
    assert.match(src, /z-\[75\]/);
    assert.doesNotMatch(src, /bottom-24|top-4/, 'žádné přepínání nahoru a dolů');
    assert.match(src, /if \(dy < -24\) hideToast\(\)/);
    const css = read('src/input.css');
    assert.match(css, /\.app-toast \{[^}]*top: calc\(env\(safe-area-inset-top, 0px\) \+ 0\.5rem\)/);
    assert.match(css, /\.app-toast\.opacity-0 \{[^}]*pointer-events: none/);
    // Sjetí shora jen bez omezení pohybu
    assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s+\.app-toast \{ transition: [^}]*translate[^}]*\}\s+\.app-toast\.opacity-0 \{ --toast-dy: -1\.25rem; \}/);
    assert.doesNotMatch(css.slice(css.indexOf('.app-toast {'), css.indexOf('@media (prefers-reduced-motion: no-preference) {', css.indexOf('.app-toast {'))), /--toast-dy: -/);
});
