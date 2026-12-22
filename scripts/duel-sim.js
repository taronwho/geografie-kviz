// Karetní duel: simulace rovnováhy (docs/sovicka/85-karetni-duel.md, oddíly 85.8, 85.25 a 85.27).
// Hraje skutečný engine (duel.js) se středním botem (duel-boti.js) na obou stranách. Druhy: každý balíček 10 náhodných různých
// druhů ze všech 68 v základní síle a 5 dalších karet z nabídky 7, oba hráči odpovídají správně v 70 %, začíná se střídavě.
// Výsledek: výhra balíčků s druhem (cíl 47 až 53 %), výhra začínajícího, délka hry, únava, remízy.
// Spuštění: node scripts/duel-sim.js [druhy|zacatek] (počet her N=60000, rychlá kontrola N=4000)
'use strict';
const Duel = require('../duel.js');
const K = require('../duel-katalog.js');
const Boti = require('../duel-boti.js');
const Balicek = require('../duel-balicek.js');

// Robot s přesností 70 % a střední chytrostí (jako bot, se kterým se ladila čísla)
const SIM_BOT = 'mudrlant';
const randomDeck = (seed, tag) => {
    let n = 0;
    const next = () => Duel.rndKey(seed, `${tag}|${n++}`);
    const ids = Duel.shuffleBy(K.SPECIES_IDS, next).slice(0, K.RULES.CREATURES);
    const offer = Balicek.otherOffer(`${seed}|${tag}`);
    const others = Duel.shuffleBy(offer, next).slice(0, K.RULES.OTHERS);
    return [...ids.map(id => ({ id, own: false, st: 1, src: 'pujcena' })), ...others.map(id => ({ id }))];
};
const playOne = (seed, decks, first) => {
    const st = Duel.newGame({ seed, first, sides: decks.map((deck, i) => ({ name: `S${i}`, deck, bs: `${seed}|b${i}` })) });
    return Boti.playBots(st, [SIM_BOT, SIM_BOT]);
};
// Výhra balíčků s jednotlivými druhy. Vrací { rows: [{ id, deck (%), n }], first (% výher začínajícího), turns, fatigue, draws, ms }
const runSpecies = ({ n = 4000, label = 'druhy' } = {}) => {
    const t0 = Date.now();
    const win = {}; const cnt = {};
    let firstWins = 0; let decided = 0; let turns = 0; let fatigue = 0; let draws = 0;
    for (let g = 0; g < n; g++) {
        const seed = `${label}|${g}`;
        const decks = [randomDeck(seed, 'a'), randomDeck(seed, 'b')];
        const st = playOne(seed, decks, g % 2);
        const w = st.win.side;
        if (w === -1) draws += 1; else { decided += 1; if (w === st.first) firstWins += 1; }
        turns += Math.max(st.n[0], st.n[1]);
        if (st.p[0].fat || st.p[1].fat) fatigue += 1;
        for (const side of [0, 1]) {
            const score = w === -1 ? 0.5 : w === side ? 1 : 0;
            for (const card of decks[side]) if (K.SPECIES[card.id]) { cnt[card.id] = (cnt[card.id] || 0) + 1; win[card.id] = (win[card.id] || 0) + score; }
        }
    }
    const rows = K.SPECIES_IDS.map(id => ({ id, g: K.SPECIES[id].g, deck: +(100 * win[id] / cnt[id]).toFixed(1), n: cnt[id] }));
    return { rows, first: +(100 * firstWins / Math.max(1, decided)).toFixed(1), turns: +(turns / n).toFixed(1), fatigue: +(100 * fatigue / n).toFixed(1), draws: +(100 * draws / n).toFixed(1), ms: Date.now() - t0 };
};

module.exports = { randomDeck, playOne, runSpecies, SIM_BOT };

if (require.main === module) {
    const N = +(process.env.N || 60000);
    const res = runSpecies({ n: N, label: process.env.LABEL || 'druhy' });
    const rows = [...res.rows].sort((a, b) => a.deck - b.deck);
    for (const r of rows) console.log(`${r.id.padEnd(12)} ${r.g.padEnd(6)} ${String(r.deck).padStart(5)} %  (${r.n} balíčků)`);
    const out = rows.filter(r => r.deck < 47 || r.deck > 53).map(r => `${r.id} ${r.deck}`);
    console.log(`mimo 47 až 53: ${out.join(', ') || 'nikdo'} | rozsah ${rows[0].deck} až ${rows[rows.length - 1].deck}`);
    console.log(`začínající vyhrává ${res.first} %, průměrně ${res.turns} tahů, únava ${res.fatigue} % her, remízy ${res.draws} %, ${(res.ms / 1000).toFixed(1)} s na ${N} her`);
}
