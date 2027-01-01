// Hádej, co jsem: co hráč po svých odpovědích čeká (část hadej-co.js, od hádanky dne 26. 12. 2026, ve volné hře a v archivu hned).
// Revize hratelnosti 24. 12. 2026 (docs/sovicka/112-hadej-co-revize.md): nabídka se ptala i na to, co hráč už věděl (Ještě dnes?
// u hradu, Jsi nápoj? po polévce), a zlatá otázka za 6 bodů často pomohla míň než levnější vedle ní. Spočítá se ze všech věcí ve hře:
//   needless(round, data, ids) = otázky z ids, jejichž odpověď je u všech věcí možných druhů stejná, třeba jen s ohledem na jednu nebo dvě
//                           odpovědi, které hráč dostal (hrad → Ještě dnes?, 19. století → Pořád žije?). Aspoň MIN věcí, ať je to
//                           obecná pravda, ne náhoda pár věcí. Kromě otázek na jméno a na Evropu a Česko (Kofola je v datech mezi
//                           nápoji výjimka, kterou z druhu nikdo nepozná).
//   guess(round, data)(id) = { bits: kolik otázka rozliší mezi věcmi, které odpovědím ještě odpovídají (bity, 1 = rozpůlí je),
//                              sure: jak velká část těch věcí má stejnou odpověď (1 = všechny) }
// Usuzuje jen z odpovědí, které hráč dostal, nikdy z tajné věci. Body ani přehrání zápisu nemění, jen nabídku.
// Test: tests/hadej-co-odhad.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory();
    if (isNode) module.exports = api;
    else root.MudrlantHadejCoOdhad = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';

    // Nejméně věcí, ze kterých jde závěr udělat. Ještě dnes? a Před rokem 1900? si hráč spočítá sám, stačí méně.
    const MIN = 12;
    const MIN_LOW = 5;
    const LOW = new Set(['dnes', 'stari']);
    // Otázky na jméno: odpověď nic neříká o jiných otázkách a z jiných neplyne
    const NAMES = new Set(['pismeno', 'pismeno2', 'slova', 'hlavniPismeno', 'znacka']);
    const NEVER = new Set(['zaco', 'evropa', 'cesko', ...NAMES]);
    // Nejméně věcí, ze kterých se počítá odhad (jinak širší zásoba)
    const POOL_MIN = 4;
    // Nejvíc zapamatovaných výsledků (pak se paměť vyprázdní)
    const MEMO_MAX = 200;

    const create = ({ Druhy, nabidka, tiersOf }) => {
        // Rejstřík dat: věci podle druhu a podle odpovědi na otázku (staví se, až je potřeba), výsledky podle stavu kola
        const indexes = new WeakMap();
        const indexOf = (data) => {
            if (!indexes.has(data)) {
                const kinds = new Map();
                for (const item of data.items) { if (!kinds.has(item.kind)) kinds.set(item.kind, []); kinds.get(item.kind).push(item); }
                indexes.set(data, { kinds, answers: new Map(), memo: new Map() });
            }
            return indexes.get(data);
        };
        const withAnswer = (data, id, value) => {
            const { answers } = indexOf(data);
            if (!answers.has(id)) {
                const map = new Map();
                for (const item of data.items) {
                    const own = item.a[id];
                    if (own === undefined) continue;
                    if (!map.has(own)) map.set(own, []);
                    map.get(own).push(item);
                }
                answers.set(id, map);
            }
            return answers.get(id).get(value) || [];
        };
        const remember = (data, key, make) => {
            const { memo } = indexOf(data);
            if (!memo.has(key)) {
                if (memo.size >= MEMO_MAX) memo.clear();
                memo.set(key, make());
            }
            return memo.get(key);
        };
        const itemsOf = (data, kinds) => kinds.flatMap(kind => indexOf(data).kinds.get(kind) || []);
        const stateKey = (round) => JSON.stringify([tiersOf(round), nabidka.candidates(round), [...nabidka.knownOf(round)], (round.log || []).filter(entry => entry[0] === 'g').map(entry => entry[1])]);
        // Odpovědi, ze kterých jde usuzovat: ne na jméno, ne otázky na okruh a druh (ty už zúžily druhy)
        const answered = (round) => [...nabidka.knownOf(round)].filter(([id]) => !nabidka.CATEGORIES.includes(id) && !Druhy.IDS.includes(id));

        const needless = (round, data, wanted) => remember(data, `vim|${stateKey(round)}|${wanted}`, () => {
            const kinds = nabidka.candidates(round);
            const possible = new Set(kinds);
            const found = new Set();
            const ids = wanted.filter(id => !NEVER.has(id));
            const scan = (items) => {
                if (items.length < MIN_LOW) return;
                for (const id of ids) {
                    if (found.has(id)) continue;
                    let value;
                    let count = 0;
                    for (const item of items) {
                        const next = Druhy.valueOf(item.a[id]);
                        if (next === undefined) continue;
                        if (count && next !== value) { count = -1; break; }
                        value = next;
                        count += 1;
                    }
                    if (count >= (LOW.has(id) ? MIN_LOW : MIN)) found.add(id);
                }
            };
            scan(itemsOf(data, kinds));
            const lists = answered(round).filter(([id, value]) => value !== '-' && !NAMES.has(id))
                .map(([id, value]) => ({ id, value, items: withAnswer(data, id, value).filter(item => possible.has(item.kind)) }))
                .sort((a, b) => a.items.length - b.items.length);
            lists.forEach(({ items }, i) => {
                scan(items);
                for (const { id, value } of lists.slice(i + 1)) scan(items.filter(item => item.a[id] === value));
            });
            return found;
        });

        // Věci hry (podle režimu), které odpovědím ještě odpovídají. Věc bez odpovědi na položenou otázku zůstane ve hře.
        const pool = (round, data) => {
            const known = answered(round);
            const tried = new Set((round.log || []).filter(entry => entry[0] === 'g').map(entry => entry[1]));
            const fits = itemsOf(data, nabidka.candidates(round)).filter(item => !tried.has(item.q) && known.every(([id, value]) => item.a[id] === undefined || item.a[id] === value));
            const tiers = tiersOf(round);
            const mine = fits.filter(item => tiers.includes(item.tier));
            return mine.length >= POOL_MIN ? mine : fits;
        };
        const stats = (items, id) => {
            const counts = new Map();
            let known = 0;
            for (const item of items) {
                const value = id === 'zaco' ? item.kind : Druhy.valueOf(item.a[id]);
                if (value === undefined) continue;
                counts.set(value, (counts.get(value) || 0) + 1);
                known += 1;
            }
            if (!known) return { bits: 0, sure: 1 };
            let bits = 0;
            let top = 0;
            for (const count of counts.values()) { const part = count / known; bits -= part * Math.log2(part); top = Math.max(top, part); }
            return { bits: bits * known / items.length, sure: top };
        };
        // guess(round, data)(id) → { bits, sure } pro jeden stav kola
        const guess = (round, data) => {
            const state = remember(data, `odhad|${stateKey(round)}`, () => ({ items: pool(round, data), answers: new Map() }));
            return (id) => { if (!state.answers.has(id)) state.answers.set(id, stats(state.items, id)); return state.answers.get(id); };
        };
        return { needless, guess, pool };
    };

    return { MIN, MIN_LOW, NEVER, create };
});
