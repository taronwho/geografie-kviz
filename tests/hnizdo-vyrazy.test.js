// Výrazy tvorů složené z vlastního těla (scripts/hnizdo-vyrazy.py EYES, docs/OBRAZKY.md oddíl 101): zavřené a šťastné oči nesmí
// v žádné barvě ani vzoru změnit nic mimo oko (kůži kolem oka, pusu, čelo) a víčko má barvu kůže kolem oka. Kokatrici při mrknutí
// mizela červená kůže, wyverně zbyl v oblouku kus duhovky a mladé salamandře se při mrknutí měnila pusa.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');

const check = (...args) => {
    const run = spawnSync('python3', [path.join(ROOT, 'scripts', 'hnizdo-vyrazy.py'), ...args], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    assert.ifError(run.error);
    return run;
};

test('Výrazy tvorů: při zavřených a šťastných očích se mění jen oko a víčko má barvu kůže kolem něj', { timeout: 600000 }, () => {
    const run = check('--oci');
    assert.equal(run.status, 0, `${run.stdout}${run.stderr}\nPřegeneruj vrstvy: python3 scripts/hnizdo-art.py --vyrazy <tělo> a barvy scripts/hnizdo-barvy.py <druh> --layers=zavrene,stastne,smutne,velke,mrk`);
    const count = Number(/Zkontrolováno (\d+) výrazů/.exec(run.stdout)?.[1]);
    assert.ok(count > 500, `zkontrolovaly se všechny barvy (${count})`);
});

// Želvičce kolem prskavky, raptorovi a pštrosovi nad hlavou zbyly na krémovém lemu tečky a čárky z pozadí zdroje
test('Tvorové ve všech fázích a výrazech: na krémovém lemu není osamělá tečka ani čárka, maska scény neukousla obrys a mrknutí otevře oko', { timeout: 600000 }, () => {
    const run = check('--lem');
    assert.equal(run.status, 0, `${run.stdout}${run.stderr}\nPřegeneruj vrstvy: python3 scripts/hnizdo-art.py --telo <tělo> a barvy scripts/hnizdo-barvy.py <druh>. Kresba, která na lem patří, má výjimku v SPECKS_KEEP. Ukousnutý obrys: DARK_OUTLINE v hnizdo-art.py a --maska <tělo>.`);
    const count = Number(/lem (\d+) obrázků/.exec(run.stdout)?.[1]);
    assert.ok(count > 2000, `zkontrolovala se všechna těla a výrazy (${count})`);
    const masks = Number(/a (\d+) masek scény/.exec(run.stdout)?.[1]);
    assert.ok(masks > 300, `zkontrolovaly se všechny masky těl (${masks})`);
});
