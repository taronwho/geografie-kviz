// Hádej, kde jsem: Mudrlant (cestovatel s mapou a batohem) je na místě z dat aplikace (stát, město, hora, jezero, ostrov, přírodní
// místo nebo stavba s polohou). Hádá se jen podle slovních nápověd, od obecných ke konkrétním: na začátku jsou dvě, po každém
// špatném tipu přibude další. Tip se píše s našeptávačem nad známými místy. Po špatném tipu se ukáže vzdálenost, od třetího špatného
// tipu i směr (strana světa a střelka kompasu). Napsaný tip, který v datech hry není, je špatný tip bez vzdálenosti a směru (v zápisu
// ['t', text]). Body = počet tipů včetně správného, méně vyhrává, při shodě rychlejší čas. Bez limitu, jen Vzdát.
// Od hádanky 22. 12. 2026 (ve volné hře a archivu hned, RULES_V2_FROM): tip na celek, jehož je místo součástí (katedrála u kaple
// v ní), je nalezení, tip na město s místem řekne „Jsem v tomto městě.“ a tip blíž než 1 km „Jsem úplně blízko.“; součást známějšího
// celku (pa) se jako hledané místo nevybírá. Pohlednice ve výsledku: krátké údaje podle druhu (postcardFacts), vlajka a znak.
// Data: data/hadej-kde.json (scripts/build-hadej.mjs, pole pro pravidla a pohlednici scripts/build-hadej-kde-v2.mjs), nápovědy
// se skládají tady z čísel v datech. Testy: tests/hadej-kde.test.js, tests/hadej-kde-v2.test.js.
// Popis: docs/sovicka/66-hadej.md a docs/sovicka/75-hadej-kde-pohlednice.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./hadej.js') : root.MudrlantHadej);
    if (isNode) module.exports = api;
    else root.MudrlantHadejKde = api;
})(typeof self !== 'undefined' ? self : this, (core, H) => {
    'use strict';

    const KEY = 'mudrlant.hadej-kde';
    const DATA_URL = 'data/hadej-kde.json';
    // Obrázek hry (icons/topics/hadej-kde.webp, docs/obrazky/84-hadej.md)
    const ART = 'hadej-kde';
    const START_HINTS = 2;
    const DIRECTION_FROM = 3;
    const BONUS_GUESSES = 3;
    const PRAGUE = { la: 50.088, lo: 14.421 };
    // Pravidla od hádanky 22. 12. 2026 (přání hráče 21. 12. 2026): celek je nalezení, město s místem, méně než 1 km, součást
    // známějšího celku není hledané místo. Hádanky dne do 21. 12. 2026 se hodnotí po staru (uložené zápisy se přehrají stejně).
    const RULES_V2_FROM = '2026-12-22';
    // Jméno města v poli c (stavby) patří městu z dat se stejným jménem nejvýš tak daleko (Richmond u Londýna není Richmond v USA)
    const CITY_NAME_KM = 50;

    const KINDS = {
        stat: { label: 'stát' }, mesto: { label: 'město' }, hora: { label: 'hora' }, jezero: { label: 'jezero' },
        ostrov: { label: 'ostrov' }, priroda: { label: 'přírodní místo' }, stavba: { label: 'stavba' }
    };
    const GROUPS = [
        { id: 'mesto', title: 'Města', kinds: ['mesto'] },
        { id: 'stavba', title: 'Stavby', kinds: ['stavba'] },
        { id: 'stat', title: 'Státy', kinds: ['stat'] },
        { id: 'priroda', title: 'Příroda', kinds: ['hora', 'jezero', 'ostrov', 'priroda'] }
    ];
    const GROUP_OF_KIND = new Map(GROUPS.flatMap(group => group.kinds.map(kind => [kind, group.id])));
    // Hra dne: týden po sobě města, stavby, státy, příroda, města, stavby, příroda
    const DAILY_ROTATION = ['mesto', 'stavba', 'stat', 'priroda', 'mesto', 'stavba', 'priroda'];
    const LEVELS = {
        easy: { id: 'easy', title: 'Lehká', tiers: [1], xp: 6 },
        medium: { id: 'medium', title: 'Střední', tiers: [2], xp: 8 },
        hard: { id: 'hard', title: 'Těžká', tiers: [3], xp: 10 }
    };
    const DAILY_TIERS = [1, 2];
    const XP = { daily: 20, bonus: 10, practiceBonus: 4, giveUp: 2, cap: 60 };

    const CONTINENT_IN = { EU: 'v Evropě', AS: 'v Asii', AF: 'v Africe', NA: 'v Severní Americe', SA: 'v Jižní Americe', OC: 'v Austrálii a Oceánii', AN: 'v Antarktidě' };
    const cap = (text) => String(text).charAt(0).toUpperCase() + String(text).slice(1);
    const NBSP = '\u00a0';
    // Zaokrouhlení na dvě platné číslice: 2 103 778 → 2,1 milionu, 85 372 377 → 85 milionů, 783 562 → 780 tisíc
    const twoDigits = (value) => {
        const digits = Math.floor(Math.log10(Math.abs(value)));
        const step = 10 ** Math.max(0, digits - 1);
        return Math.round(value / step) * step;
    };
    const decimal = (value) => String(Math.round(value * 10) / 10).replace('.', ',');
    const amount = (value) => {
        const v = twoDigits(value);
        if (v >= 1e9) {
            const b = v / 1e9;
            return `${decimal(b)}${NBSP}${!Number.isInteger(b) ? 'miliardy' : b === 1 ? 'miliarda' : b <= 4 ? 'miliardy' : 'miliard'}`;
        }
        if (v >= 1e6) {
            const m = v / 1e6;
            return `${decimal(m)}${NBSP}${!Number.isInteger(m) ? 'milionu' : m === 1 ? 'milion' : m <= 4 ? 'miliony' : 'milionů'}`;
        }
        if (v >= 1e4) return `${H.num(v / 1e3)}${NBSP}tisíc`;
        return H.num(v);
    };
    const peopleText = (p) => `${amount(p)} obyvatel`;
    const areaText = (a) => `${amount(a)}${NBSP}km²`;
    const roundKm = (km) => (km < 100 ? Math.max(10, Math.round(km / 10) * 10) : km < 1000 ? Math.round(km / 50) * 50 : Math.round(km / 100) * 100);
    const kmText = (km) => `${H.num(roundKm(km))}${NBSP}km`;
    // Od 22. 12. 2026: blízké tipy přesněji (méně než 1 km, pak celé kilometry do 10 km), dál jako kmText
    const kmTextNear = (km) => (km < 1 ? `méně než 1${NBSP}km` : km < 9.5 ? `${Math.round(km)}${NBSP}km` : kmText(km));
    const distance = (a, b) => core.distanceKm(a, b);

    // Obsahuje text jméno (celá slova, bez diakritiky)?
    const mentions = (text, name) => {
        const key = core.normalizeAnswer(name);
        return key.length >= 3 && ` ${core.normalizeAnswer(text)} `.includes(` ${key} `);
    };
    const typeWord = (item) => {
        if (item.k === 'stat') return 'stát';
        if (item.k === 'mesto') return 'město';
        if (item.k === 'hora') return ['sopka', 'stratovulkán'].includes(item.ty) ? 'sopka' : item.ty === 'kopec' ? 'kopec' : 'hora';
        if (item.k === 'jezero') return item.ty === 'laguna' ? 'laguna' : 'jezero';
        if (item.k === 'ostrov') return 'ostrov';
        if (item.ty === 'Egyptské pyramidy') return 'pyramida';
        return item.ty || KINDS[item.k].label;
    };
    const kindHint = (item) => `Jsem ${typeWord(item)}.`;
    const continentHint = (item) => {
        const parts = String(item.ct || '').split('+').map(code => CONTINENT_IN[code]).filter(Boolean);
        return parts.length ? `Ležím ${parts.join(' i ')}.` : '';
    };
    // Polokoule a pásmo jen u bodových míst daleko od rovníku, poledníku a obratníků (státy a velká jezera nebo ostrovy se přeskočí)
    const margin = (item) => (item.k === 'stat' ? Infinity : ['jezero', 'ostrov'].includes(item.k) ? 2 : 0.3);
    const hemisphereHint = (item) => {
        const m = margin(item);
        const ns = Math.abs(item.la) > m ? (item.la > 0 ? 'na severní polokouli' : 'na jižní polokouli') : '';
        const ew = Math.abs(item.lo) > m && Math.abs(Math.abs(item.lo) - 180) > m ? (item.lo > 0 ? 'východně od nultého poledníku' : 'západně od nultého poledníku') : '';
        if (ns && ew) return `Ležím ${ns}, ${ew}.`;
        if (ns) return `Ležím ${ns}.`;
        return '';
    };
    const TROPIC = 23.44;
    const POLAR = 66.56;
    const zoneHint = (item) => {
        const m = item.k === 'stat' ? Infinity : margin(item) + 0.7;
        const lat = Math.abs(item.la);
        if (Math.abs(lat - TROPIC) <= m || Math.abs(lat - POLAR) <= m) return '';
        if (lat < TROPIC) return 'Ležím v tropech, mezi obratníky.';
        if (lat > POLAR) return 'Ležím za polárním kruhem.';
        return 'Ležím mezi obratníkem a polárním kruhem.';
    };
    const numberHints = (item) => {
        const list = [];
        if (item.k === 'stat') {
            if (item.p) list.push(`Mám asi ${peopleText(item.p)}.`);
            if (item.a) list.push(`Moje rozloha je asi ${areaText(item.a)}.`);
        } else if (item.k === 'mesto') {
            if (item.p) list.push(`Mám asi ${peopleText(item.p)}.`);
            if (Number.isFinite(item.e) && item.e >= 0) list.push(`Ležím ${H.num(item.e)}${NBSP}m nad mořem.`);
        } else if (item.k === 'hora') {
            if (item.e) list.push(`Můj vrchol je ${H.num(item.e)}${NBSP}m nad mořem.`);
        } else if (item.k === 'jezero') {
            if (item.a) list.push(`Moje rozloha je asi ${areaText(item.a)}.`);
            if (item.d) list.push(`Nejhlubší místo mám ${H.num(item.d)}${NBSP}m pod hladinou.`);
        } else if (item.k === 'ostrov') {
            if (item.a) list.push(`Moje rozloha je asi ${areaText(item.a)}.`);
            if (item.p) list.push(`Žije na mně asi ${peopleText(item.p)}.`);
        } else if (item.k === 'priroda') {
            if (item.h) list.push(`Měřím ${H.num(item.h)}${NBSP}m.`);
            else if (Number.isFinite(item.e) && item.e > 0) list.push(`Ležím ${H.num(item.e)}${NBSP}m nad mořem.`);
        } else if (item.k === 'stavba') {
            if (Number.isFinite(item.y)) list.push(item.y < 0 ? `Můj vznik spadá do roku ${-item.y} před naším letopočtem.` : `Můj vznik spadá do roku ${item.y}.`);
            if (item.h) list.push(`Měřím ${H.num(item.h)}${NBSP}m.`);
        }
        return list;
    };
    const pragueHint = (item) => {
        if (item.q === 'Q213' || item.co === 'Q213' && distance(PRAGUE, item) < 30) return '';
        const km = distance(PRAGUE, item);
        if (km < 30) return '';
        return `Od Prahy ležím vzdušnou čarou asi ${kmText(km)} ${H.sideOf(H.bearing(PRAGUE, item)).to}.`;
    };
    const countryHint = (item, data) => {
        if (item.k === 'stat') return item.cap ? `Moje hlavní město začíná na ${item.cap.charAt(0).toUpperCase()}.` : '';
        const country = item.co && data.byQ.get(item.co);
        return country ? `Ležím ve státě ${country.n}.` : '';
    };
    const nearHint = (item, data) => {
        if (item.k === 'stat') return '';
        if (item.k === 'stavba' && item.c && item.c !== item.n && data.cityNames.has(item.c)) return `Stojím ve městě ${item.c}.`;
        let best = null;
        for (const city of data.cities) {
            if (city.q === item.q || mentions(city.n, item.n) || mentions(item.n, city.n)) continue;
            const km = distance(item, city);
            if (!best || km < best.km) best = { city, km };
        }
        if (!best || best.km > 500) return '';
        const prefix = item.k === 'mesto' ? 'Nejbližší známé město je' : 'Nejblíž mám město';
        return best.km < 10 ? `${prefix} ${best.city.n}, jsem kousek od něj.` : `${prefix} ${best.city.n}, asi ${kmText(best.km)} daleko.`;
    };
    const letterHint = (item) => {
        const text = String(item.n || '');
        if (!/^\p{L}/u.test(text)) return '';
        return `Moje jméno začíná na ${/^ch/i.test(text) ? 'Ch' : text.charAt(0).toLocaleUpperCase('cs')}.`;
    };
    const wordsHint = (item) => {
        const parts = String(item.n || '').trim().split(/\s+/);
        if (!parts.every(part => /^\p{L}+$/u.test(part))) return '';
        return `Moje jméno má ${H.plural(parts.length, 'slovo', 'slova', 'slov')}.`;
    };
    // Nápovědy od obecných ke konkrétním. Nápověda, ve které by bylo jméno místa (Dillí a Nové Dillí), vypadne.
    // Od hádanky 23. 12. 2026 (ve volné hře hned, přání hráče 22. 12. 2026) je kontinent až po polokouli, pásmu, prvním čísle
    // a vzdálenosti od Prahy:
    // na začátku je jen druh a polokoule, a polokoule po kontinentu (Asie) už nic neřekla. Hádanky dne do 22. 12. 2026 a jejich
    // archiv mají pořadí jako tehdy (stejné nápovědy pro pořadí dne).
    const HINTS_V3_FROM = '2026-12-23';
    const hintsV3 = (mode, day) => mode !== 'daily' || String(day) >= HINTS_V3_FROM;
    const hintsFor = (item, data, late = true) => {
        const numbers = numberHints(item);
        const place = late
            ? [hemisphereHint(item), zoneHint(item), numbers[0] || '', pragueHint(item), continentHint(item)]
            : [continentHint(item), hemisphereHint(item), zoneHint(item), numbers[0] || '', pragueHint(item)];
        return [
            kindHint(item), ...place,
            numbers[1] || '', countryHint(item, data), nearHint(item, data), letterHint(item), wordsHint(item)
        ].filter(hint => hint && !mentions(hint, item.n));
    };

    // --- Data ---
    const prepare = (raw) => {
        const rows = (raw && Array.isArray(raw.items) ? raw.items : []).filter(row => row && /^Q\d+$/.test(row.q) && KINDS[row.k] && Number.isFinite(row.la) && Number.isFinite(row.lo));
        // Město, ve kterém místo leží: ci z dat (Wikidata), jinak město z dat se jménem z pole c nejvýš CITY_NAME_KM daleko
        const namesakes = new Map();
        const cityQs = new Set();
        for (const row of rows) if (row.k === 'mesto') { namesakes.set(row.n, [...(namesakes.get(row.n) || []), row]); cityQs.add(row.q); }
        const cityQOf = (row) => {
            if (row.k === 'mesto' || row.k === 'stat') return '';
            if (cityQs.has(row.ci)) return row.ci;
            let best = null;
            for (const city of namesakes.get(row.c) || []) {
                const km = distance(row, city);
                if (km <= CITY_NAME_KM && (!best || km < best.km)) best = { q: city.q, km };
            }
            return best ? best.q : '';
        };
        const items = rows.map(row => ({ ...row, group: GROUP_OF_KIND.get(row.k), cityQ: cityQOf(row) }));
        const byQ = new Map(items.map(item => [item.q, item]));
        const cities = items.filter(item => item.k === 'mesto' && (item.t === 1 || item.t === 2));
        const cityNames = new Set(cities.map(city => city.n));
        const labelOf = (item) => {
            const country = item.co && byQ.get(item.co);
            return country && item.k !== 'stat' ? `${typeWord(item)}, ${country.n}` : typeWord(item);
        };
        const index = H.buildIndex(items.map(item => ({ q: item.q, n: item.n, label: labelOf(item), rank: item.t || 4 })));
        return { items, byQ, cities, cityNames, index };
    };

    const dailyGroupId = (day) => DAILY_ROTATION[H.rotationIndex(day, DAILY_ROTATION.length)];
    const dailySeed = (day) => `hadej-kde|${day}`;
    const newRound = ({ item, mode, day = '', level = 'medium', seed, data }) => ({
        mode, day, level, seed, item, hints: hintsFor(item, data, hintsV3(mode, day)), log: [], points: 0, wrong: 0, done: false, won: false, gaveUp: false, ms: 0
    });
    // Součást známějšího celku (pa: kaple v katedrále) od hádanky 22. 12. 2026 hledaným místem není, dřívější hádanky dne zůstanou
    const dailyPool = (data, day) => data.items.filter(item => item.group === dailyGroupId(day) && DAILY_TIERS.includes(item.t) && !(item.pa && day >= RULES_V2_FROM))
        .sort((a, b) => a.q.localeCompare(b.q));
    const dailyRound = (data, day) => {
        const item = H.pickSeeded(dailyPool(data, day), dailySeed(day));
        return item ? newRound({ item, mode: 'daily', day, seed: dailySeed(day), data }) : null;
    };
    const practiceRound = (data, levelId, seed, avoid = []) => {
        const level = LEVELS[levelId] || LEVELS.medium;
        const rng = core.createSeededRandom(`hadej-kde|${seed}`);
        const playable = (item) => level.tiers.includes(item.t) && !item.pa;
        const groups = GROUPS.filter(group => data.items.some(item => item.group === group.id && playable(item)));
        if (!groups.length) return null;
        const group = groups[Math.floor(rng() * groups.length)];
        const pool = data.items.filter(item => item.group === group.id && playable(item)).sort((a, b) => a.q.localeCompare(b.q));
        const item = H.pickSeeded(pool, `${seed}|${group.id}`, avoid);
        return item ? newRound({ item, mode: 'practice', level: level.id, seed, data }) : null;
    };

    // Pravidla od 22. 12. 2026 platí ve volné hře a v archivu vždy (nová hra), u hádanky dne od RULES_V2_FROM
    const rulesV2 = (round) => Boolean(round) && (round.mode !== 'daily' || Boolean(round.archive) || String(round.day) >= RULES_V2_FROM);
    // Je místo součástí celku (in z dat: kaple → katedrála → Pražský hrad)?
    const partOf = (item, whole) => Boolean(item && whole && Array.isArray(item.in) && item.in.includes(whole.q));
    // Nalezeno: hledané místo, od 22. 12. 2026 i celek, jehož je součástí
    const isFound = (round, guessItem) => Boolean(guessItem) && (guessItem.q === round.item.q || (rulesV2(round) && partOf(round.item, guessItem)));
    const distanceText = (round, km) => (rulesV2(round) ? kmTextNear(km) : kmText(km));
    // Vyhodnocení tipu: vzdálenost, od třetího špatného tipu směr, stát kolem místa a místo ve státě; od 22. 12. 2026 i město kolem
    // místa (bez vzdálenosti), místo v hledaném městě nebo celku a blízký tip (méně než 1 km)
    const feedback = (round, guessItem, wrongIndex) => {
        const secret = round.item;
        if (isFound(round, guessItem)) return { right: true };
        const v2 = rulesV2(round);
        const km = distance(guessItem, secret);
        const result = { right: false, km, kmText: distanceText(round, km) };
        if (guessItem.k === 'stat' && secret.co === guessItem.q) result.inside = 'stat';
        else if (secret.k === 'stat' && guessItem.co === secret.q) result.inside = 'misto';
        else if (v2 && guessItem.k === 'mesto' && secret.cityQ === guessItem.q) result.inside = 'mesto';
        else if (v2 && ((secret.k === 'mesto' && guessItem.cityQ === secret.q) || partOf(guessItem, secret))) result.inside = 'misto';
        else if (v2 && km < 1) result.near = true;
        if (wrongIndex >= DIRECTION_FROM && km >= 1 && result.inside !== 'stat') {
            const degrees = H.bearing(guessItem, secret);
            result.degrees = Math.round(degrees);
            result.side = H.sideOf(degrees);
        }
        return result;
    };
    const step = (round, entry, data) => {
        if (round.done || !Array.isArray(entry)) return round;
        if (entry[0] === 'g') {
            const q = entry[1];
            const guessItem = data && data.byQ.get(q);
            if (!guessItem || round.log.some(e => e[0] === 'g' && e[1] === q)) return round;
            const log = [...round.log, ['g', q]];
            if (isFound(round, guessItem)) return { ...round, log, points: round.points + 1, done: true, won: true };
            return { ...round, log, points: round.points + 1, wrong: round.wrong + 1 };
        }
        // Napsaný tip mimo data hry: vždy špatný tip, přidá nápovědu (stejný text podruhé bez ohledu na velikost písmen a diakritiku nic nestojí)
        if (entry[0] === 't') {
            const parsed = H.parseTextEntry(entry);
            if (!parsed || H.textKeys(round.log).has(H.guessTextKey(parsed[1]))) return round;
            return { ...round, log: [...round.log, parsed], points: round.points + 1, wrong: round.wrong + 1 };
        }
        if (entry[0] === 'x') return { ...round, log: [...round.log, ['x']], done: true, won: false, gaveUp: true };
        return round;
    };
    const guess = (round, q, data) => step(round, ['g', q], data);
    const guessText = (round, text) => step(round, ['t', text]);
    const giveUp = (round) => step(round, ['x']);
    const replay = (round, log, data) => (Array.isArray(log) ? log.reduce((r, entry) => step(r, entry, data), round) : round);
    const setTime = (round, ms) => ({ ...round, ms: Math.max(0, Math.round(Number(ms) || 0)) });
    const shownHints = (round) => (round.done ? round.hints.length : Math.min(round.hints.length, START_HINTS + round.wrong));
    // Tipy pro obrazovku: jméno, popisek a vyhodnocení. Napsaný tip mimo data hry je špatný tip bez vzdálenosti a směru (typed),
    // ve vyhodnocení se počítá mezi špatné tipy (směr od třetího špatného tipu)
    const guesses = (round, data) => {
        let wrong = 0;
        return round.log.filter(entry => entry[0] === 'g' || entry[0] === 't').map(([type, value]) => {
            if (type === 't') { wrong++; return { q: '', name: value, right: false, typed: true }; }
            const item = data.byQ.get(value);
            if (!item) return null;
            const right = isFound(round, item);
            if (!right) wrong++;
            return { q: value, name: item.n, ...feedback(round, item, wrong) };
        }).filter(Boolean);
    };

    const parseLog = (list) => (Array.isArray(list) ? list.slice(0, 400).map(entry => {
        if (!Array.isArray(entry)) return null;
        if (entry[0] === 'x') return ['x'];
        if (entry[0] === 'g' && /^Q\d{1,10}$/.test(entry[1])) return ['g', entry[1]];
        return H.parseTextEntry(entry);
    }).filter(Boolean) : []);
    const store = H.make({
        key: KEY, dailyName: 'hádanku dne', levels: LEVELS, xp: XP, parseLog, bonusLabel: `za uhodnutí do ${BONUS_GUESSES} tipů`,
        isBonus: (points) => points <= BONUS_GUESSES
    });
    const resumeRound = (state, data, today) => {
        const play = state.play;
        if (!play || (play.mode === 'daily' && play.day !== today)) return null;
        const round = play.mode === 'daily' ? dailyRound(data, today) : (() => {
            const item = data.byQ.get(play.q);
            return item ? newRound({ item, mode: 'practice', level: play.level, seed: play.seed, data }) : null;
        })();
        if (!store.playFits(play, round)) return null;
        return { ...replay(round, play.log, data), ms: play.ms };
    };
    const doneRound = (entry, data, day) => {
        const round = dailyRound(data, day);
        if (!entry || !round || entry.q !== round.item.q) return null;
        const done = replay(round, entry.log, data);
        return done.done ? { ...done, ms: entry.ms } : { ...done, done: true, won: entry.won, gaveUp: !entry.won, ms: entry.ms };
    };
    const rankValue = (round) => H.rankValue(round.points, round.ms, round.won);
    const rankVariant = (round) => round.item.q;
    const guessesText = (n) => H.plural(n, 'tip', 'tipy', 'tipů');
    // Tip, kterým hra skončila nalezením (u celku jiný než hledané místo: katedrála u kaple v ní)
    const winningGuess = (round, data) => {
        if (!round.won || !data) return null;
        const last = [...round.log].reverse().find(entry => entry[0] === 'g');
        return last ? data.byQ.get(last[1]) || null : null;
    };

    // --- Pohlednice ve výsledku: 2 až 4 krátké údaje podle druhu (hodnota a popisek), čísla česky s mezerou po tisících ---
    const CONTINENT_NAME = { EU: 'Evropa', AS: 'Asie', AF: 'Afrika', NA: 'Severní Amerika', SA: 'Jižní Amerika', OC: 'Austrálie a Oceánie', AN: 'Antarktida' };
    const MINUS = '\u2212';
    const yearText = (y) => (y < 0 ? `${-y}${NBSP}př.${NBSP}n.${NBSP}l.` : String(y));
    const metres = (m) => `${m < 0 ? MINUS : ''}${H.num(Math.abs(m))}${NBSP}m`;
    const aboveSea = (m) => `${metres(m)}${NBSP}n.${NBSP}m.`;
    const areaValue = (a) => `${a < 1 ? String(Math.round(a * 100) / 100).replace('.', ',') : a < 10 ? decimal(a) : H.num(a)}${NBSP}km²`;
    const has = (value) => Number.isFinite(value) && value > 0;
    const postcardFacts = (item, data) => {
        const list = [];
        const add = (value, label) => { if (value !== '' && value !== undefined && value !== null) list.push({ value: String(value), label }); };
        const city = item.cityQ && data && data.byQ.get(item.cityQ);
        if (item.k === 'stat') {
            if (item.cap) add(item.cap, 'hlavní město');
            if (has(item.p)) add(H.num(item.p), 'obyvatel');
            if (has(item.a)) add(areaValue(item.a), 'rozloha');
        } else if (item.k === 'mesto') {
            if (has(item.p)) add(H.num(item.p), 'obyvatel');
            if (Number.isFinite(item.e)) add(aboveSea(item.e), 'nadmořská výška');
            if (Number.isFinite(item.y) && item.y !== 0) add(yearText(item.y), item.yz ? 'první zmínka' : 'založení');
        } else if (item.k === 'stavba') {
            if (Number.isFinite(item.y) && item.y !== 0) add(yearText(item.y), 'rok vzniku');
            if (has(item.h)) add(metres(item.h), 'výška');
            // Jen město z dat (pole c někdy nese kraj nebo stát: Yorkshire, Kalifornie)
            if (city) add(city.n, 'město');
        } else if (item.k === 'hora') {
            if (has(item.e)) add(aboveSea(item.e), 'výška');
        } else if (item.k === 'jezero') {
            if (has(item.a) && item.a >= 0.01) add(areaValue(item.a), 'rozloha');
            if (has(item.d)) add(metres(item.d), 'největší hloubka');
        } else if (item.k === 'ostrov') {
            if (has(item.a) && item.a >= 0.01) add(areaValue(item.a), 'rozloha');
            if (has(item.p)) add(H.num(item.p), 'obyvatel');
        } else if (item.k === 'priroda') {
            if (has(item.h)) add(metres(item.h), 'výška');
            else if (Number.isFinite(item.e) && item.e > 0) add(aboveSea(item.e), 'nadmořská výška');
        }
        // Málo údajů: druh stavby nebo přírodního místa, pak světadíl
        if (list.length < 2 && ['stavba', 'priroda'].includes(item.k) && item.ty) add(typeWord(item), item.k === 'stavba' ? 'druh stavby' : 'druh');
        const continents = String(item.ct || '').split('+').map(code => CONTINENT_NAME[code]).filter(Boolean);
        if (list.length < 2 && continents.length) add(continents.join(' i '), continents.length > 1 ? 'světadíly' : 'světadíl');
        return list.slice(0, 4);
    };
    // Znak města nebo státu (z: dva znaky hashe cesty na Commons a jméno souboru, z Wikidat P94)
    const armsOf = (item) => (item && typeof item.z === 'string' && /^[0-9a-f]{2}./.test(item.z) ? { file: item.z.slice(2), hash: item.z.slice(0, 2) } : null);
    // Stát, ve kterém místo leží (u státu on sám): vlajka podle jména státu (look-flags.js)
    const countryOf = (item, data) => (item && item.co && data ? data.byQ.get(item.co) || null : null);

    const resultTitle = (round) => (!round.won ? 'Tentokrát nenalezeno' : round.points === 1 ? 'Trefa na první pokus' : round.points <= BONUS_GUESSES ? 'Skvělý cestovatelský čich' : 'Nalezeno');

    const homeView = (state, day) => {
        const done = store.dailyDone(state, day);
        const streak = store.dailyStreak(state, day);
        const series = streak > 1 ? `, série ${streak} dní` : '';
        if (done) {
            const text = done.won ? `Nalezeno na ${guessesText(done.points)}` : 'Nenalezeno';
            return { status: 'done', text, short: done.won ? guessesText(done.points) : 'Nenalezeno', cta: 'Ukázat', label: `Hádej, kde jsem: hotovo, ${text}${series}. Ukázat výsledek` };
        }
        const play = state.play && state.play.mode === 'daily' && state.play.day === day ? state.play : null;
        if (play) {
            const tips = play.log.filter(entry => entry[0] === 'g' || entry[0] === 't').length;
            return { status: 'progress', text: `Rozehráno · ${guessesText(tips)}`, short: 'Rozehráno', cta: 'Hrát dál', label: `Hádej, kde jsem: rozehráno, zatím ${guessesText(tips)}. Hrát dál` };
        }
        return { status: 'new', text: 'Najdi, kam Mudrlant odcestoval', short: 'Cestovatel', cta: 'Hrát', label: `Hádej, kde jsem: podle nápověd najdi místo, kde je Mudrlant, stejné pro všechny${series}. Hrát` };
    };

    return {
        KEY, DATA_URL, ART, START_HINTS, DIRECTION_FROM, BONUS_GUESSES, PRAGUE, KINDS, GROUPS, DAILY_ROTATION, LEVELS, DAILY_TIERS, XP,
        RULES_V2_FROM, CITY_NAME_KM, rulesV2, partOf, isFound, distanceText, kmTextNear, winningGuess, postcardFacts, armsOf, countryOf,
        amount, kmText, roundKm, typeWord, hintsFor, HINTS_V3_FROM, prepare, dailyGroupId, dailySeed, dailyPool, dailyRound, practiceRound, feedback,
        step, guess, guessText, giveUp, replay, setTime, shownHints, guesses, parseLog, resumeRound, doneRound, rankValue, rankVariant, guessesText,
        resultTitle, homeView, suggest: H.suggest, resolve: H.resolve, ...store
    };
});
