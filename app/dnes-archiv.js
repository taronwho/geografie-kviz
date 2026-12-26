// Archiv denních her (přání hráče 20. 12. 2026): minulé dny Dnešních otázek, Kvízu dne (od 21. 12. 2026, daily-quiz-archiv.js),
// Řetězovky, Řazení dne, Vah dne, Skládačky dne, hádanek dne Hádej, co jsem a Hádej, kde jsem a Tajemné otázky
// (od 21. 12. 2026, docs/sovicka/73-tajemna-otazka-archiv.md).
// Čistá logika bez prohlížeče: od kterého dne se která hra dá hrát zpětně, stav mudrlant.archiv (co se v archivu odehrálo),
// XP za archiv (půlka základu hry, nejvýš 5 her s XP za den, den hraný v ten den nebo už v archivu nic) a značky kalendáře.
// Série, Hnízdo, odznaky, týdenní cíle ani pořadí na serveru se za archiv nepočítají, to hlídají volající.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.DnesArchiv = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const KEY = 'mudrlant.archiv';
    // Kolik her z archivu za den dá XP (počítá se podle dnešního dne, ne podle dne v archivu)
    const XP_GAMES = 5;
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    // Od kdy má která hra obsah dne, který jde sestavit znovu: Dnešní otázky mají pevný výběr od 17. 11. 2026
    // (DAILY_STABLE_FROM v app.js), Řetězovka od 13. 11. 2026 (první řetěz, starší dny skládá chain-legacy.js),
    // Řazení dne, Skládačka dne, Váhy dne a obě hádanky (hadej-co.js, hadej-kde.js) také od 13. 11. 2026: hry vznikly později (26. 11.
    // a 20. 12.), ale hra dne se počítá jen z data a dat (semínko dne, pořadí podle čísla dne), takže pro dřívější dny vyjde platná hra,
    // kterou nikdo nehrál, a od spuštění stejná jako ten den (přání hráče 21. 12. 2026: v archivu víc her).
    // Tajemná otázka se hrála už před 13. 11. 2026 (EASY_FROM v mystery.js), ale kolo dne (app.js mysteryRoundFor: otázka uložená na serveru,
    // jinak ze semínka dne a dat, jak vypadala ten den) je stejné jako ten den až od 17. 11. 2026: od DAILY_STABLE_FROM se možnosti
    // v poslední nápovědě vybírají jen podle dat (stableChoices), dřív záležely na tom, jestli se hráči načetla Wikipedie. Stejná hranice
    // jako u Dnešních otázek.
    // Kvíz dne (daily-quiz.js) běží od 8. 11. 2026, ale deset otázek dne se skládá z témat dne (DailyQuiz.slotsFor nad skupinami
    // a pořadím témat) a teprve 22. 11. 2026 večer přibyla témata Technika a Jídlo a pití: pro 22. 11. a dřív by vyšla jiná témata dne
    // než ten den. Od 23. 11. 2026 jsou skupiny, pořadí témat i pravidla výběru (BALANCED_FROM, DAILY_STABLE_FROM) stejné jako teď,
    // takže kolo ze semínka dne a dat vyjde jako ten den. Přednost mají otázky zamrzlé na serveru (schéma 17).
    const GAMES = [
        { id: 'daily', label: 'Dnešní otázky', short: 'Otázky', from: '2026-11-17' },
        { id: 'quiz', label: 'Kvíz dne', short: 'Kvíz dne', from: '2026-11-23' },
        { id: 'chain', label: 'Řetězovka', short: 'Řetězovka', from: '2026-11-13' },
        { id: 'sorting', label: 'Řazení dne', short: 'Řazení', from: '2026-11-13' },
        { id: 'vahy', label: 'Váhy dne', short: 'Váhy', from: '2026-11-13' },
        { id: 'puzzle', label: 'Skládačka dne', short: 'Skládačka', from: '2026-11-13' },
        { id: 'hadej-co', label: 'Hádej, co jsem', short: 'Co jsem', from: '2026-11-13' },
        { id: 'hadej-kde', label: 'Hádej, kde jsem', short: 'Kde jsem', from: '2026-11-13' },
        { id: 'mystery', label: 'Tajemná otázka', short: 'Záhada', from: '2026-11-17' }
    ];
    const BY_ID = new Map(GAMES.map(game => [game.id, game]));
    const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
    const WEEKDAYS = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];

    const isDay = (value) => typeof value === 'string' && DAY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
    const toDate = (day) => new Date(`${day}T00:00:00Z`);
    const addDays = (day, delta) => {
        const date = toDate(day);
        date.setUTCDate(date.getUTCDate() + delta);
        return date.toISOString().slice(0, 10);
    };
    const game = (id) => BY_ID.get(id) || null;
    // Poslední den archivu je včerejšek: dnešek patří běžné denní hře
    const lastDay = (today) => addDays(today, -1);
    const firstDay = (ids = null) => GAMES.filter(g => !ids || ids.includes(g.id)).map(g => g.from).sort()[0] || '';
    // Den v archivu dané hry: od začátku hry do včerejška
    const open = (id, day, today) => {
        const entry = game(id);
        return Boolean(entry && isDay(day) && isDay(today) && day >= entry.from && day < today);
    };
    const gamesOn = (day, today, ids = null) => GAMES.filter(g => (!ids || ids.includes(g.id)) && open(g.id, day, today));
    const formatDay = (day) => (isDay(day) ? `${Number(day.slice(8, 10))}. ${Number(day.slice(5, 7))}.` : '');
    const longDay = (day) => (isDay(day) ? `${WEEKDAYS[toDate(day).getUTCDay()]} ${formatDay(day)}` : '');
    const monthTitle = (month) => `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
    const shiftMonth = (month, delta) => {
        const date = new Date(`${month}-01T00:00:00Z`);
        date.setUTCMonth(date.getUTCMonth() + delta);
        return date.toISOString().slice(0, 7);
    };
    // Mřížka měsíce po týdnech od pondělí: null = prázdné místo před prvním a za posledním dnem
    const monthGrid = (month) => {
        const first = `${month}-01`;
        const lead = (toDate(first).getUTCDay() + 6) % 7;
        const days = [];
        for (let day = first; day.slice(0, 7) === month; day = addDays(day, 1)) days.push(day);
        const cells = [...Array(lead).fill(null), ...days];
        while (cells.length % 7) cells.push(null);
        return cells;
    };
    // Rozsah měsíců kalendáře: od měsíce prvního dne archivu po měsíc včerejška
    const monthRange = (today, ids = null) => {
        const from = firstDay(ids);
        const to = lastDay(today);
        return from && from <= to ? { from: from.slice(0, 7), to: to.slice(0, 7) } : null;
    };

    // Klíč záznamu: Dnešní otázky po tématech (každé téma je jedna hra), ostatní hry jednou za den
    const slot = (id, topic) => (id === 'daily' ? `daily:${topic}` : id);
    const SLOT = /^(?:daily:[a-z0-9-]{1,40}|quiz|chain|sorting|vahy|puzzle|hadej-co|hadej-kde|mystery)$/;
    const count = (value, max) => (Number.isInteger(value) && value >= 0 && value <= max ? value : 0);
    const text = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');
    const parse = (raw) => {
        const data = raw && typeof raw === 'object' ? raw : {};
        const days = {};
        if (data.days && typeof data.days === 'object') {
            for (const [day, row] of Object.entries(data.days)) {
                if (!isDay(day) || !row || typeof row !== 'object') continue;
                const clean = {};
                for (const [key, entry] of Object.entries(row)) {
                    if (!SLOT.test(key) || !entry || typeof entry !== 'object') continue;
                    clean[key] = { at: isDay(entry.at) ? entry.at : '', xp: count(entry.xp, 1000), note: text(entry.note, 80), ok: entry.ok === true };
                }
                if (Object.keys(clean).length) days[day] = clean;
            }
        }
        const xp = data.xp && typeof data.xp === 'object' ? data.xp : {};
        return { v: 1, days, xp: { day: isDay(xp.day) ? xp.day : '', games: count(xp.games, 1000) } };
    };
    const entry = (state, id, day, topic = '') => ((state.days[day] || {})[slot(id, topic)] || null);
    // Kolik her z archivu dnes ještě dá XP
    const xpLeft = (state, today) => Math.max(0, XP_GAMES - (state.xp.day === today ? state.xp.games : 0));
    const half = (base) => (base > 0 ? Math.max(1, Math.round(base / 2)) : 0);

    // Konec hry v archivu: zapíše výsledek a spočítá XP. before = den hráč odehrál už v ten den (místní historie hry),
    // pak XP nedostane. Opakovaná hra v archivu taky ne. reason: 'xp' | 'before' | 'again' | 'cap' | 'zero' (bez bodů, zapíše se)
    // | 'none' (mimo rozsah hry, nic se nezapíše).
    const finish = (state, { id, day, topic = '', base = 0, today, before = false, note = '', ok = false }) => {
        if (!game(id) || !open(id, day, today)) return { state, xp: 0, reason: 'none' };
        const key = slot(id, topic);
        const had = entry(state, id, day, topic);
        const left = xpLeft(state, today);
        const reason = before ? 'before' : had ? 'again' : !half(base) ? 'zero' : !left ? 'cap' : 'xp';
        const xp = reason === 'xp' ? half(base) : 0;
        const games = (state.xp.day === today ? state.xp.games : 0) + (xp ? 1 : 0);
        const kept = had && had.xp ? had.xp : 0;
        const row = { ...(state.days[day] || {}), [key]: { at: today, xp: Math.max(kept, xp), note: text(note, 80), ok: Boolean(ok) || Boolean(had && had.ok) } };
        return { state: { v: 1, days: { ...state.days, [day]: row }, xp: { day: today, games } }, xp, reason };
    };
    // Krátká věta pod výsledkem hry v archivu (left = kolik her z archivu dnes ještě dá XP)
    const gamesWord = (n) => (n === 1 ? 'hra' : n >= 2 && n <= 4 ? 'hry' : 'her');
    const xpNote = ({ reason }, left = 0) => (reason === 'xp' ? (left > 0 ? `Archiv za půlku XP, dnes ještě ${left} ${gamesWord(left)} s XP` : 'Archiv za půlku XP, další hry dnes už jen pro radost')
        : reason === 'before' ? 'Tenhle den už máš odehraný, teď jen pro radost'
        : reason === 'again' ? 'Už odehráno v archivu, teď jen pro radost'
        : reason === 'cap' ? `Dnes už ${XP_GAMES} her z archivu s XP, další jen pro radost`
        : reason === 'zero' ? 'Bez bodů, takže bez XP'
        : 'Hra z archivu');
    // Popisek u XP z archivu (výsledek hry: „+10 XP z archivu, dnes ještě 4 hry s XP“), ať se vejde na řádek s XP
    const xpLabel = (left = 0) => (left > 0 ? `z archivu, dnes ještě ${left} ${gamesWord(left)} s XP` : 'z archivu, další hry dnes už bez XP');

    // Značky dne v kalendáři: u každé hry dne 'day' (odehráno v ten den), 'archiv' (odehráno v archivu), '' (nehráno).
    // local(id, day) říká, jestli místní historie hry ten den má (u Dnešních otázek aspoň jedno téma).
    const marks = (state, day, today, local, ids = null) => gamesOn(day, today, ids).map(g => {
        const row = state.days[day] || {};
        const archived = g.id === 'daily' ? Object.keys(row).some(key => key.startsWith('daily:')) : Boolean(row[g.id]);
        return { id: g.id, mark: local(g.id, day) ? 'day' : archived ? 'archiv' : '' };
    });
    // Vybraný den po otevření: včerejšek, a když tam ta hra ještě není, poslední den, kdy byla
    const defaultDay = (today, ids = null) => {
        const last = lastDay(today);
        const from = firstDay(ids);
        return from && from <= last ? last : '';
    };

    return { KEY, XP_GAMES, GAMES, gamesWord, game, isDay, addDays, lastDay, firstDay, open, gamesOn, formatDay, longDay, monthTitle, shiftMonth, monthGrid, monthRange, parse, entry, xpLeft, half, finish, xpNote, xpLabel, marks, defaultDay, slot };
});
