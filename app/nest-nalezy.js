// Hnízdo: vitrína nálezů, část logiky nest.js (docs/sovicka/138-nove-predmety.md, schváleno hráčem 27. 12. 2026). V den, kdy se hráč
// o někoho doma postará, přinese některý tvor doma občas nález do vitríny. Nálezy se nedají koupit, prodat, darovat ani vyměnit: nejsou
// v ITEMS a server o nich neví. Za celou sadu dostane hráč Zlatý glóbus (NALEZY_REWARD, výzdoba, počítá ho nest.js stockOf).
// Pravidla:
// - nejvýš jeden nález denně, šance NALEZ_CHANCE podle semínka a dne, po NALEZ_SURE dnech péče bez nálezu jistě. Vynechaný den nic
//   nebere, dny nemusí jít po sobě. Úplně první nález nejdřív NALEZ_FIRST. den péče, ať se nováčkovi nehrnou okna.
// - dokud vitrína není plná, je to vždycky kus, který v ní ještě není. Nic se neztratí, ani když tvor odejde.
// - nosí jen vylíhnutý tvor doma. Doma jen s vejcem se den počítá a nález počká, až bude mít kdo přinést.
// Zápis v uložení: state.nl = { f: { nález: { d: den, c: id tvora } }, d: [dny péče od posledního nálezu] }.
// nest.js volá create(ctx); výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestNalezy = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Pořadí ve vitríně. fact = pravdivá zajímavost
    const NALEZY = {
        trilobit: { name: 'Trilobit', fact: 'Trilobiti žili v mořích víc než 250 milionů let a vymřeli ještě před prvními dinosaury. V Česku se jejich zkameněliny nacházejí třeba u Jinců a Skryjí.' },
        jantar: { name: 'Jantar s muškou', fact: 'Jantar je zkamenělá pryskyřice dávných stromů. Baltský je starý asi 40 milionů let a drobný hmyz v něm bývá vidět i s křidélky.' },
        'rimska-mince': { name: 'Římská mince', fact: 'Římané platili stříbrnými denáry. Na Moravu se jejich mince dostávaly i po Jantarové stezce, po které se vozil jantar od Baltu.' },
        perla: { name: 'Perla', fact: 'Perlu tvoří mlž z perleti, vrstvičku po vrstvičce. Vzácná perlorodka říční žije i v čistých šumavských potocích a může se dožít přes sto let.' },
        meteorit: { name: 'Meteorit', fact: 'Meteorit je kámen z vesmíru, který přežil průlet vzduchem a dopadl na zem. Většina pochází z planetek mezi Marsem a Jupiterem.' },
        'praveky-zub': { name: 'Pravěký zub', fact: 'Zkamenělé žraločí zuby se nacházejí často, protože žralok jich za život vymění tisíce. Zuby megalodona měřily i přes 15 centimetrů.' },
        'sopecne-sklo': { name: 'Sopečné sklo', fact: 'Sopečné sklo se jmenuje obsidián. Vzniká, když láva ztuhne moc rychle na to, aby z ní byly krystaly. V době kamenné se z něj štípaly ostré nože.' },
        'stary-klic': { name: 'Starý klíč', fact: 'Dřevěné zámky s klíčem znali už ve starověkém Egyptě. Římané nosili malé kovové klíče i jako prsteny.' },
        'dopis-v-lahvi': { name: 'Dopis v lahvi', fact: 'Lahve s lístkem házeli do moře i vědci, aby poznali, kam tečou mořské proudy. Jedna z roku 1886 se našla v Austrálii až po víc než 130 letech.' },
        'vzacne-pirko': { name: 'Vzácné pírko', fact: 'Modrá barva v peří většinou není barvivo. Dělá ji jemná stavba pírka, která odráží hlavně modré světlo.' },
        kristal: { name: 'Křišťál', fact: 'Křišťál je čirý křemen. Destička z křemene kmitá tak pravidelně, že podle ní jdou přesně hodinky na ruce.' },
        'mapa-pokladu': { name: 'Mapa pokladu', fact: 'Skuteční piráti poklady skoro nezakopávali. Mapu s křížkem proslavil až román Ostrov pokladů, který vyšel jako kniha v roce 1883.' }
    };
    const NALEZY_IDS = Object.keys(NALEZY);
    const NALEZY_REWARD = 'zlaty-globus';
    const NALEZ_CHANCE = 1 / 7;
    const NALEZ_SURE = 14;
    const NALEZ_FIRST = 3;

    const create = ({ addDays, ART, ensureSeed, has, hash, HOMES, ID, isDay, isObject, rand, SPECIES }) => {
        const nalezArt = (id) => `${ART}/predmet-nalez-${id}.webp`;
        const read = (state) => (state && state.nl) || { f: {}, d: [] };
        const lastOf = (f) => Object.values(f).reduce((last, one) => (one.d > last ? one.d : last), '');
        // Uložit v pevném pořadí (dvě zařízení mají po sloučení stejný zápis); dny péče jen po posledním nálezu
        const put = (state, f, days) => {
            const found = Object.fromEntries(NALEZY_IDS.filter(id => has(f, id)).map(id => [id, f[id]]));
            const last = lastOf(found);
            const left = nalezyFull(found) ? [] : [...new Set(days)].filter(day => day > last).sort().slice(-NALEZ_SURE);
            if (Object.keys(found).length || left.length) state.nl = { f: found, d: left }; else delete state.nl;
        };
        const nalezyFull = (f) => NALEZY_IDS.every(id => has(f, id));
        const nalezyDone = (state) => Boolean(state && state.nl) && nalezyFull(state.nl.f);

        const cleanNalezy = (raw, state) => {
            if (!isObject(raw)) return;
            const f = {};
            if (isObject(raw.f)) for (const id of NALEZY_IDS) {
                const one = has(raw.f, id) ? raw.f[id] : null;
                if (isObject(one) && isDay(one.d)) f[id] = { d: one.d, c: typeof one.c === 'string' && ID.test(one.c) ? one.c : '' };
            }
            put(state, f, Array.isArray(raw.d) ? raw.d.filter(isDay) : []);
        };
        // Zařízení mělo hodiny napřed: den z budoucnosti se u nálezu změní na včerejšek a u dnů péče zahodí (den rezervy kolem půlnoci)
        const settleNalezy = (state, today) => {
            if (!state.nl || !isDay(today)) return;
            const limit = addDays(today, 1);
            const f = Object.fromEntries(Object.entries(state.nl.f).map(([id, one]) => [id, one.d > limit ? { ...one, d: addDays(today, -1) } : one]));
            put(state, f, state.nl.d.filter(day => day <= limit));
        };
        // Dvě zařízení: nálezy z obou (dřívější den, při shodě menší id tvora) a dny péče dohromady. Na pořadí stran nezáleží
        const sooner = (a, b) => (a.d !== b.d ? a.d < b.d : a.c <= b.c);
        const mergeNalezy = (a, b, out, today) => {
            const [x, y] = [read(a), read(b)];
            const f = {};
            for (const id of NALEZY_IDS) {
                const [p, q] = [x.f[id], y.f[id]];
                if (p || q) f[id] = { ...(p && q ? (sooner(p, q) ? p : q) : p || q) };
            }
            put(out, f, [...x.d, ...y.d]);
            settleNalezy(out, today);
        };
        // Vývojářský režim: posun dnů s ostatními
        const shiftNalezy = (state, shift) => {
            if (state.nl) put(state, Object.fromEntries(Object.entries(state.nl.f).map(([id, one]) => [id, { ...one, d: shift(one.d) }])), state.nl.d.map(shift));
        };
        // Do účtu nepatří nálezy od zkušebních tvorů (nest.js withoutTrial)
        const dropNalezy = (state, gone) => { if (state.nl) put(state, Object.fromEntries(Object.entries(state.nl.f).filter(([, one]) => !gone(one.c))), state.nl.d); };

        // Kdo nález přinese: tvor, o kterého se hráč právě stará, u vejce jiný vylíhnutý tvor doma
        const finder = (state, today, id, seed) => {
            const atHome = Object.keys(state.c).filter(one => state.c[one].hatched && HOMES.includes(state.c[one].w)).sort();
            if (atHome.includes(id)) return id;
            return atHome.sort((a, b) => hash(`${seed}|nalez|${today}|${a}`) - hash(`${seed}|nalez|${today}|${b}`))[0] || '';
        };
        // Den péče (nest.js care a pet): zapíše ho a řekne, co tvor přinesl: { id: nález, c: id tvora, done: vitrína je tím plná },
        // jinak null. Další péče téhož dne už nic nemění
        const noteNalezy = (state, today, id) => {
            if (!isDay(today) || nalezyDone(state)) return null;
            settleNalezy(state, today);
            const { f, d } = read(state);
            if (lastOf(f) >= today || d.includes(today)) return null;
            const days = [...d, today];
            const seed = ensureSeed(state);
            const early = !Object.keys(f).length && days.length < NALEZ_FIRST;
            const hit = !early && (days.length >= NALEZ_SURE || rand(seed, `nalez|${today}`) < NALEZ_CHANCE);
            const who = hit ? finder(state, today, id, seed) : '';
            if (!who) { put(state, f, days); return null; }
            const missing = NALEZY_IDS.filter(one => !has(f, one));
            const what = missing[Math.floor(rand(seed, `nalez|${today}|co`) * missing.length)];
            put(state, { ...f, [what]: { d: today, c: who } }, []);
            return { id: what, c: who, done: missing.length === 1 };
        };

        // Vitrína pro obrazovku: { list: [{ id, name, fact, art, have, day, who (jméno tvora, '' = už tu není) }], have, done, reward }
        const nalezyView = (state) => {
            const { f } = read(state);
            const list = NALEZY_IDS.map(id => {
                const one = f[id];
                const c = one ? state.c[one.c] : null;
                return { id, ...NALEZY[id], art: nalezArt(id), have: Boolean(one), day: one ? one.d : '', who: c ? c.name || (SPECIES[c.sp] ? SPECIES[c.sp].short : '') : '' };
            });
            return { list, have: list.filter(one => one.have).length, done: nalezyDone(state), reward: NALEZY_REWARD };
        };
        return {
            NALEZY, NALEZY_IDS, NALEZY_REWARD, NALEZ_CHANCE, NALEZ_FIRST, NALEZ_SURE, cleanNalezy, dropNalezy, mergeNalezy, nalezArt, nalezyDone, nalezyView,
            noteNalezy, settleNalezy, shiftNalezy
        };
    };
    return { create, NALEZY, NALEZY_IDS, NALEZY_REWARD };
});
