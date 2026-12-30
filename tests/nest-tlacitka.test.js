// Tlačítka Hnízda (audit oken, krok 10 a doplnění): třídy hlavního a měkkého tlačítka jsou jen v nest-ui.js, části nest-cards-ui.js,
// nest-pack.js, nest-profile.js, nest-album.js a nest-binder.js je dostanou přes create(ctx). Zpět má v Hnízdě vždy šipku.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const PARTS = { 'nest-cards-ui.js': 'MudrlantNestCardsUi', 'nest-pack.js': 'MudrlantNestPack', 'nest-profile.js': 'MudrlantNestProfile', 'nest-album.js': 'MudrlantNestAlbum', 'nest-binder.js': 'MudrlantNestBinder' };

test('tlačítka Hnízda: jediná kopie tříd v nest-ui.js', () => {
    const ui = read('nest-ui.js');
    assert.equal((ui.match(/const BTN = 'btn-3d /g) || []).length, 1);
    assert.match(ui, /const BTN_SOFT = 'btn-3d-light hn-soft [^']*disabled:opacity-50'/, 'měkké tlačítko zešedne, když je vypnuté');
    for (const [file, global] of Object.entries(PARTS)) {
        const src = read(file);
        assert.doesNotMatch(src, /const BTN(_SOFT)? = '/, `${file} nemá vlastní kopii tříd`);
        assert.match(src, /api\.create = \(ctx\) => factory\(root, ctx(, shared)?\)/, `${file} má create(ctx)`);
        assert.ok(ui.includes(`withButtons(typeof module === 'object' && module.exports ? require('./${file}') : root.${global})`), `nest-ui.js předá tlačítka do ${file}`);
    }
});

test('tlačítka Hnízda: create(ctx) dá oknům třídy z nest-ui.js', () => {
    const BTN = 'tlacitko-hlavni';
    const BTN_SOFT = 'tlacitko-mekke';
    const CardsUi = require('../nest-cards-ui.js').create({ BTN, BTN_SOFT });
    const gift = CardsUi.luxGiftHtml({ need: 50, logo: 'icons/logo.webp' });
    assert.match(gift, /data-lux-later class="tlacitko-mekke"/);
    assert.match(gift, /data-lux-choose class="tlacitko-hlavni"/);
    const Pack = require('../nest-pack.js').create({ BTN, BTN_SOFT });
    assert.match(Pack.doneHtml({ card: { short: 'Sova', name: 'Sova' }, place: 'nest', where: 'Hnízdo', egg: '', more: 1, cards: 0 }), /data-pack-close class="tlacitko-hlavni"/);
    const Profile = require('../nest-profile.js').create({ BTN, BTN_SOFT });
    assert.match(Profile.actionsHtml({ c: { x: {} } }, 'x', '2026-12-14', false, { readOnly: true }), /data-profile-back data-x-back class="tlacitko-mekke w-full"/);
});

test('tlačítka Hnízda: album a zvětšená karta s třídami z nest-ui.js', () => {
    const BTN = 'tlacitko-hlavni';
    const BTN_SOFT = 'tlacitko-mekke';
    const Album = require('../nest-album.js').create({ BTN, BTN_SOFT });
    const form = Album.formHtml('Moje', 'modra');
    assert.match(form, /data-album-form-back class="tlacitko-mekke"><i data-lucide="chevron-left" class="h-4 w-4"><\/i>Zpět/, 'Zpět ve formuláři alba se šipkou');
    assert.match(form, /type="submit" class="tlacitko-hlavni">Založit album/);
    assert.equal((Album.zoomExtraHtml(true).match(/class="tlacitko-mekke"/g) || []).length, 2, 'Přidat do alba a Vyjmout z alba');
    const Binder = require('../nest-binder.js').create({ BTN, BTN_SOFT });
    const zoom = Binder.zoomHtml({ key: 'a', label: 'A', tier: 'zakladni' }, 'Karta');
    assert.match(zoom, /data-zoom-close data-x-back class="tlacitko-mekke"/);
    assert.match(zoom, /data-zoom-open class="tlacitko-hlavni"/);
    // Podoba z create sdílí stav modulu: mezipaměť malých karet je jedna (e2e-nest-album čte window.MudrlantNestBinder.cache)
    assert.equal(Binder.cache, require('../nest-binder.js').cache);
    // Karta na Burze zvětšuje přes Binder z nest-ui.js (s třídami tlačítek), ne přes vlastní kopii bez nich
    assert.match(read('nest-burza-karta-ui.js'), /const Binder = ctx\.Binder \|\|/);
    assert.match(read('nest-ui.js'), /BurzaKarta\.create\(\{ Binder, /);
});

test('tlačítka Hnízda: Zpět vždy se šipkou', () => {
    const files = fs.readdirSync(ROOT).filter(file => /^nest-.*\.js$/.test(file));
    const bare = files.flatMap(file => read(file).split('\n').map((line, i) => [file, i + 1, line]))
        .filter(([, , line]) => /class="\$\{BTN_SOFT\}[^"]*">Zpět</.test(line))
        .map(([file, n]) => `${file}:${n}`);
    assert.deepEqual(bare, [], 'měkké tlačítko Zpět bez šipky chevron-left');
});
