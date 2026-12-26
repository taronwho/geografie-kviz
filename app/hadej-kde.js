// Hádej, kde jsem: Mudrlant (cestovatel s mapou a batohem) je na místě z dat aplikace (stát, město, hora, jezero, ostrov, přírodní
// místo nebo stavba s polohou). Hádá se jen podle slovních nápověd, od obecných ke konkrétním: na začátku jsou dvě, po každém
// špatném tipu přibude další. Tip se píše s našeptávačem nad známými místy. Po špatném tipu se ukáže vzdálenost, od třetího špatného
// tipu i směr (strana světa a střelka kompasu). Napsaný tip, který v datech hry není, je špatný tip bez vzdálenosti a směru (v zápisu
// ['t', text]). Body = počet tipů včetně správného, méně vyhrává, při shodě rychlejší čas. Bez limitu, jen Vzdát.
// Od hádanky 22. 12. 2026 (ve volné hře a archivu hned, RULES_V2_FROM): tip na celek, jehož je místo součástí (katedrála u kaple
// v ní), je nalezení, tip na město s místem řekne „Jsem v tomto městě.“ a tip blíž než 1 km „Jsem úplně blízko.“; součást známějšího
// celku (pa) se jako hledané místo nevybírá. Pohlednice ve výsledku: krátké údaje podle druhu (postcardFacts), vlajka a znak.
// Od hádanky 23. 12. 2026 (ve volné hře hned, HINTS_V3_FROM, přání hráče 22. 12. 2026): nápovědy z hadej-kde-napovedy.js (víc
// druhů, stupně od obecných ke konkrétním, pořadí podle semínka kola) a odhalují se podle toho, co hráč ví: po každém špatném tipu
// se nejdřív započítá, co tip prozradil (stát nebo město kolem místa, celek, blízký tip a kontinent), a pak přibude další
// nápověda, která ještě má smysl (zbytečné se přeskočí natrvalo, revealOf). Hádanky dne do 22. 12. 2026 a jejich archiv mají
// pevný seznam nápověd a START_HINTS + počet špatných tipů jako dřív. Karta tipu (všude): tip na stát, ve kterém místo leží, bez
// vzdálenosti, jinak vzdálenost od středu státu (bod státu v datech) a u sousedního státu „Ležím v sousedním státě.“.
// Od 23. 12. 2026 (tam, kde platí nápovědy podle znalosti, hlášení hráče 22. 12. 2026) se počítá i oblast ze všech tipů se
// vzdáleností, i dalekých (hadej-kde-oblast.js: šířka, délka, jistý kontinent a vzdálenost od Prahy). Napsané město nebo část
// státu hledaného místa (hadej-kde-psany.js, od RULES_V2_FROM) dá kartu jako město z nabídky, zápis ['t', text] ani body se nemění.
// Od hádanky 26. 12. 2026 (ve volné hře hned, RULES_V4_FROM v hadej-kde-opravy.js, revize hratelnosti 24. 12. 2026): opravená data
// a místa navíc jen pro tipování (dataOf vrátí pohled na data podle pravidel kola, výběr hádanky dne jde vždy podle původních
// položek), směr podle mapy (hadej-kde-mapa.js), směr i u prvních dvou tipů, jakmile padne třetí, místa na hranici států a tip na
// stejně pojmenované místo, které leží v hledaném nebo hledané v něm. Jiná jména míst (hadej-kde-jmena.js) platí v nabídce všude.
// Data: data/hadej-kde.json (scripts/build-hadej.mjs, pole pro pravidla a pohlednici scripts/build-hadej-kde-v2.mjs, pole pro
// nápovědy a sousedy scripts/build-hadej-kde-v3.mjs, jiná jména, opravy a místa navíc scripts/build-hadej-kde-v4.mjs), nápovědy se skládají z čísel a údajů v datech. Testy: tests/hadej-kde.test.js,
// tests/hadej-kde-v2.test.js, tests/hadej-kde-napovedy.test.js, tests/hadej-kde-oblast.test.js, tests/hadej-kde-psany.test.js,
// tests/hadej-kde-jmena.test.js, tests/hadej-kde-mapa.test.js, tests/hadej-kde-opravy.test.js, tests/hadej-kde-revize.test.js. Popis: docs/sovicka/66-hadej.md, 75-hadej-kde-pohlednice.md, 80-hadej-kde-napovedy.md a 111-hadej-kde-revize.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./hadej.js') : root.MudrlantHadej,
        isNode ? require('./hadej-kde-napovedy.js') : root.MudrlantHadejKdeNapovedy, isNode ? require('./hadej-kde-oblast.js') : root.MudrlantHadejKdeOblast,
        isNode ? require('./hadej-kde-psany.js') : root.MudrlantHadejKdePsany, isNode ? require('./hadej-kde-mapa.js') : root.MudrlantHadejKdeMapa,
        isNode ? require('./hadej-kde-jmena.js') : root.MudrlantHadejKdeJmena, isNode ? require('./hadej-kde-opravy.js') : root.MudrlantHadejKdeOpravy);
    if (isNode) module.exports = api;
    else root.MudrlantHadejKde = api;
})(typeof self !== 'undefined' ? self : this, (core, H, Napovedy, Oblast, Psany, Mapa, Jmena, Opravy) => {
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
    // Číslo, které karta ukáže (0 = méně než 1 km), pro oblast tipů (hadej-kde-oblast.js)
    const kmValueNear = (km) => (km < 1 ? 0 : km < 9.5 ? Math.round(km) : roundKm(km));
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
        if (item.k === 'ostrov') return item.extra && item.ty ? item.ty : 'ostrov'; // místo navíc: souostroví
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
    // Město u místa: stavba ve známém městě (inCity), jinak nejbližší známé město do 500 km (city, km)
    const nearInfo = (item, data) => {
        if (item.k === 'stat') return null;
        if (item.k === 'stavba' && item.c && item.c !== item.n && data.cityNames.has(item.c)) return { text: `Stojím ve městě ${item.c}.`, inCity: true, city: { n: item.c } };
        let best = null;
        for (const city of data.cities) {
            if (city.q === item.q || mentions(city.n, item.n) || mentions(item.n, city.n)) continue;
            const km = distance(item, city);
            if (!best || km < best.km) best = { city, km };
        }
        if (!best || best.km > 500) return null;
        const prefix = item.k === 'mesto' ? 'Nejbližší známé město je' : 'Nejblíž mám město';
        const text = best.km < 10 ? `${prefix} ${best.city.n}, jsem kousek od něj.` : `${prefix} ${best.city.n}, asi ${kmText(best.km)} daleko.`;
        return { text, inCity: false, city: best.city, km: best.km };
    };
    const nearHint = (item, data) => { const near = nearInfo(item, data); return near ? near.text : ''; };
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
    // Od hádanky 23. 12. 2026 (ve volné hře hned, přání hráče 22. 12. 2026) plán z hadej-kde-napovedy.js podle semínka kola.
    // Hádanky dne do 22. 12. 2026 a jejich archiv mají nápovědy i pořadí jako tehdy (hintsFor s late = false, stejné pro pořadí dne).
    const HINTS_V3_FROM = '2026-12-23';
    const hintsV3 = (mode, day) => mode !== 'daily' || String(day) >= HINTS_V3_FROM;
    const napovedyV3 = Napovedy.create({ kindHint, numberHints, pragueHint, countryHint, nearInfo, letterHint, wordsHint, continentHint, mentions });
    const oblastV3 = Oblast.create({ PRAGUE, cardKm: kmValueNear, pragueKm: roundKm, roundKm });

    // --- Od hádanky 26. 12. 2026 (ve volné hře hned): opravené údaje a směr podle mapy (hadej-kde-opravy.js, hadej-kde-mapa.js) ---
    const { RULES_V4_FROM, rulesV4 } = Opravy;
    const numberHintsV4 = (item) => {
        const area = (text) => (text ? [`Moje rozloha je asi ${text}.`] : []);
        // Rozloha pod 1 km² v hektarech, vznik jen jako století tam, kde rok není jistý
        const rest = numberHints({ ...item, a: 0 });
        if (item.k === 'stat') return [...rest, ...area(Opravy.areaText(item.a, areaText))];
        if (['jezero', 'ostrov'].includes(item.k)) return [...area(Opravy.areaText(item.a, areaText)), ...rest];
        return item.k === 'stavba' && Number.isFinite(item.ys) ? [`Můj vznik spadá do ${Opravy.centuryText(item.ys)}.`, ...rest] : rest;
    };
    const pragueHintV4 = (item) => pragueHint(item).replace(/ (na \S+)\.$/, ` ${H.sideOf(Mapa.bearing(PRAGUE, item)).to}.`);
    // Místo na hranici států: všechny státy, jinak stát jako dřív
    const countryHintV4 = (item, data) => {
        const names = item.k === 'stat' ? '' : Opravy.stateNames(item, data, true);
        if (!names) return countryHint(item, data);
        return item.k === 'ostrov' ? `Dělí se o mě státy ${names}.` : `${item.k === 'stavba' ? 'Stojím' : 'Ležím'} na hranici států ${names}.`;
    };
    // Stavba ve městě z dat (i mezi méně známými městy) v něm stojí, dřív se ukázalo nejbližší známé jiné město
    const nearInfoV4 = (item, data) => {
        const city = item.k === 'stavba' && item.cityQ ? data.byQ.get(item.cityQ) : null;
        if (city) return { text: `Stojím ve městě ${city.n}.`, inCity: true, city };
        const near = nearInfo(item, data);
        return near && !near.inCity ? { ...near, text: near.text.replace(/^Nejblíž mám město/, 'Nejbližší známé město je') } : near;
    };
    const napovedyV4 = Napovedy.create({
        kindHint, numberHints: numberHintsV4, pragueHint: pragueHintV4, countryHint: countryHintV4, nearInfo: nearInfoV4,
        letterHint: (item) => Opravy.letterHint(item, letterHint), wordsHint, continentHint, mentions,
        v4: {
            statesOf: Opravy.stateRows, borders: Opravy.allBorders, border: Opravy.borderKnowledge, endsWithKind: Opravy.endsWithKind,
            fromPrague: (item) => ({ km: roundKm(distance(PRAGUE, item)), side: H.sideOf(Mapa.bearing(PRAGUE, item)).id })
        }
    });
    const oblastV4 = Oblast.create({ PRAGUE, cardKm: kmValueNear, pragueKm: roundKm, roundKm, map: true });
    const napovedyOf = (round) => (rulesV4(round) ? napovedyV4 : napovedyV3);
    const oblastOf = (round) => (rulesV4(round) ? oblastV4 : oblastV3);
    const bearingOf = (round) => (rulesV4(round) ? Mapa.bearing : H.bearing);

    // Nápovědy podle dat: pohled od 26. 12. 2026 (data.v4) má i nové znění
    const hintsFor = (item, data, late = true, seed = '') => {
        if (late) return (data && data.v4 ? napovedyV4 : napovedyV3).hintsFor(item, data, String(seed ?? ''));
        const numbers = numberHints(item);
        return [
            kindHint(item), continentHint(item), hemisphereHint(item), zoneHint(item), numbers[0] || '', pragueHint(item),
            numbers[1] || '', countryHint(item, data), nearHint(item, data), letterHint(item), wordsHint(item)
        ].filter(hint => hint && !mentions(hint, item.n));
    };

    // --- Data ---
    // Pohled na data: v4 = opravené údaje a místa navíc (od hádanky 26. 12. 2026 a ve volné hře), jinak původní položky.
    // Nabídka tipů (index) se skládá až při první potřebě, obě verze s jinými jmény.
    const build = (list, jmena, v4) => {
        const rows = (Array.isArray(list) ? list : []).filter(row => row && /^Q\d+$/.test(row.q) && KINDS[row.k] && Number.isFinite(row.la) && Number.isFinite(row.lo));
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
        const cities = items.filter(item => item.k === 'mesto' && (item.t === 1 || item.t === 2 || item.extra));
        const cityNames = new Set(cities.map(city => city.n));
        const labelOf = (item) => {
            const borders = v4 && item.k !== 'stat' ? Opravy.stateNames(item, out) : '';
            if (borders) return `${typeWord(item)}, ${borders}`;
            const country = item.co && byQ.get(item.co);
            return country && item.k !== 'stat' ? `${typeWord(item)}, ${country.n}` : typeWord(item);
        };
        // Část státu nebo město z polí rg a c, které hra jako místo nemá: napsané jméno je tip na oblast, ne překlep jiného místa
        const areas = () => rows.flatMap(row => [row.c, row.rg]).filter(Boolean);
        let index = null;
        const out = { items, byQ, cities, cityNames, v4 };
        Object.defineProperty(out, 'index', { enumerable: true, get: () => {
            if (!index) index = Jmena.attach(H.buildIndex(items.map(item => ({ q: item.q, n: item.n, k: item.k, ty: item.ty, label: labelOf(item), rank: item.t || (item.extra ? 3 : 4) }))), jmena || {}, areas(), v4 ? rows.map(row => row.rg).filter(Boolean) : []);
            return index;
        } });
        return out;
    };
    const views = new WeakMap();
    const prepare = (raw) => {
        const base = build(raw && raw.items, raw && raw.jmena, false);
        let view = null;
        views.set(base, () => {
            if (!view) { view = build(Opravy.rowsOf(raw), raw && raw.jmena, true); view.base = base; }
            return view;
        });
        return base;
    };
    // Data pro pravidla kola: od 26. 12. 2026 a ve volné hře opravený pohled, jinak původní položky (data smí být kterákoli z obou)
    const dataOf = (round, data) => {
        if (!data) return data;
        const base = data.base || data;
        return rulesV4(round) && views.has(base) ? views.get(base)() : base;
    };

    const dailyGroupId = (day) => DAILY_ROTATION[H.rotationIndex(day, DAILY_ROTATION.length)];
    const dailySeed = (day) => `hadej-kde|${day}`;
    // Kolo: od 23. 12. 2026 plán nápověd (plan, planQ) a co prozradil každý špatný tip (learned), hints jsou texty plánu
    // Místo i nápovědy z dat podle pravidel kola (dataOf), výběr sám jde podle původních položek.
    const newRound = ({ item: picked, mode, day = '', level = 'medium', seed, data: given }) => {
        const data = dataOf({ mode, day }, given);
        const item = data.byQ.get(picked.q) || picked;
        const base = { mode, day, level, seed, item, log: [], points: 0, wrong: 0, done: false, won: false, gaveUp: false, ms: 0 };
        if (!hintsV3(mode, day)) return { ...base, hints: hintsFor(item, data, false) };
        // Mřížka míst pro oblast z tipů se připraví hned s kolem, tip pak počítá jen oblast
        Oblast.prepared(data);
        const plan = napovedyOf(base).plan(item, data, String(seed ?? ''));
        return { ...base, hints: plan.map(hint => hint.text), plan, planQ: item.q, learned: [], rings: [] };
    };
    // Součást známějšího celku (pa: kaple v katedrále) od hádanky 22. 12. 2026 hledaným místem není, dřívější hádanky dne zůstanou
    const dailyPool = (data, day) => data.items.filter(item => item.group === dailyGroupId(day) && DAILY_TIERS.includes(item.t) && !(item.pa && day >= RULES_V2_FROM))
        .sort((a, b) => a.q.localeCompare(b.q));
    // Od 23. 12. 2026 hlavně Lehká a bez opakování (H.dailyPlanner), dřívější dny podle dailyPool beze změny
    const DAILY_START = '2026-11-13';
    const planners = new WeakMap();
    const plannerOf = (data) => {
        if (!planners.has(data)) {
            const buckets = new Map();
            const bucketsOf = (group) => {
                if (!buckets.has(group)) {
                    const of = (tier) => data.items.filter(item => item.group === group && item.t === tier && !item.pa).sort((a, b) => a.q.localeCompare(b.q));
                    buckets.set(group, { 1: of(1), 2: of(2) });
                }
                return buckets.get(group);
            };
            planners.set(data, H.dailyPlanner({ start: DAILY_START, seedOf: dailySeed, groupOf: dailyGroupId, bucketsOf, legacy: (day) => H.pickSeeded(dailyPool(data, day), dailySeed(day)) }));
        }
        return planners.get(data);
    };
    const dailyItem = (data, day) => plannerOf(data.base || data)(day);
    const dailyRound = (data, day) => {
        const item = dailyItem(data, day);
        return item ? newRound({ item, mode: 'daily', day, seed: dailySeed(day), data }) : null;
    };
    const practiceRound = (given, levelId, seed, avoid = []) => {
        const data = given.base || given;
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
    // Nalezeno: hledané místo, od 22. 12. 2026 i celek, jehož je součástí, od 26. 12. 2026 i stejně pojmenované místo v něm nebo kolem
    // něj (stát a ostrov Irsko)
    const isFound = (round, guessItem) => Boolean(guessItem) && (guessItem.q === round.item.q || (rulesV2(round) && partOf(round.item, guessItem))
        || (rulesV4(round) && Opravy.sameNamed(round.item, guessItem)));
    // Nalezeno stejně pojmenovaným místem, ne celkem (text výsledku)
    const sameNamed = (round, guessItem) => rulesV4(round) && !partOf(round.item, guessItem) && Opravy.sameNamed(round.item, guessItem);
    const distanceText = (round, km) => (rulesV2(round) ? kmTextNear(km) : kmText(km));
    // Vyhodnocení tipu: vzdálenost, od třetího špatného tipu směr, stát kolem místa a místo ve státě; od 22. 12. 2026 i město kolem
    // místa (bez vzdálenosti), místo v hledaném městě nebo celku a blízký tip (méně než 1 km)
    const feedback = (round, guessItem, wrongIndex) => {
        const secret = round.item;
        if (isFound(round, guessItem)) return { right: true };
        const v2 = rulesV2(round);
        const v4 = rulesV4(round);
        const states = Opravy.bordersOf(secret);
        const km = distance(guessItem, secret);
        const result = { right: false, km, kmText: distanceText(round, km) };
        if (guessItem.k === 'stat' && secret.co === guessItem.q) result.inside = 'stat';
        else if (secret.k === 'stat' && guessItem.co === secret.q) result.inside = 'misto';
        // Místo na hranici států (od 26. 12. 2026): stát u hranice a naopak místo na hranici hledaného státu
        else if (v4 && ((guessItem.k === 'stat' && states.includes(guessItem.q)) || (secret.k === 'stat' && Opravy.bordersOf(guessItem).includes(secret.q)))) result.inside = 'hranice';
        else if (v2 && guessItem.k === 'mesto' && secret.cityQ === guessItem.q) result.inside = 'mesto';
        else if (v2 && ((secret.k === 'mesto' && guessItem.cityQ === secret.q) || partOf(guessItem, secret))) result.inside = 'misto';
        // Ostrov nebo město se jménem části státu, kde místo leží (Sicílie u Etny): stejná karta jako u napsaného jména
        else if (v4 && Psany.regionItem(secret, guessItem)) result.inside = 'oblast';
        else if (v2 && km < 1) result.near = true;
        // Vzdálenost od středu státu (bod státu v datech), když stát místo neobsahuje; sousední stát po souši (nb)
        if (!result.inside && !result.near) {
            if (guessItem.k === 'stat' || secret.k === 'stat') result.centre = guessItem.k === 'stat' && secret.k === 'stat' ? 'oba' : guessItem.k === 'stat' ? 'tip' : 'ja';
            const secretStates = secret.k === 'stat' ? [secret.q] : v4 && states.length ? states : [secret.co].filter(Boolean);
            if (guessItem.k === 'stat' && Array.isArray(guessItem.nb) && secretStates.some(q => guessItem.nb.includes(q))) result.soused = true;
        }
        // Směr ne u státu kolem místa ani u místa v hledaném celku (ukazoval by jen ke středu)
        if (wrongIndex >= DIRECTION_FROM && km >= 1 && !['stat', 'misto', 'hranice', 'oblast'].includes(result.inside)) {
            const degrees = bearingOf(round)(guessItem, secret);
            result.degrees = Math.round(degrees);
            result.side = H.sideOf(degrees);
        }
        return result;
    };
    // Napsaný tip, který sedí na město nebo část státu hledaného místa (hadej-kde-psany.js), od pravidel 22. 12. 2026
    const typedFeedback = (round, text, data) => (rulesV2(round) && data ? Psany.typedFeedback(round.item, text, data) : null);
    // Co špatný tip prozradil (kolo s plánem): delta z tipu (stát, město, celek, blízký tip) a znalost z oblasti všech tipů se
    // vzdáleností a odhalené vzdálenosti od Prahy (hadej-kde-oblast.js), s tím, co hráč věděl před tipem
    const learnedAfter = (round, delta, rings, data) => {
        const before = revealOf(round);
        const oblast = oblastOf(round);
        const all = before.ids.includes('vzdalenost') ? [...rings, oblast.pragueRing(round.item)] : rings;
        if (!all.length || !data) return delta;
        const known = Napovedy.learn(before.known, delta);
        return napovedyOf(round).learnDelta(delta, oblast.knowledge(round.item, all, known, data));
    };
    // Od 26. 12. 2026 se s třetím špatným tipem ukáže směr i u prvních dvou: mezikruží všech tipů znovu, pak i s výsečí
    const ringsOf = (round, log, wrong, data) => log.filter(entry => entry[0] === 'g').map(entry => {
        const item = data.byQ.get(entry[1]);
        return item ? oblastV4.ringOf(item, feedback(round, item, wrong >= DIRECTION_FROM ? DIRECTION_FROM : 1)) : null;
    }).filter(Boolean);
    const step = (round, entry, given) => {
        if (round.done || !Array.isArray(entry)) return round;
        const data = dataOf(round, given);
        const v4 = rulesV4(round);
        if (entry[0] === 'g') {
            const q = entry[1];
            const guessItem = data && data.byQ.get(q);
            if (!guessItem || round.log.some(e => e[0] === 'g' && e[1] === q)) return round;
            const log = [...round.log, ['g', q]];
            if (isFound(round, guessItem)) return { ...round, log, points: round.points + 1, done: true, won: true };
            const next = { ...round, log, points: round.points + 1, wrong: round.wrong + 1 };
            if (!planned(round)) return next;
            const ring = v4 ? null : oblastV3.ringOf(guessItem, feedback(round, guessItem, round.wrong + 1));
            const rings = v4 ? ringsOf(round, log, next.wrong, data) : ring ? [...(round.rings || []), ring] : (round.rings || []);
            const told = napovedyOf(round).guessKnowledge(round.item, guessItem, feedback(round, guessItem, 1), data);
            // Všechny státy u hranice už padly: státy hráč zná
            const borders = v4 ? Opravy.bordersOf(round.item) : [];
            if (borders.length && borders.every(state => log.some(e => e[1] === state))) told.state = true;
            const delta = learnedAfter(round, told, rings, data);
            return { ...next, rings, learned: [...round.learned, delta] };
        }
        // Napsaný tip mimo data hry: vždy špatný tip, přidá nápovědu (stejný text podruhé bez ohledu na velikost písmen a diakritiku
        // nic nestojí). Město nebo část státu hledaného místa se jen dopočítá (karta, znalost), body ani zápis se nemění.
        if (entry[0] === 't') {
            const parsed = H.parseTextEntry(entry);
            if (!parsed || H.textKeys(round.log).has(H.guessTextKey(parsed[1]))) return round;
            const next = { ...round, log: [...round.log, parsed], points: round.points + 1, wrong: round.wrong + 1 };
            if (!planned(round)) return next;
            // Jiný napsaný tip nic neprozradí (oblast se přepočítá až s dalším tipem z nabídky), takže zápis dá totéž i bez dat
            const delta = Psany.typedKnowledge(round.item, typedFeedback(round, parsed[1], data), data, napovedyV3.CITY_KM);
            // Třetí špatný tip napsaný (od 26. 12. 2026): směr dostanou i dřívější tipy z nabídky, oblast se proto přepočítá
            const turned = v4 && data && next.wrong === DIRECTION_FROM && (round.rings || []).length > 0;
            const rings = turned ? ringsOf(round, next.log, next.wrong, data) : round.rings || [];
            return { ...next, rings, learned: [...round.learned, turned || Object.keys(delta).length ? learnedAfter(round, delta, rings, data) : delta] };
        }
        if (entry[0] === 'x') return { ...round, log: [...round.log, ['x']], done: true, won: false, gaveUp: true };
        return round;
    };
    const guess = (round, q, data) => step(round, ['g', q], data);
    // Napsané jméno, které hra vůbec nezná (od 26. 12. 2026 a ve volné hře, přání uživatele 24. 12. 2026): tip nestojí a do zápisu
    // nejde. Zápis, ve kterém už je (hra rozehraná dřív), se přehraje beze změny (step).
    const unknownText = (round, text, data) => rulesV4(round) && Boolean(data) && !Psany.knownArea(text, dataOf(round, data)) && !typedFeedback(round, text, dataOf(round, data));
    const guessText = (round, text, data) => (unknownText(round, text, data) ? round : step(round, ['t', text], data));
    const giveUp = (round) => step(round, ['x']);
    const replay = (round, log, data) => (Array.isArray(log) ? log.reduce((r, entry) => step(r, entry, data), round) : round);
    const setTime = (round, ms) => ({ ...round, ms: Math.max(0, Math.round(Number(ms) || 0)) });
    // Nápovědy na obrazovce. Kolo s plánem (od 23. 12. 2026): odhalené podle znalosti (revealOf), „z M“ a „Zbývá“ počítají jen
    // nápovědy, které ještě mají smysl, a výsledek ukáže odhalené i zbylé smysluplné. Kolo bez plánu: START_HINTS + špatné tipy.
    const planned = (round) => Boolean(round) && Array.isArray(round.plan) && round.planQ === (round.item && round.item.q) && Array.isArray(round.learned);
    const revealOf = (round) => (planned(round) ? Napovedy.reveal(round.plan, START_HINTS, round.learned) : null);
    const shownHints = (round) => {
        const open = revealOf(round);
        if (open) return round.done ? open.open.length + open.rest.length : open.open.length;
        return round.done ? round.hints.length : Math.min(round.hints.length, START_HINTS + round.wrong);
    };
    const hintList = (round) => {
        const open = revealOf(round);
        if (open) return round.done ? [...open.open, ...open.rest] : open.open;
        return round.hints.slice(0, shownHints(round));
    };
    const hintsLeft = (round) => {
        if (round.done) return 0;
        const open = revealOf(round);
        return open ? open.rest.length : round.hints.length - shownHints(round);
    };
    const hintsTotal = (round) => {
        const open = revealOf(round);
        return open ? open.open.length + open.rest.length : round.hints.length;
    };
    // Co hráč ví (pro testy a popis): poloha jako množiny úseků a příznaky
    const knowledgeOf = (round) => { const open = revealOf(round); return open ? open.known : null; };
    // Tipy pro obrazovku: jméno, popisek a vyhodnocení. Napsaný tip mimo data hry je špatný tip bez vzdálenosti a směru (typed),
    // ve vyhodnocení se počítá mezi špatné tipy (směr od třetího špatného tipu)
    const guesses = (round, given) => {
        const data = dataOf(round, given);
        const tips = round.log.filter(entry => entry[0] === 'g' || entry[0] === 't');
        // Od 26. 12. 2026 směr i u prvních dvou tipů, jakmile padl třetí špatný
        const least = rulesV4(round) && round.wrong >= DIRECTION_FROM ? DIRECTION_FROM : 0;
        let wrong = 0;
        return tips.map(([type, value]) => {
            if (type === 't') { wrong++; return { q: '', name: value, right: false, typed: true, ...typedFeedback(round, value, data) }; }
            const item = data.byQ.get(value);
            if (!item) return null;
            const right = isFound(round, item);
            if (!right) wrong++;
            return { q: value, name: item.n, ...feedback(round, item, Math.max(wrong, least)) };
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
        const resumed = replay(round, play.log, data);
        // Rozehraná volná hra, kterou by dnešní pravidla už uzavřela dřívějším tipem (stejně pojmenované místo): začne se nová
        if (resumed.done) return null;
        return { ...resumed, ms: play.ms };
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
        return last ? dataOf(round, data).byQ.get(last[1]) || null : null;
    };

    // --- Pohlednice ve výsledku: 2 až 4 krátké údaje podle druhu (hodnota a popisek), čísla česky s mezerou po tisících ---
    const CONTINENT_NAME = { EU: 'Evropa', AS: 'Asie', AF: 'Afrika', NA: 'Severní Amerika', SA: 'Jižní Amerika', OC: 'Austrálie a Oceánie', AN: 'Antarktida' };
    const MINUS = '\u2212';
    const yearText = (y) => (y < 0 ? `${core.eraYear(y)}${NBSP}př.${NBSP}n.${NBSP}l.` : String(y));
    const metres = (m) => `${m < 0 ? MINUS : ''}${H.num(Math.abs(m))}${NBSP}m`;
    const aboveSea = (m) => `${metres(m)}${NBSP}n.${NBSP}m.`;
    const oldAreaValue = (a) => `${a < 1 ? String(Math.round(a * 100) / 100).replace('.', ',') : a < 10 ? decimal(a) : H.num(a)}${NBSP}km²`;
    const has = (value) => Number.isFinite(value) && value > 0;
    const postcardFacts = (item, data) => {
        const list = [];
        const add = (value, label) => { if (value !== '' && value !== undefined && value !== null) list.push({ value: String(value), label }); };
        const city = item.cityQ && data && data.byQ.get(item.cityQ);
        const areaValue = (a) => (data && data.v4 ? Opravy.areaShort(a, oldAreaValue) : oldAreaValue(a));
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
            else if (Number.isFinite(item.ys)) add(Opravy.centuryShort(item.ys), 'vznik');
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
    // Státy na pohlednici: u místa na hranici všechny (od 26. 12. 2026), jinak ten jeden
    const statesOf = (item, data) => {
        const borders = item && item.k !== 'stat' && data ? Opravy.stateRows(item, data) : [];
        return borders.length ? borders : [countryOf(item, data)].filter(Boolean);
    };
    const statesText = (item, data) => Opravy.joinAnd(statesOf(item, data).map(state => state.n));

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
        RULES_V2_FROM, RULES_V4_FROM, rulesV4, dataOf, statesOf, statesText, sameNamed, CITY_NAME_KM, rulesV2, partOf, isFound, distanceText, kmTextNear, winningGuess, postcardFacts, armsOf, countryOf,
        amount, kmText, kmValueNear, roundKm, typeWord, hintsFor, HINTS_V3_FROM, hintsV3, newRound, prepare, dailyGroupId, dailySeed, dailyPool, dailyItem, dailyRound, practiceRound, feedback,
        step, guess, guessText, unknownText, typedFeedback, giveUp, replay, setTime, shownHints, hintList, hintsLeft, hintsTotal, knowledgeOf, revealOf, planned, guesses, parseLog, resumeRound, doneRound, rankValue, rankVariant, guessesText,
        resultTitle, homeView, suggest: H.suggest, resolve: H.resolve, ...store
    };
});
