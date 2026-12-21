// Hádej, co jsem: Mudrlant (detektiv s lupou) si myslí věc z dat aplikace (osobnost, zvíře, stát, město, hora, stavba, film, kniha,
// obraz, jídlo, chemický prvek). Hráč se ptá z nabídky otázek, odpovědi jsou slovo nebo ano a ne. Na začátku je okruh skrytý a nabízejí
// se jen obecné otázky. Otázka Co jsi zač? (stojí bod jako každá jiná) prozradí druh a odemkne otázky k němu. Tip se píše s našeptávačem
// nad známými věcmi, špatný tip stojí bod. Body = otázky + špatné tipy, méně vyhrává, při shodě rychlejší čas. Bez limitu, jen Vzdát.
// Odpovědi spočítal předem skript scripts/build-hadej.mjs do data/hadej-co.json (jen z dat témat a z Wikidat, bez odhadů): u věci
// je jen otázka, na kterou data znají jednoznačnou odpověď, a do hry se dostane jen věc, která má odpověď na všechny povinné otázky
// (obecné a povinné svého druhu). Test spolehlivosti: tests/hadej-co.test.js. Popis: docs/sovicka/66-hadej.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./hadej.js') : root.MudrlantHadej);
    if (isNode) module.exports = api;
    else root.MudrlantHadejCo = api;
})(typeof self !== 'undefined' ? self : this, (core, H) => {
    'use strict';

    const KEY = 'mudrlant.hadej-co';
    const DATA_URL = 'data/hadej-co.json';
    // Obrázek hry (icons/topics/hadej-co.webp, docs/obrazky/84-hadej.md)
    const ART = 'hadej-co';

    // --- Odpovědi: surová hodnota z dat → věta ---
    const YES = 'Ano.';
    const NO = 'Ne.';
    const UNSURE = 'To se u mě nedá jednoznačně říct.';
    const yesNo = (value) => (value === 1 ? YES : value === 0 ? NO : value === '-' ? UNSURE : '');
    const cap = (text) => String(text).charAt(0).toUpperCase() + String(text).slice(1);
    const CONTINENT_IN = { EU: 'v Evropě', AS: 'v Asii', AF: 'v Africe', NA: 'v Severní Americe', SA: 'v Jižní Americe', OC: 'v Austrálii a Oceánii', AN: 'v Antarktidě' };
    const CONTINENT_FROM = { EU: 'z Evropy', AS: 'z Asie', AF: 'z Afriky', NA: 'ze Severní Ameriky', SA: 'z Jižní Ameriky', OC: 'z Austrálie a Oceánie', AN: 'z Antarktidy' };
    const continents = (value, forms, joiner) => String(value || '').split('+').map(code => forms[code]).filter(Boolean);
    const inContinent = (value) => { const parts = continents(value, CONTINENT_IN); return parts.length ? `${cap(parts.join(' i '))}.` : ''; };
    const fromContinent = (value) => { const parts = continents(value, CONTINENT_FROM); return parts.length ? `${cap(parts.join(' i '))}.` : ''; };
    // Století: 18 = 18. století, −4 = 4. století před naším letopočtem. Předložka podle výslovnosti (ve 2., v 5., ve 12.)
    const VE = new Set([2, 3, 4, 12, 13, 14, 20, 21, 22, 23, 24]);
    const ZE = new Set([2, 3, 4, 7, 17]);
    const centuryText = (value, from) => {
        const n = Math.abs(Number(value));
        if (!Number.isInteger(n) || n < 1) return '';
        const prep = from ? (ZE.has(n) ? 'Ze' : 'Z') : (VE.has(n) ? 'Ve' : 'V');
        return `${prep} ${n}. století${value < 0 ? ' před naším letopočtem' : ''}.`;
    };
    const decadeText = (year) => {
        const start = Math.floor(Number(year) / 10) * 10;
        return Number.isFinite(start) ? `Z let ${start} až ${start + 9}.` : '';
    };
    const MILK = { 'kravské mléko': 'Z kravského mléka.', 'ovčí mléko': 'Z ovčího mléka.', 'kozí mléko': 'Z kozího mléka.', 'buvolí mléko': 'Z buvolího mléka.' };
    const PHASE = { plyn: 'Jsem plyn.', kapalina: 'Jsem kapalina.', pevna: 'Jsem pevná látka.' };
    const words = (n) => `Mé jméno má ${H.plural(n, 'slovo', 'slova', 'slov')}.`;

    // Otázky: text, formát odpovědi a krátký popisek do zápisu. Obecné (GENERAL) jsou u každé věci, ostatní podle druhu.
    const QUESTIONS = {
        zaco: { text: 'Co jsi zač?' },
        clovek: { text: 'Jsi člověk?', fmt: yesNo },
        zvire: { text: 'Jsi zvíře?', fmt: yesNo },
        mapa: { text: 'Máš na mapě své pevné místo?', fmt: yesNo },
        stavba: { text: 'Jsi stavba?', fmt: yesNo },
        dilo: { text: 'Jsi film, seriál, kniha nebo obraz?', fmt: yesNo },
        jidlo: { text: 'Jsi jídlo nebo pití?', fmt: yesNo },
        dnes: { text: 'Žiješ, nebo existuješ ještě dnes?', fmt: (v) => (v === 'ruina' ? 'Ano, ale jen jako zřícenina.' : yesNo(v)) },
        stari: { text: 'Pocházíš z doby před rokem 1900?', fmt: (v) => (v === 'n1' ? 'Ano, rok mého narození je před rokem 1900.' : v === 'n0' ? 'Ne, rok mého narození je 1900 nebo pozdější.' : yesNo(v)) },
        evropa: { text: 'Pocházíš z Evropy?', fmt: (v) => (v === 'cast' ? 'Zčásti, ležím v Evropě i mimo ni.' : yesNo(v)) },
        pismeno: { text: 'Na jaké písmeno začíná tvé jméno?', fmt: (v) => `Na písmeno ${v}.` },
        slova: { text: 'Kolik slov má tvé jméno?', fmt: words },
        // Osobnosti
        zena: { text: 'Jsi žena?', fmt: yesNo },
        odkud: { text: 'Ze kterého kontinentu pocházíš?', fmt: fromContinent },
        rodiste: { text: 'Ve kterém dnešním státě leží tvé rodiště?', fmt: (v) => `V dnešním státě ${v}.` },
        stoleti: { text: 'Ve kterém století je tvůj rok narození?', fmt: (v) => centuryText(v, false) },
        nobel: { text: 'Máš Nobelovu cenu?', fmt: yesNo },
        oscar: { text: 'Máš Oscara za herecký nebo režijní výkon?', fmt: yesNo },
        sport: { text: 'Jaký je tvůj sport?', fmt: (v) => `${cap(v)}.` },
        // Zvířata
        rad: { text: 'Do kterého řádu patříš?', fmt: (v) => `Do řádu ${v}.` },
        celed: { text: 'Do které čeledi patříš?', fmt: (v) => `Do čeledi ${v}.` },
        velky: { text: 'Jsi větší než člověk?', fmt: yesNo },
        ohrozeny: { text: 'Jsi ohrožený druh?', fmt: yesNo },
        // Místa a stavby
        kontinent: { text: 'Na kterém kontinentu ležíš?', fmt: inContinent },
        stat: { text: 'Ve kterém státě ležíš?', fmt: (v) => `Ve státě ${v}.` },
        more: { text: 'Máš přístup k moři?', fmt: yesNo },
        obyv10: { text: 'Máš víc než 10 milionů obyvatel?', fmt: yesNo },
        vetsiCesko: { text: 'Máš větší rozlohu než Česko?', fmt: yesNo },
        hlavniPismeno: { text: 'Na jaké písmeno začíná tvé hlavní město?', fmt: (v) => `Na písmeno ${v}.` },
        jazyk: { text: 'Jaký je tvůj úřední jazyk?', fmt: (v) => `${cap(v)}.` },
        hlavni: { text: 'Jsi hlavní město svého státu?', fmt: yesNo },
        milion: { text: 'Máš víc než milion obyvatel?', fmt: yesNo },
        vyska4: { text: 'Jsi vyšší než 4 000 metrů?', fmt: yesNo },
        hloubka: { text: 'Jsi hlubší než 100 metrů?', fmt: yesNo },
        mesto: { text: 'Ve kterém městě stojíš?', fmt: (v) => `Ve městě ${v}.` },
        vyska100: { text: 'Jsi vyšší než 100 metrů?', fmt: yesNo },
        // Díla
        desetileti: { text: 'Ze kterého desetiletí pocházíš?', fmt: decadeText },
        zeme: { text: 'Ze které země pocházíš?', fmt: (v) => `Moje země: ${v}.` },
        delka: { text: 'Trváš déle než dvě hodiny?', fmt: yesNo },
        oscarFilm: { text: 'Máš Oscara za nejlepší film?', fmt: yesNo },
        stoletiDila: { text: 'Ze kterého století pocházíš?', fmt: (v) => centuryText(v, true) },
        jazykDila: { text: 'Jaký je tvůj původní jazyk?', fmt: (v) => `${cap(v)}.` },
        sbirka: { text: 'Kde tě můžu vidět?', fmt: (v) => `Ve sbírce ${v}.` },
        technika: { text: 'Jakou technikou tě namalovali?', fmt: (v) => `${cap(v)}.` },
        // Jídlo a prvky
        mleko: { text: 'Z jakého mléka tě vyrábějí?', fmt: (v) => MILK[v] || '' },
        skupenstvi: { text: 'Jaké máš skupenství při pokojové teplotě?', fmt: (v) => PHASE[v] || '' },
        kov: { text: 'Jsi kov?', fmt: yesNo },
        z20: { text: 'Je tvé protonové číslo větší než 20?', fmt: yesNo },
        znacka: { text: 'Na jaké písmeno začíná tvá chemická značka?', fmt: (v) => `Na písmeno ${v}.` }
    };
    // Obecné otázky: povinné u každé věci (pismeno a slova jen když jméno začíná písmenem a má jen písmena)
    const GENERAL = ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'jidlo', 'dnes', 'stari', 'evropa', 'pismeno', 'slova'];
    const GENERAL_REQUIRED = ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'jidlo', 'dnes', 'stari', 'evropa'];

    // Druhy: popisek po otázce Co jsi zač? (Jsem …), skupina hry dne, otázky druhu a z nich povinné
    const PERSON = ['zena', 'odkud', 'rodiste', 'stoleti', 'nobel'];
    const PERSON_REQ = ['zena', 'odkud'];
    const ANIMAL = ['rad', 'celed', 'velky', 'ohrozeny'];
    const BUILDING = ['stat', 'kontinent', 'mesto', 'vyska100'];
    const BUILDING_REQ = ['stat', 'kontinent'];
    const person = (label, extra = [], req = []) => ({ label, group: 'osobnost', qs: [...PERSON, ...extra], req: [...PERSON_REQ, ...req] });
    const animal = (label) => ({ label, group: 'zvire', qs: ANIMAL, req: [] });
    const building = (label) => ({ label, group: 'stavba', qs: BUILDING, req: BUILDING_REQ });
    const food = (label, extra = []) => ({ label, group: 'jidlo', qs: ['zeme', ...extra], req: [] });
    const KINDS = {
        panovnik: person('osobnost z dějin, vládce nebo vládkyně'),
        statnik: person('osobnost z politiky'),
        dejiny: person('osobnost z dějin'),
        herec: person('osobnost z filmu, herec nebo herečka', ['oscar'], ['oscar']),
        reziser: person('osobnost z filmu, režisér nebo režisérka', ['oscar'], ['oscar']),
        skladatel: person('osobnost z hudby, skladatel nebo skladatelka'),
        hudebnik: person('osobnost z hudby, zpěv nebo hra na nástroj'),
        spisovatel: person('osobnost z literatury'),
        filozof: person('osobnost z filozofie'),
        fyzik: person('osobnost z fyziky'),
        astronom: person('osobnost z astronomie'),
        chemik: person('osobnost z chemie'),
        sportovec: person('osobnost ze sportu', ['sport'], ['sport']),
        umelec: person('osobnost z výtvarného umění'),
        vynalezce: person('osobnost z techniky a vynálezů'),
        savec: animal('zvíře, savec'),
        ptak: animal('zvíře, pták'),
        plaz: animal('zvíře, plaz'),
        obojzivelnik: animal('zvíře, obojživelník'),
        ryba: animal('zvíře, ryba'),
        hmyz: animal('zvíře, hmyz'),
        pravek: { label: 'pravěké zvíře', group: 'zvire', qs: ['velky'], req: ['velky'] },
        stat: { label: 'stát', group: 'zeme', qs: ['kontinent', 'more', 'obyv10', 'vetsiCesko', 'hlavniPismeno', 'jazyk'], req: ['kontinent', 'more'] },
        mesto: { label: 'město', group: 'zeme', qs: ['stat', 'kontinent', 'hlavni', 'milion'], req: ['stat', 'kontinent', 'hlavni'] },
        hora: { label: 'hora', group: 'priroda', qs: ['kontinent', 'stat', 'vyska4'], req: ['kontinent'] },
        jezero: { label: 'jezero', group: 'priroda', qs: ['kontinent', 'stat', 'hloubka'], req: ['kontinent'] },
        ostrov: { label: 'ostrov', group: 'priroda', qs: ['kontinent', 'stat', 'milion'], req: ['kontinent'] },
        prvek: { label: 'chemický prvek', group: 'priroda', qs: ['skupenstvi', 'kov', 'z20', 'znacka'], req: ['skupenstvi', 'z20', 'znacka'] },
        most: building('most'),
        hrad: building('hrad nebo zámek'),
        vez: building('mrakodrap nebo věž'),
        chram: building('náboženská stavba'),
        palac: building('palác'),
        stadion: building('stadion nebo aréna'),
        budova: building('stavba'),
        film: { label: 'film', group: 'dilo', qs: ['desetileti', 'zeme', 'delka', 'oscarFilm'], req: ['desetileti', 'oscarFilm'] },
        animak: { label: 'animovaný film', group: 'dilo', qs: ['desetileti', 'zeme', 'delka', 'oscarFilm'], req: ['desetileti', 'oscarFilm'] },
        serial: { label: 'seriál', group: 'dilo', qs: ['desetileti', 'zeme'], req: ['desetileti'] },
        kniha: { label: 'kniha', group: 'dilo', qs: ['stoletiDila', 'jazykDila', 'zeme'], req: [] },
        obraz: { label: 'obraz', group: 'dilo', qs: ['stoletiDila', 'sbirka', 'zeme', 'technika'], req: [] },
        pokrm: food('jídlo'),
        sladkost: food('sladkost'),
        syr: food('sýr', ['mleko']),
        napoj: food('nápoj bez alkoholu'),
        alkohol: food('alkoholický nápoj')
    };
    // Nejméně otázek druhu, které věc musí mít (aby po otázce Co jsi zač? bylo na co se ptát)
    const MIN_KIND_QUESTIONS = 1;

    // Skupiny hry dne (střídají se po dnech, okruh je ale až do vyřešení skrytý)
    const GROUPS = [
        { id: 'osobnost', title: 'Osobnosti' }, { id: 'zvire', title: 'Zvířata' }, { id: 'zeme', title: 'Státy a města' },
        { id: 'stavba', title: 'Stavby' }, { id: 'dilo', title: 'Filmy, knihy a obrazy' }, { id: 'priroda', title: 'Příroda' },
        { id: 'jidlo', title: 'Jídlo a pití' }
    ];
    const GROUP_BY_ID = new Map(GROUPS.map(group => [group.id, group]));
    // Úrovně volné hry: Lehká = nejslavnější známé věci, Střední = ostatní známé, Těžká = méně známé. Hra dne bere jen známé.
    const LEVELS = {
        easy: { id: 'easy', title: 'Lehká', tiers: [1], xp: 6 },
        medium: { id: 'medium', title: 'Střední', tiers: [2], xp: 8 },
        hard: { id: 'hard', title: 'Těžká', tiers: [3], xp: 10 }
    };
    const DAILY_TIERS = [1, 2];
    const BONUS_POINTS = 8;
    const XP = { daily: 20, bonus: 10, practiceBonus: 4, giveUp: 2, cap: 60 };

    const answerText = (item, id) => {
        if (id === 'zaco') return `Jsem ${KINDS[item.kind].label}.`;
        const def = QUESTIONS[id];
        if (!def || !item.a || !(id in item.a)) return '';
        return def.fmt(item.a[id]);
    };

    // --- Data: řádky [q, jméno, druh, úroveň, odpovědi] → věci, index našeptávače ---
    const prepare = (raw) => {
        const rows = raw && Array.isArray(raw.items) ? raw.items : [];
        const order = raw && raw.qs && typeof raw.qs === 'object' ? raw.qs : {};
        // Odpovědi jsou v řádku jako pole v pořadí otázek druhu (qs), null = otázka se u věci nenabízí
        const unpack = (kind, list) => {
            const a = {};
            (order[kind] || []).forEach((id, i) => { if (Array.isArray(list) && list[i] !== null && list[i] !== undefined && QUESTIONS[id]) a[id] = list[i]; });
            return a;
        };
        const items = rows.filter(row => Array.isArray(row) && KINDS[row[2]]).map(([q, n, kind, tier, list, photo]) => ({
            q, n, kind, tier, a: unpack(kind, list), group: KINDS[kind].group, ...(Array.isArray(photo) && photo.length === 2 ? { im: photo[0], ih: photo[1] } : {})
        }));
        const byQ = new Map(items.map(item => [item.q, item]));
        const index = H.buildIndex(items.map(item => ({ q: item.q, n: item.n, label: KINDS[item.kind].label, rank: item.tier })));
        return { items, byQ, index };
    };

    const dailyGroupId = (day) => GROUPS[H.rotationIndex(day, GROUPS.length)].id;
    const dailySeed = (day) => `hadej-co|${day}`;
    const newRound = ({ item, mode, day = '', level = 'medium', seed }) => ({
        mode, day, level, seed, item, log: [], revealed: false, points: 0, questions: 0, wrong: 0, done: false, won: false, gaveUp: false, ms: 0
    });
    // Hra dne: stejná věc pro všechny (semínko = den, skupina podle dne, jen známé věci seřazené podle Q)
    const dailyPool = (data, day) => data.items.filter(item => item.group === dailyGroupId(day) && DAILY_TIERS.includes(item.tier)).sort((a, b) => a.q.localeCompare(b.q));
    const dailyRound = (data, day) => {
        const item = H.pickSeeded(dailyPool(data, day), dailySeed(day));
        return item ? newRound({ item, mode: 'daily', day, level: 'medium', seed: dailySeed(day) }) : null;
    };
    // Volná hra: nejdřív náhodná skupina, pak věc (skupiny se tak střídají, i když je osobností nejvíc)
    const practiceRound = (data, levelId, seed, avoid = []) => {
        const level = LEVELS[levelId] || LEVELS.medium;
        const rng = core.createSeededRandom(`hadej-co|${seed}`);
        const groups = GROUPS.filter(group => data.items.some(item => item.group === group.id && level.tiers.includes(item.tier)));
        if (!groups.length) return null;
        const group = groups[Math.floor(rng() * groups.length)];
        const pool = data.items.filter(item => item.group === group.id && level.tiers.includes(item.tier)).sort((a, b) => a.q.localeCompare(b.q));
        const item = H.pickSeeded(pool, `${seed}|${group.id}`, avoid);
        return item ? newRound({ item, mode: 'practice', level: level.id, seed }) : null;
    };

    // Otázky k nabídce: před odhalením obecné a Co jsi zač?, po odhalení i otázky druhu. Jen ty, na které věc zná odpověď.
    const questionsFor = (round) => {
        const asked = new Set(round.log.filter(entry => entry[0] === 'q').map(entry => entry[1]));
        const ids = ['zaco', ...GENERAL.filter(id => id in round.item.a)];
        if (round.revealed) ids.push(...KINDS[round.item.kind].qs.filter(id => id in round.item.a));
        return ids.map(id => ({ id, text: QUESTIONS[id].text, asked: asked.has(id), kind: !GENERAL.includes(id) && id !== 'zaco' }));
    };
    const canAsk = (round, id) => !round.done && questionsFor(round).some(q => q.id === id && !q.asked);
    // Jeden krok (otázka, tip, vzdání) na kole; stejné kroky ze zápisu obnoví rozehranou hru
    const step = (round, entry) => {
        if (round.done || !Array.isArray(entry)) return round;
        const [type, value] = entry;
        if (type === 'q') {
            if (!canAsk(round, value)) return round;
            return { ...round, log: [...round.log, ['q', value]], revealed: round.revealed || value === 'zaco', questions: round.questions + 1, points: round.points + 1 };
        }
        if (type === 'g') {
            if (typeof value !== 'string' || !/^Q\d+$/.test(value) || round.log.some(e => e[0] === 'g' && e[1] === value)) return round;
            const log = [...round.log, ['g', value]];
            if (value === round.item.q) return { ...round, log, done: true, won: true };
            return { ...round, log, wrong: round.wrong + 1, points: round.points + 1 };
        }
        if (type === 'x') return { ...round, log: [...round.log, ['x']], done: true, won: false, gaveUp: true };
        return round;
    };
    const ask = (round, id) => step(round, ['q', id]);
    const guess = (round, q) => step(round, ['g', q]);
    const giveUp = (round) => step(round, ['x']);
    const replay = (round, log) => (Array.isArray(log) ? log.reduce(step, round) : round);
    const setTime = (round, ms) => ({ ...round, ms: Math.max(0, Math.round(Number(ms) || 0)) });
    // Zápis pro obrazovku: otázky s odpověďmi a tipy (správný, špatný)
    const history = (round, data) => round.log.map(([type, value]) => {
        if (type === 'q') return { type: 'q', id: value, question: QUESTIONS[value].text, answer: answerText(round.item, value) };
        if (type === 'g') {
            const other = data && data.byQ.get(value);
            return { type: 'g', q: value, name: other ? other.n : value, right: value === round.item.q };
        }
        return { type: 'x' };
    }).filter(Boolean);

    const parseLog = (list) => (Array.isArray(list) ? list.slice(0, 400).filter(entry => Array.isArray(entry) && (
        (entry[0] === 'q' && QUESTIONS[entry[1]]) || (entry[0] === 'g' && /^Q\d{1,10}$/.test(entry[1])) || entry[0] === 'x'
    )).map(entry => (entry[0] === 'x' ? ['x'] : [entry[0], entry[1]])) : []);

    const store = H.make({
        key: KEY, dailyName: 'hádanku dne', levels: LEVELS, xp: XP, parseLog, bonusLabel: `za vyřešení do ${BONUS_POINTS} bodů`,
        isBonus: (points) => points <= BONUS_POINTS
    });
    // Rozehraná hra zpět: stejná věc ze stejného semínka a kroky ze zápisu
    const resumeRound = (state, data, today) => {
        const play = state.play;
        if (!play || (play.mode === 'daily' && play.day !== today)) return null;
        const round = play.mode === 'daily' ? dailyRound(data, today) : (() => {
            const item = data.byQ.get(play.q);
            return item ? newRound({ item, mode: 'practice', level: play.level, seed: play.seed }) : null;
        })();
        if (!store.playFits(play, round)) return null;
        return { ...replay(round, play.log), ms: play.ms };
    };
    // Hotová hra dne znovu (po dohrání): ze záznamu dne
    const doneRound = (entry, data, day) => {
        const round = dailyRound(data, day);
        if (!entry || !round || entry.q !== round.item.q) return null;
        const done = replay(round, entry.log);
        return done.done ? { ...done, ms: entry.ms } : { ...done, done: true, won: entry.won, gaveUp: !entry.won, ms: entry.ms };
    };
    const rankValue = (round) => H.rankValue(round.points, round.ms, round.won);
    const rankVariant = (round) => round.item.q;
    const pointsText = (points) => H.plural(points, 'bod', 'body', 'bodů');
    const resultTitle = (round) => (!round.won ? 'Tentokrát nevyřešeno' : round.points <= 3 ? 'Mistrovská dedukce' : round.points <= BONUS_POINTS ? 'Skvělé pátrání' : 'Vyřešeno');

    // Řádek hry dne na záložce Dnes
    const homeView = (state, day) => {
        const done = store.dailyDone(state, day);
        const streak = store.dailyStreak(state, day);
        const series = streak > 1 ? `, série ${streak} dní` : '';
        if (done) {
            const text = done.won ? `Vyřešeno za ${pointsText(done.points)}` : 'Nevyřešeno';
            return { status: 'done', text, short: done.won ? pointsText(done.points) : 'Nevyřešeno', cta: 'Ukázat', label: `Hádej, co jsem: hotovo, ${text}${series}. Ukázat výsledek` };
        }
        const play = state.play && state.play.mode === 'daily' && state.play.day === day ? state.play : null;
        if (play) {
            const points = play.log.filter(entry => entry[0] === 'q' || (entry[0] === 'g' && entry[1] !== play.q)).length;
            return { status: 'progress', text: `Rozehráno · ${pointsText(points)}`, short: 'Rozehráno', cta: 'Hrát dál', label: `Hádej, co jsem: rozehráno, zatím ${pointsText(points)}. Hrát dál` };
        }
        return { status: 'new', text: 'Uhodni, co si Mudrlant myslí', short: 'Detektivka', cta: 'Hrát', label: `Hádej, co jsem: Mudrlant si myslí věc, ptej se a uhodni ji, stejné pro všechny${series}. Hrát` };
    };

    return {
        KEY, DATA_URL, ART, QUESTIONS, GENERAL, GENERAL_REQUIRED, KINDS, MIN_KIND_QUESTIONS, GROUPS, GROUP_BY_ID, LEVELS, DAILY_TIERS, BONUS_POINTS, XP,
        YES, NO, UNSURE, centuryText, decadeText, inContinent, fromContinent, answerText, prepare, dailyGroupId, dailySeed, dailyPool, dailyRound,
        practiceRound, questionsFor, canAsk, step, ask, guess, giveUp, replay, setTime, history, parseLog, resumeRound, doneRound,
        rankValue, rankVariant, pointsText, resultTitle, homeView, suggest: H.suggest, resolve: H.resolve,
        ...store
    };
});
