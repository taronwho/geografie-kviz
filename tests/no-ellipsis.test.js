// Pravidlo celé aplikace: text se nikdy nezkracuje třemi tečkami („Super vzácné vejce · líh…“, „Veselá: pořád má dobrou n…“).
// Místo toho se zalomí na další řádek (třída wrap-anywhere ze src/input.css, u českých slov hyphens-auto), přeformuluje se kratší,
// nebo se změní rozvržení (README, docs/NOVE-MODY.md). Test hlídá zdroje aplikace (JS a HTML v kořeni, topics/, pages-root/,
// src/input.css) i vygenerovaný styles.css: žádné truncate, line-clamp, text-ellipsis ani text-overflow: ellipsis a žádné zkracování
// řetězce pro zobrazení přes slice/substring s „…“ na konci.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

// Výjimky: [soubor, úryvek řádku, proč zkrácení nevadí]. Zatím žádná – zkrácený text se třemi tečkami není v aplikaci nikde
// neviditelný ani bezvýznamný. Novou výjimku přidej jen s důvodem; nepoužitá výjimka test shodí (ať tu nezůstávají staré).
const ALLOW = [];

// Zdroje aplikace (testy, skripty a node_modules ne; styles.css zvlášť, je vygenerovaný)
const sources = () => {
    const pick = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter(name => /\.(js|html)$/.test(name)).map(name => (dir === '.' ? name : `${dir}/${name}`));
    return [...pick('.'), ...pick('topics'), ...pick('pages-root'), 'src/input.css'].filter(file => file !== 'tailwind.config.js');
};

// Třídy Tailwindu a styly, které text uříznou se třemi tečkami (i varianty jako short:truncate, sm:line-clamp-2)
const CSS_RULES = [
    ['truncate', /(?<![\w-])truncate(?![\w-])/],
    ['line-clamp', /line-clamp/],
    ['text-ellipsis', /(?<![\w-])(text|overflow)-ellipsis(?![\w-])/],
    ['text-overflow: ellipsis', /text-overflow\s*:\s*ellipsis/]
];
// Zkrácení řetězce pro zobrazení: slice/substring/substr a „…“ (nebo ... v uvozovkách) na témže řádku
const JS_SHORTEN = /\.(slice|substring|substr)\(/;
const ELLIPSIS = /…|\\u2026|&hellip;|\.\.\.(?=['"`])/;

const findings = () => {
    const found = [];
    for (const file of sources()) {
        const lines = fs.readFileSync(path.join(ROOT, file), 'utf8').split('\n');
        lines.forEach((line, index) => {
            for (const [name, rule] of CSS_RULES) if (rule.test(line)) found.push({ file, line: index + 1, rule: name, text: line.trim() });
            if (/\.js$/.test(file) && JS_SHORTEN.test(line) && ELLIPSIS.test(line)) found.push({ file, line: index + 1, rule: 'slice + …', text: line.trim() });
        });
    }
    return found;
};
const allowed = (item) => ALLOW.find(([file, snippet]) => file === item.file && item.text.includes(snippet));

test('text se nikdy nezkracuje třemi tečkami: žádné truncate, line-clamp, text-ellipsis ani zkracování řetězců s „…“', () => {
    const found = findings();
    const bad = found.filter(item => !allowed(item)).map(item => `${item.file}:${item.line} (${item.rule}) ${item.text.slice(0, 160)}`);
    assert.deepEqual(bad, [], `Text se nesmí zkracovat třemi tečkami, ať se zalomí (wrap-anywhere, hyphens-auto) nebo přeformuluje:\n${bad.join('\n')}`);
    const unused = ALLOW.filter(([file, snippet]) => !found.some(item => item.file === file && item.text.includes(snippet)));
    assert.deepEqual(unused, [], 'nepoužitá výjimka v ALLOW');
});

test('vygenerovaný styles.css nemá žádné zkracování textu', () => {
    const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
    assert.doesNotMatch(css, /text-overflow\s*:\s*ellipsis/, 'styles.css: text-overflow: ellipsis (npm run build:css po odstranění třídy)');
    assert.doesNotMatch(css, /line-clamp/, 'styles.css: line-clamp');
});

test('kontrola sama funguje: zkracující třídy a řetězce najde, běžné texty ne', () => {
    const hits = (line) => CSS_RULES.filter(([, rule]) => rule.test(line)).map(([name]) => name);
    assert.deepEqual(hits('<span class="block truncate text-sm">'), ['truncate']);
    assert.deepEqual(hits('class="short:truncate"'), ['truncate']);
    assert.deepEqual(hits('class="line-clamp-2 break-words"'), ['line-clamp']);
    assert.deepEqual(hits('class="text-ellipsis overflow-hidden"'), ['text-ellipsis']);
    assert.deepEqual(hits('.x { text-overflow: ellipsis; }'), ['text-overflow: ellipsis']);
    assert.deepEqual(hits('<i data-lucide="ellipsis"></i> class="wrap-anywhere"'), []);
    const shorten = (line) => JS_SHORTEN.test(line) && ELLIPSIS.test(line);
    assert.equal(shorten("return text.length > 9 ? `${text.slice(0, 8)}…` : text;"), true);
    assert.equal(shorten("name.substring(0, 5) + '...'"), true);
    assert.equal(shorten('const top = [...list.slice(0, 3)];'), false);
    assert.equal(shorten("'Načítám…'"), false);
});
