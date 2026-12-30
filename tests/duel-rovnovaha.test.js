// Karetní duel: krátká simulace rovnováhy se skutečným enginem a středním botem (scripts/duel-sim.js, 85.8, 85.25 a 85.27).
// Krátký běh (4 000 her, asi 6 sekund) má na druh jen kolem 800 balíčků, takže náhodný rozptyl je asi ±2 body: test hlídá
// hrubé chyby (druh mimo 40 až 60 %, začínající hráč, délka hry). Přesné pásmo 47 až 53 % pro všech 89 druhů ověřuje plný běh
// `node scripts/duel-sim.js` (60 000 her, asi 3 minuty), výsledky jsou v 85.25.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Sim = require('../scripts/duel-sim.js');
const K = require('../duel-katalog.js');

test('rovnováha: každý druh ve smíšených balíčcích vyhrává 40 až 60 %, začínající kolem poloviny, hra trvá 7 až 14 tahů', () => {
    const res = Sim.runSpecies({ n: 4000, label: 'test' });
    assert.equal(res.rows.length, K.SPECIES_IDS.length);
    const out = res.rows.filter(r => r.deck < 40 || r.deck > 60).map(r => `${r.id} ${r.deck}`);
    assert.deepEqual(out, [], 'druhy mimo 40 až 60 %');
    const mean = res.rows.reduce((s, r) => s + Math.abs(r.deck - 50), 0) / res.rows.length;
    assert.ok(mean < 3.5, `průměrná odchylka druhů od 50 % je ${mean.toFixed(1)}`);
    assert.ok(res.first > 44 && res.first < 56, `začínající vyhrává ${res.first} %`);
    assert.ok(res.turns >= 7 && res.turns <= 14, `průměrně ${res.turns} tahů`);
    assert.ok(res.draws < 2, `remízy ${res.draws} %`);
    // Únava je jen pojistka (85.0 bod 12): před odkrytím rozhodovala kolem 22 % her, s ním (85.44) skoro žádnou
    assert.ok(res.fatigueWin < 5, `únava rozhodla ${res.fatigueWin} % her`);
    assert.ok(res.fatigueWin <= res.fatigue);
    // Pomůcky, Prostředí a Lsti se jen měří, čísla se doladí po zkoušení uživatelem
    assert.equal(res.others.length, K.OTHER_IDS.length);
    assert.ok(res.others.every(r => r.n > 0 && r.deck > 30 && r.deck < 70));
});

// Vejce (85.34): přesné pásmo 50 až 54 % a líhnutí aspoň v polovině případů ověřuje `node scripts/duel-sim.js vejce`. Tady 1 500 her na
// vzácnost (rozptyl asi ±1,3 bodu), test hlídá hrubé chyby
test('rovnováha vajec: s vejcem se vyhrává asi stejně jako s jinou kartou, asi polovina se vylíhne, délka hry a začínající beze změny', () => {
    const [none, ...eggs] = Sim.runEggs({ n: 1500, label: 'test' });
    assert.equal(none.win, 50, 'bez vejce hrají obě strany totéž');
    assert.deepEqual(eggs.map(r => r.id), K.EGG_IDS);
    for (const r of eggs) {
        assert.ok(r.win > 45 && r.win < 60, `${r.id}: výhra ${r.win} %`);
        assert.ok(r.hatched > 40 && r.hatched < 72, `${r.id}: vylíhne se ${r.hatched} %`);
        // S odkrytím (85.44) jsou hry o tři tahy kratší, na pole se proto dostane v 50 až 62 % her (dřív 75 až 80 %)
        assert.ok(r.laid > 45, `${r.id}: na pole se dostane v ${r.laid} % her`);
        assert.ok(Math.abs(r.turns - none.turns) < 1, `${r.id}: ${r.turns} tahů proti ${none.turns}`);
        assert.ok(r.first > 40 && r.first < 60, `${r.id}: začínající ${r.first} %`);
    }
});
