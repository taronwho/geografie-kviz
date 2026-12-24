// Otisk her Hádej, kde jsem pro starší dny (tests/hadej-kde-revize.test.js): u každého dne se přehraje několik her ze stejných tipů
// (stát a město kolem místa, náhodná místa podle semínka dne, napsaný tip, hledané místo nebo Vzdát) a z celé obrazovky (nápovědy,
// karty tipů, body, výsledek, údaje na pohlednici) se spočítá krátký otisk. Uložené otisky (tests/hadej-kde-otisky.json) vznikly
// z verze před opravami 24. 12. 2026, takže test pozná každou změnu starších hádanek.
const core = require('../quiz-core.js');

const hash = (text) => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
};
// Tipy dne: vždy stejné pro stejná data (jen místa z původního seznamu items)
const logsOf = (day, secret, items) => {
    const rng = core.createSeededRandom(`otisk|${day}`);
    const any = () => items[Math.floor(rng() * items.length)];
    const near = [...items].filter(item => item.q !== secret.q && !(secret.in || []).includes(item.q))
        .map(item => ({ item, km: core.distanceKm(item, secret) })).sort((a, b) => a.km - b.km).slice(0, 30).map(entry => entry.item);
    const some = () => near[Math.floor(rng() * near.length)];
    const g = (item) => ['g', item.q];
    const around = [secret.co, secret.cityQ].filter(q => q && q !== secret.q).map(q => ['g', q]);
    return [
        [g(any()), g(any()), g(any()), g(any()), ...around, g(any()), g(secret)],
        [...around, ['t', 'Tady to určitě není'], g(some()), g(any()), ['x']],
        [['t', secret.c || 'Nikde'], ['t', secret.rg || 'Nikde jinde'], g(any()), g(some()), g(any()), g(some()), g(any()), g(any()), g(any()), g(secret)]
    ];
};
const screen = (Kde, round, data) => [
    Kde.hintList(round), Kde.hintsTotal(round), Kde.hintsLeft(round), round.points, round.wrong, round.done, round.won,
    Kde.guesses(round, data).map(entry => [entry.q, entry.name, entry.right, entry.kmText || '', entry.inside || '', entry.near || false, entry.centre || '', entry.soused || false, entry.side ? entry.side.id : '', entry.degrees ?? ''])
];
const dayPrint = (Kde, data, items, day, archive = false) => {
    const start = Kde.dailyRound(data, day);
    const out = [start.item.q, Kde.postcardFacts(start.item, data), start.hints];
    for (const log of logsOf(day, start.item, items)) {
        let round = archive ? { ...start, archive: true } : start;
        for (const entry of log) { round = Kde.step(round, entry, data); out.push(screen(Kde, round, data)); }
        out.push(Kde.rankValue(round));
    }
    return hash(JSON.stringify(out));
};
module.exports = { hash, dayPrint };
