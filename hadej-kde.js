// Hádej, kde jsem: Mudrlant (cestovatel s mapou a batohem) je na místě z dat aplikace (stát, město, hora, jezero, ostrov, přírodní
// místo nebo stavba s polohou). Hádá se jen podle slovních nápověd, od obecných ke konkrétním: na začátku jsou dvě, po každém
// špatném tipu přibude další. Tip se píše s našeptávačem nad známými místy. Po špatném tipu se ukáže vzdálenost, od třetího špatného
// tipu i směr (strana světa a střelka kompasu). Napsaný tip, který v datech hry není, je špatný tip bez vzdálenosti a směru (v zápisu
// ['t', text]). Body = počet tipů včetně správného, méně vyhrává, při shodě rychlejší čas. Bez limitu, jen Vzdát.
// Data: data/hadej-kde.json (scripts/build-hadej.mjs), nápovědy se skládají tady z čísel v datech.
// Testy: tests/hadej-kde.test.js. Popis: docs/sovicka/66-hadej.md.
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
    const hintsFor = (item, data) => {
        const numbers = numberHints(item);
        return [
            kindHint(item), continentHint(item), hemisphereHint(item), zoneHint(item), numbers[0] || '', pragueHint(item),
            numbers[1] || '', countryHint(item, data), nearHint(item, data), letterHint(item), wordsHint(item)
        ].filter(hint => hint && !mentions(hint, item.n));
    };

    // --- Data ---
    const prepare = (raw) => {
        const items = (raw && Array.isArray(raw.items) ? raw.items : []).filter(row => row && /^Q\d+$/.test(row.q) && KINDS[row.k] && Number.isFinite(row.la) && Number.isFinite(row.lo))
            .map(row => ({ ...row, group: GROUP_OF_KIND.get(row.k) }));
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
        mode, day, level, seed, item, hints: hintsFor(item, data), log: [], points: 0, wrong: 0, done: false, won: false, gaveUp: false, ms: 0
    });
    const dailyPool = (data, day) => data.items.filter(item => item.group === dailyGroupId(day) && DAILY_TIERS.includes(item.t)).sort((a, b) => a.q.localeCompare(b.q));
    const dailyRound = (data, day) => {
        const item = H.pickSeeded(dailyPool(data, day), dailySeed(day));
        return item ? newRound({ item, mode: 'daily', day, seed: dailySeed(day), data }) : null;
    };
    const practiceRound = (data, levelId, seed, avoid = []) => {
        const level = LEVELS[levelId] || LEVELS.medium;
        const rng = core.createSeededRandom(`hadej-kde|${seed}`);
        const groups = GROUPS.filter(group => data.items.some(item => item.group === group.id && level.tiers.includes(item.t)));
        if (!groups.length) return null;
        const group = groups[Math.floor(rng() * groups.length)];
        const pool = data.items.filter(item => item.group === group.id && level.tiers.includes(item.t)).sort((a, b) => a.q.localeCompare(b.q));
        const item = H.pickSeeded(pool, `${seed}|${group.id}`, avoid);
        return item ? newRound({ item, mode: 'practice', level: level.id, seed, data }) : null;
    };

    // Vyhodnocení tipu: vzdálenost, od třetího špatného tipu směr, stát kolem místa a místo ve státě
    const feedback = (round, guessItem, wrongIndex) => {
        const secret = round.item;
        if (guessItem.q === secret.q) return { right: true };
        const km = distance(guessItem, secret);
        const result = { right: false, km, kmText: kmText(km) };
        if (guessItem.k === 'stat' && secret.co === guessItem.q) result.inside = 'stat';
        else if (secret.k === 'stat' && guessItem.co === secret.q) result.inside = 'misto';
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
            if (q === round.item.q) return { ...round, log, points: round.points + 1, done: true, won: true };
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
            const right = value === round.item.q;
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
        amount, kmText, roundKm, typeWord, hintsFor, prepare, dailyGroupId, dailySeed, dailyPool, dailyRound, practiceRound, feedback,
        step, guess, guessText, giveUp, replay, setTime, shownHints, guesses, parseLog, resumeRound, doneRound, rankValue, rankVariant, guessesText,
        resultTitle, homeView, suggest: H.suggest, resolve: H.resolve, ...store
    };
});
