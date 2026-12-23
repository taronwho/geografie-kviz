// Výrazy tvorů složené z vlastního těla (scripts/hnizdo-vyrazy.py EYES, docs/OBRAZKY.md oddíl 103): zavřené a šťastné oči nesmí
// v žádné barvě ani vzoru změnit nic mimo oko (kůži kolem oka, pusu, čelo) a víčko má barvu kůže kolem oka. Kokatrici při mrknutí
// mizela červená kůže, wyverně zbyl v oblouku kus duhovky a mladé salamandře se při mrknutí měnila pusa.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');

test('Výrazy tvorů: při zavřených a šťastných očích se mění jen oko a víčko má barvu kůže kolem něj', { timeout: 600000 }, () => {
    const run = spawnSync('python3', [path.join(ROOT, 'scripts', 'hnizdo-vyrazy.py')], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    assert.ifError(run.error);
    assert.equal(run.status, 0, `${run.stdout}${run.stderr}\nPřegeneruj vrstvy: python3 scripts/hnizdo-art.py --vyrazy <tělo> a barvy scripts/hnizdo-barvy.py <druh> --layers=zavrene,stastne,smutne,velke,mrk`);
    const count = Number(/Zkontrolováno (\d+) výrazů/.exec(run.stdout)?.[1]);
    assert.ok(count > 500, `zkontrolovaly se všechny barvy (${count})`);
});
