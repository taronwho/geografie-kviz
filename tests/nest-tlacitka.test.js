// Tlačítka Hnízda (audit oken, krok 10): třídy hlavního a měkkého tlačítka jsou jen v nest-ui.js, části bez stavu
// (nest-cards-ui.js, nest-pack.js, nest-profile.js) je dostanou přes create(ctx).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const PARTS = { 'nest-cards-ui.js': 'MudrlantNestCardsUi', 'nest-pack.js': 'MudrlantNestPack', 'nest-profile.js': 'MudrlantNestProfile' };

test('tlačítka Hnízda: jediná kopie tříd v nest-ui.js', () => {
    const ui = read('nest-ui.js');
    assert.equal((ui.match(/const BTN = 'btn-3d /g) || []).length, 1);
    assert.match(ui, /const BTN_SOFT = 'btn-3d-light hn-soft [^']*disabled:opacity-50'/, 'měkké tlačítko zešedne, když je vypnuté');
    for (const [file, global] of Object.entries(PARTS)) {
        const src = read(file);
        assert.doesNotMatch(src, /const BTN(_SOFT)? = '/, `${file} nemá vlastní kopii tříd`);
        assert.match(src, /api\.create = \(ctx\) => factory\(root, ctx\)/, `${file} má create(ctx)`);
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
