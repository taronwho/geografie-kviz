// Nový vzhled oken záložky Postup (docs/sovicka/161-postup-novy-vzhled.md): skupiny okna Odznaky, zlatý medailon ze střípků,
// malované medaile a obrázky icons/postup v souborech aplikace.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Core = require('../quiz-core.js');
const Odznaky = require('../odznaky-ui.js');
const Gold = require('../gold.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('okno Odznaky: každá řada odznaků patří právě do jedné skupiny a žádná skupina není prázdná', () => {
    const inSection = (section, id) => section.groups.includes(id) || (section.starts || []).some(start => id.startsWith(start));
    for (const group of Core.BADGE_GROUPS) {
        const sections = Odznaky.SECTIONS.filter(section => inSection(section, group.id));
        assert.equal(sections.length, 1, `řada ${group.id}: přidej ji do SECTIONS v odznaky-ui.js`);
        assert.equal(Odznaky.sectionOf(group.id), sections[0]);
    }
    for (const section of Odznaky.SECTIONS) {
        assert.ok(Core.BADGE_GROUPS.some(group => inSection(section, group.id)), section.id);
        for (const id of section.groups) assert.ok(Core.BADGE_GROUPS.some(group => group.id === id), `${section.id}: neznámá řada ${id}`);
        assert.ok(fs.existsSync(path.join(ROOT, 'icons', 'topics', `${section.art}.webp`)), `obrázek skupiny ${section.id}`);
    }
    assert.equal(Odznaky.SECTIONS.length, 6);
});

test('počty medailí podle kovu mají správný tvar slova', () => {
    assert.deepEqual([1, 3, 5, 16].map(n => Odznaky.toneCount('zlaté', n)), ['1 zlatý', '3 zlaté', '5 zlatých', '16 zlatých']);
    for (const [, name] of Odznaky.TONES) assert.match(name, /é$/);
});

test('kovy medailí: každý odznak má kov s obrázkem a pravidlem v CSS', () => {
    const css = read('src/input.css');
    const tones = new Set(Core.BADGES.map(badge => badge.tone));
    for (const tone of tones) {
        assert.ok(Odznaky.TONES.some(([id]) => id === tone), tone);
        assert.ok(fs.existsSync(path.join(ROOT, 'icons', 'postup', `medaile-${tone}.webp`)), tone);
        assert.match(css, new RegExp(`\\.medaile-kov-${tone}::before`));
        assert.match(css, new RegExp(`\\.odz-pip-${tone} `));
    }
});

test('zlatý medailon: získané střípky svítí, celý je bez dílků, bez inline stylů', () => {
    for (let shards = 0; shards < Gold.SHARDS; shards += 1) {
        const html = Gold.medallionHtml(shards);
        assert.equal((html.match(/zl-dil /g) || []).length, shards);
        assert.match(html, /zl-podklad/);
        assert.doesNotMatch(html, /style=/);
    }
    assert.match(Gold.medallionHtml(Gold.SHARDS), /zl-cely/);
    const css = read('src/input.css');
    for (let index = 0; index < Gold.SHARDS; index += 1) assert.match(css, new RegExp(`\\.zl-dil-${index} \\{ clip-path: polygon`));
    assert.match(Gold.infoHtml({ shards: 3 }), /3 z 5 střípků/);
    assert.match(Gold.infoHtml({ ready: 1 }), /Medailon je celý!/);
});

test('obrázky a moduly nového vzhledu jsou v mezipaměti a v nasazení', () => {
    const sw = read('sw.js');
    for (const id of ['medaile-bronze', 'medaile-silver', 'medaile-gold', 'medaile-brand', 'medaile-diamond', 'medailon', 'vitrina']) {
        assert.ok(sw.includes(`'${id}'`), `${id} v sw.js`);
        assert.ok(fs.statSync(path.join(ROOT, 'icons', 'postup', `${id}.webp`)).size < 220000, `${id} není zbytečně velký`);
    }
    assert.match(read('.github/workflows/pages.yml'), /odznaky-ui\.js vitrina-ui\.js/);
});
