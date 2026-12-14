// Obaly dárků (nest-obaly.js, docs/sovicka/34c-rozbaleni-darku.md): seznam obalů a obrázky, výchozí obal podle dne (Vánoce, Nový rok,
// Velikonoce, Valentýn, jinak Obyčejný), čištění neznámého obalu a barvy obalu v CSS (.hn-wrap-<id>) pro každý obal.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');

const ROOT = path.join(__dirname, '..');

test('obaly: pořadí, názvy, výchozí Obyčejný, obrázek ke každému obalu', () => {
    assert.deepEqual(Nest.WRAP_IDS, ['mudrlant', 'vanoce', 'novy-rok', 'velikonoce', 'valentyn', 'narozeniny', 'leto', 'slavnostni']);
    assert.equal(Nest.WRAP_DEFAULT, 'mudrlant');
    assert.deepEqual(Nest.WRAP_IDS.map(id => Nest.WRAPS[id].name), ['Obyčejný', 'Vánoční', 'Novoroční', 'Velikonoční', 'Valentýnský', 'Narozeninový', 'Prázdninový', 'Slavnostní']);
    for (const id of Nest.WRAP_IDS) {
        assert.match(id, /^[a-z-]{1,24}$/, 'stejný tvar hlídá server (blok 70)');
        assert.equal(Nest.wrapArt(id), `icons/hnizdo/darek-${id}.webp`);
        assert.ok(fs.existsSync(path.join(ROOT, Nest.wrapArt(id))), `obrázek obalu ${id}`);
    }
    for (const bad of ['', 'podzim', 'VANOCE', null, undefined, 7, '__proto__', 'constructor']) assert.equal(Nest.cleanWrap(bad), 'mudrlant', String(bad));
    assert.equal(Nest.cleanWrap('novy-rok'), 'novy-rok');
    assert.equal(Nest.wrapArt('podzim'), 'icons/hnizdo/darek-mudrlant.webp');
});

test('obal podle dne: Vánoce, Nový rok, Velikonoce (od neděle před Velikonoční nedělí po Velikonoční pondělí), Valentýn, jinak Obyčejný', () => {
    const cases = {
        '2026-11-30': 'mudrlant', '2026-12-01': 'vanoce', '2026-12-14': 'vanoce', '2026-12-26': 'vanoce', '2026-12-27': 'novy-rok',
        '2026-12-31': 'novy-rok', '2027-01-01': 'novy-rok', '2027-01-06': 'novy-rok', '2027-01-07': 'mudrlant',
        '2027-02-06': 'mudrlant', '2027-02-07': 'valentyn', '2027-02-14': 'valentyn', '2027-02-15': 'mudrlant',
        // Velikonoční neděle 2027 je 28. 3.: od 21. 3. do pondělí 29. 3.
        '2027-03-20': 'mudrlant', '2027-03-21': 'velikonoce', '2027-03-28': 'velikonoce', '2027-03-29': 'velikonoce', '2027-03-30': 'mudrlant',
        // 2026: Velikonoční neděle 5. 4.
        '2026-03-28': 'mudrlant', '2026-03-29': 'velikonoce', '2026-04-06': 'velikonoce', '2026-04-07': 'mudrlant',
        '2026-07-15': 'mudrlant', 'nic': 'mudrlant', '': 'mudrlant'
    };
    for (const [day, want] of Object.entries(cases)) assert.equal(Nest.wrapForDay(day), want, day);
    assert.equal(Nest.wrapForDay(undefined), 'mudrlant');
});

test('barvy obalu: každý obal má v CSS třídu .hn-wrap-<id> se září, pozadím a konfetami', () => {
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    for (const id of Nest.WRAP_IDS) {
        const m = css.match(new RegExp(`\\.hn-wrap-${id.replace('-', '\\-')}\\s*\\{([^}]*)\\}`));
        assert.ok(m, `třída .hn-wrap-${id}`);
        for (const v of ['--wrap-a', '--wrap-b', '--wrap-c', '--wrap-d', '--wrap-bg1', '--wrap-bg2']) assert.match(m[1], new RegExp(`${v}:`), `${id} ${v}`);
    }
});
