// Místa uvnitř státu, která v popisu prozradí stát (Apple „se sídlem v Kalifornii“ u otázky Ze které země firma pochází?):
// regiony (státy USA, provincie, spolkové země), velká města, hlavní města, závislá území (Havaj, Portoriko) a české kraje,
// historické země a města nad 50 000 obyvatel. Zdroj je data/vlajky.json (české názvy a stát v poli co), výsledek jde do
// data/countries.json jako places; quiz-core.js censorCountry je u otázky na stát zakryje (PLACES_FROM, tests/mista-statu.test.js).
const CZECH_CITY_POP = 50000;
// Krátká jména, která jsou i běžným českým slovem na začátku věty (Most přes řeku, Malé ostrovy): zakrytí by bralo i jiný význam
const HOMONYMS = new Set(['Most', 'Male']);

// Více hlavních měst v jednom poli (Bloemfontein, Pretorie, Kapské Město) a dovětek za čárkou (Washington, D.C.): jen části
// s aspoň třemi písmeny, bez závorek
// Zkratka za čárkou (D.C.) patří k celému jménu: přidá se i celé (Washington, D.C.), ať po zakrytí Washingtonu nezůstane
const namesOf = (value) => {
    const name = String(value || '').replace(/\s*\([^)]*\)/g, '').trim();
    const parts = name.split(/,\s*/).map(part => part.trim());
    const kept = parts.filter(part => (part.match(/\p{L}/gu) || []).length >= 3);
    return parts.some(part => /^(?:\p{Lu}\.){1,3}$/u.test(part)) ? [name, ...kept] : kept;
};

const placeNamesOf = (item) => {
    if (item.c === 'regiony' || item.c === 'mesta') return namesOf(item.n);
    if (item.c === 'uzemi') return item.ty === 'území' ? namesOf(item.n) : [];
    if (item.c === 'vlajka') return namesOf(item.f && item.f.cap);
    if (item.c === 'cesko') {
        const f = item.f || {};
        return item.ty === 'kraj' || item.ty === 'historická země' || (item.ty === 'město' && f.pop >= CZECH_CITY_POP) ? namesOf(item.n) : [];
    }
    return [];
};

// countries = { Q30: { name, … } }, items = položky data/vlajky.json; vrátí kopii countries s places (seřazené, bez opakování).
// Místo se jménem některého státu (i vlastního) se vynechá: název státu zakrývá censorCountry sám a cizí stát je možnost otázky
export const withCountryPlaces = (countries, items) => {
    const countryNames = new Set(Object.values(countries).map(country => country.name.toLocaleLowerCase('cs')));
    const places = {};
    for (const item of items) {
        const co = item.co || [];
        if (co.length !== 1 || !countries[co[0]]) continue;
        for (const name of placeNamesOf(item)) {
            if (HOMONYMS.has(name) || countryNames.has(name.toLocaleLowerCase('cs'))) continue;
            (places[co[0]] = places[co[0]] || new Set()).add(name);
        }
    }
    const result = {};
    for (const [qid, country] of Object.entries(countries)) {
        const { places: _old, ...rest } = country;
        result[qid] = places[qid] ? { ...rest, places: [...places[qid]].sort((a, b) => a.localeCompare(b, 'cs')) } : rest;
    }
    return result;
};
