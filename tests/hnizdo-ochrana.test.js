// Přebarvení tvorů (scripts/hnizdo-barvy.py, docs/obrazky/83-prebarveni.md): oči, zobák, nohy a obrys zůstávají v původní barvě ve všech
// fázích a barvách. Slepice měla v Tyrkysové zelenou duhovku, puštík brýlatý modré nohy a salamandra ve Slunečné skoro bez obrysu.
// Měří scripts/hnizdo-ochrana.py, místa jsou v scripts/hnizdo-ochrana.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');

const run = (script, ...args) => {
    const done = spawnSync('python3', [path.join(ROOT, 'scripts', script), ...args], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    assert.ifError(done.error);
    return done;
};

test('Přebarvení tvorů nemění oči, zobák, nohy ani obrys', { timeout: 600000 }, () => {
    const done = run('hnizdo-ochrana.py', '--jobs=2');
    assert.equal(done.status, 0, `${done.stdout}${done.stderr}\nOprav pravidlo druhu v scripts/hnizdo-barvy.py (docs/obrazky/83-prebarveni.md) a přegeneruj ho. Nový druh potřebuje místa v scripts/hnizdo-ochrana.json.`);
    const [, places, species] = /Změřeno (\d+) míst u (\d+) druhů/.exec(done.stdout) || [];
    assert.ok(Number(places) > 600 && Number(species) > 60, `změřily se všechny druhy (${places} míst, ${species} druhů)`);
});

test('Skript barev bez názvu druhu nic nepřegeneruje a skončí chybou', () => {
    for (const args of [[], ['--phases=5'], ['neznamy-druh']]) {
        const done = run('hnizdo-barvy.py', ...args);
        assert.notEqual(done.status, 0, args.join(' '));
        assert.match(`${done.stdout}${done.stderr}`, /Použití|Neznám/, args.join(' '));
    }
});
