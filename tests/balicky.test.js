// Balíky skriptů pro nasazení (scripts/balicky.js, docs/sovicka/140-start-balicky.md): pořadí, otisky v názvech, stránka, service worker,
// balíky předchozích nasazení a hlídač startu (start-hlidac.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROOT, rawSite, site, remove } = require('./balicky-web.js');
const { build, wrap, guard, KEEP_DAYS, FIRST } = require('../scripts/balicky.js');
const read = (dir, file) => fs.readFileSync(path.join(dir, file), 'utf8');
const shellOf = (dir) => {
    const sandbox = { self: { addEventListener() {}, location: { href: 'https://app.test/sw.js', origin: 'https://app.test' } }, caches: {}, URL, fetch() {}, Request: class {}, Response: class {} };
    vm.runInNewContext(`${read(dir, 'sw.js')}\n;globalThis.__shell = APP_SHELL;`, sandbox);
    return [...sandbox.__shell];
};

test('balíky: všechny skripty ve stejném pořadí, stránka odkazuje jen na soubory s otiskem', (t) => {
    const { dir, out } = site();
    t.after(() => remove(dir));
    const before = [...read(ROOT, 'index.html').matchAll(/<script src="([^"]+)" defer>/g)].map(m => m[1]);
    assert.deepEqual(out.scripts, before);
    assert.ok(out.names.length >= 3 && out.names.length <= 20, `${out.names.length} balíků`);
    const html = read(dir, 'index.html');
    assert.deepEqual([...html.matchAll(/<script src="([^"]+)"( defer)?>/g)].map(m => m[1]), [FIRST, ...out.names]);
    assert.ok(html.indexOf(FIRST) < html.indexOf(out.names[0]), 'hlídač je první');
    assert.ok(html.includes(`href="${out.style}"`) && !html.includes('"styles.css"'));
    for (const other of ['licence.html', 'soukromi.html']) assert.ok(read(dir, other).includes(`href="${out.style}"`), other);
    // Moduly jsou v balících v pořadí index.html (podle jmen, která vystavují)
    const all = out.names.map(name => read(dir, name)).join('\n');
    const marks = ['MudrlantCore', 'MudrlantNest', 'MudrlantChain'].map(name => all.search(new RegExp(`root\\.${name}\\s*=`)));
    assert.ok(marks.every(at => at > 0), marks.join(' '));
    for (const name of out.names) assert.doesNotThrow(() => new vm.Script(read(dir, name)), name);
    // Původní soubory zůstávají pro stránky z mezipaměti
    assert.ok(fs.existsSync(path.join(dir, 'app.js')) && fs.existsSync(path.join(dir, 'styles.css')));
});

test('balíky: stejný obsah = stejné názvy, změna skriptu změní jen jeho balík', (t) => {
    const first = site();
    const second = site();
    const third = rawSite();
    t.after(() => [first.dir, second.dir, third].forEach(remove));
    assert.deepEqual(second.out.names, first.out.names);
    assert.equal(second.out.style, first.out.style);
    fs.appendFileSync(path.join(third, 'app.js'), '\nself.MudrlantZmena = 1;');
    const changed = build(third, { esbuild: require('./balicky-web.js').esbuild() });
    assert.deepEqual(changed.names.slice(0, -1), first.out.names.slice(0, -1));
    assert.notEqual(changed.names.at(-1), first.out.names.at(-1));
});

test('balíky: service worker ukládá balíky místo skriptů, v repozitáři zůstávají skripty', (t) => {
    const { dir, out } = site();
    t.after(() => remove(dir));
    const raw = shellOf(ROOT);
    const shell = shellOf(dir);
    assert.deepEqual(shell.filter(file => file !== './' && !fs.existsSync(path.join(dir, file))), [], 'chybějící soubor by zastavil instalaci nové verze');
    for (const file of [...out.scripts, 'styles.css']) { assert.ok(raw.includes(file), `${file} chybí v sw.js`); assert.ok(!shell.includes(file), `${file} se ukládá dvakrát`); }
    for (const file of [out.style, ...out.names, './', 'index.html', FIRST, 'data/zemepis.json', 'duel-ui.js']) assert.ok(shell.includes(file), `${file} chybí`);
    assert.equal(shell.length, raw.length - out.scripts.length - 1 + out.names.length + 1);
    for (const file of shell) assert.ok(['./', 'version.json', 'duel-verze.js'].includes(file) || fs.existsSync(path.join(dir, file)), file);
});

test('balíky: předchozí nasazení zůstává týden, pak zmizí', (t) => {
    const dirs = [];
    t.after(() => dirs.forEach(remove));
    const next = (today, stare, note) => {
        const dir = rawSite();
        dirs.push(dir);
        fs.appendFileSync(path.join(dir, 'app.js'), `\nself.MudrlantZmena = '${note}';`);
        return { dir, out: build(dir, { today, stare }) };
    };
    const a = next('2026-12-27', '', 'a');
    const b = next('2026-12-30', a.dir, 'b');
    const old = a.out.names.at(-1);
    assert.equal(b.out.kept, 1);
    assert.equal(read(b.dir, old), read(a.dir, old));
    const list = JSON.parse(read(b.dir, 'js/seznam.json'));
    assert.equal(list[old], '2026-12-27');
    assert.equal(list[b.out.names[0]], '2026-12-30', 'používaný balík se počítá od posledního nasazení');
    assert.equal(KEEP_DAYS, 7);
    const c = next('2027-01-04', b.dir, 'c');
    assert.ok(!fs.existsSync(path.join(c.dir, old)), 'po týdnu pryč');
    assert.ok(fs.existsSync(path.join(c.dir, b.out.names.at(-1))));
    // Poškozený nebo podvržený seznam nic nezkopíruje
    fs.writeFileSync(path.join(b.dir, 'js/seznam.json'), JSON.stringify({ '../app.js': '2027-01-04', 'js/x.js': '2027-01-04' }));
    assert.equal(next('2027-01-05', b.dir, 'd').out.kept, 0);
});

test('balíky: chyba jednoho skriptu nezastaví další, balík bez předchozího se nespustí', () => {
    const later = [];
    const box = () => { const sandbox = { setTimeout: (run) => later.push(run) }; sandbox.self = sandbox; return vm.createContext(sandbox); };
    const run = (sandbox, code) => vm.runInContext(code, sandbox);
    const first = guard(wrap("'use strict'; self.a = 1;") + wrap('null.x;') + wrap('self.b = this === self;'), 0);
    const second = guard(wrap('self.c = 1;'), 1);
    const whole = box();
    run(whole, first);
    run(whole, second);
    assert.deepEqual([whole.a, whole.b, whole.c], [1, true, 1]);
    assert.equal(later.length, 1);
    assert.throws(later[0], /null/);
    const partial = box();
    run(partial, second);
    assert.equal(partial.c, undefined);
});

test('nasazení: balíky vznikají po balících duelu a před otisky, staré se berou z gh-pages', () => {
    const yml = read(ROOT, '.github/workflows/pages.yml');
    const at = (text) => { const i = yml.indexOf(text); assert.ok(i > 0, text); return i; };
    assert.ok(at('node scripts/duel-motor.js _site/app') < at('node scripts/balicky.js _site/app'));
    assert.ok(at('node scripts/balicky.js _site/app') < at('node scripts/precache-manifest.js _site/app'));
    assert.match(yml, /esbuild@\d+\.\d+\.\d+/, 'pevná verze');
    assert.match(read(ROOT, 'sw.js'), /^const BALIKY = null;$/m);
    assert.match(read(ROOT, 'index.html'), /<link rel="stylesheet" href="styles\.css">[\s\S]{0,120}<script src="start-hlidac\.js"><\/script>\s*<script src="config\.js" defer>/);
});
