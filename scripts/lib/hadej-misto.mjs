// Hádej: kontinenty a státy bez sporů. Pomocníci pro scripts/build-hadej.mjs.
// Kontinent se bere z tabulky států (data/countries.json) a u Evropy, států na dvou kontinentech a zámoří se ověří polohou.
// Kde se tabulka a poloha neshodnou, nebo místo leží v pásmu, o kterém se vedou spory (Kavkaz, Kypr, Bospor), vrací null: věc pak
// otázku na kontinent nedostane, nebo se do hry vůbec nedostane.

// Širší Evropa a jasná Evropa (stejné hranice jako quiz-core.js)
const isInEurope = (lat, lon) => lat >= 34 && lat <= 82 && lon >= -32 && lon <= 69 && !(lon > 60 && lat < 69);
const isClearlyEurope = (lat, lon) => isInEurope(lat, lon) && lat >= 35
    && !(lat < 42.3 && lon > 26 && !(lat > 40.6 && lon < 29.01)) && !(lon > 40 && lat < 44) && !(lon > 50 && lat < 51.5);
// Kontinent mimo Evropu podle polohy (quiz-core.js continentAt)
const continentAt = (lat, lon) => {
    if (isInEurope(lat, lon)) return 'EU';
    if (lat > 50 && (lon > 60 || lon < -168)) return 'AS';
    if ((lon > 110 || lon < -120) && lat < 25) return 'OC';
    if (lon < -25) return lat > 13 || (lat > 11 && lon > -72) || (lat > 7 && lon < -77) ? 'NA' : 'SA';
    if (lat < 37 && lon >= -26 && (lon < 60 || lat < -5 && lon < 80) && !(lon > 34 && lat > 12) && !(lon > 25 && lat > 32)) return 'AF';
    return 'AS';
};

// Státy, u kterých se nedá jednoznačně říct, zda leží v Evropě (Gruzie, Arménie, Ázerbájdžán, Kypr), a Východní Timor (Asie, nebo Oceánie)
export const AMBIGUOUS_STATES = new Set(['Q230', 'Q399', 'Q227', 'Q229', 'Q574']);
// Státy na dvou kontinentech: odpověď je oba kontinenty (Rusko leží v Evropě i v Asii)
export const TWO_CONTINENTS = { Q159: 'EU+AS', Q43: 'AS+EU', Q232: 'AS+EU', Q79: 'AF+AS', Q252: 'AS+OC' };

// Kontinent místa v jednom státě podle polohy. null = sporné (hranice Evropy, nesoulad tabulky a polohy, zámoří jinde)
export const continentOfPoint = (countries, countryQ, lat, lon) => {
    if (!countryQ || AMBIGUOUS_STATES.has(countryQ) || !countries[countryQ]) return null;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    const inEurope = isInEurope(lat, lon);
    const clear = isClearlyEurope(lat, lon);
    if (inEurope !== clear) return null;
    const byPoint = clear ? 'EU' : continentAt(lat, lon);
    if (TWO_CONTINENTS[countryQ]) return TWO_CONTINENTS[countryQ].split('+').includes(byPoint) ? byPoint : null;
    return byPoint === countries[countryQ].continent ? byPoint : null;
};

// Kontinent věci podle seznamu států (díla, jídla): všechny státy na jednom kontinentu = ten kontinent, Evropa a jiné = 'cast'
// Vrací { codes: [...], unsure } – unsure = některý stát nebo území je sporné nebo neznámé
const HISTORIC = {
    EU: ['Anglie', 'Skotsko', 'Wales', 'Čechy', 'Morava', 'Československo', 'Třetí Československá republika', 'Protektorát Čechy a Morava', 'Uhersko',
        'Rakousko-Uhersko', 'Rakouské císařství', 'Franská říše', 'jižní Německo', 'Sardinie', 'Korsika', 'Skandinávie', 'Balkán', 'Jihovýchodní Evropa',
        'Výmarská republika', 'Německá demokratická republika', 'Spolková republika Německo', 'Západní Německo', 'starověké Řecko', 'Starověké Řecko',
        'Litevské velkoknížectví', 'Kyjevská Rus', 'Ukrajinská sovětská socialistická republika', 'Pruské království', 'Jugoslávie',
        'Socialistická federativní republika Jugoslávie', 'Benátská republika', 'Polsko-litevská unie', 'Bavorské království', 'Saské království',
        'Württemberské království', 'Sicílie', 'Království obojí Sicílie', 'Papežský stát', 'Toskánské velkovévodství', 'Habsburská monarchie',
        'Rakouské arcivévodství', 'Spojené království Velké Británie a Irska', 'Království Velké Británie', 'Anglické království', 'Skotské království',
        'Francouzské království', 'Španělské království', 'Nizozemská republika', 'Dánsko-Norsko', 'Severní Irsko', 'Bavorsko', 'Prusko'],
    AS: ['Perská říše', 'Persis', 'Střední východ', 'Blízký východ', 'Levanta', 'Střední Asie', 'jihovýchodní Asie', 'Indický subkontinent',
        'Arabský poloostrov', 'Korea', 'Hongkong', 'Tchaj-wan', 'Britská Indie', 'Japonské císařství', 'Čchingská říše', 'Mughalská říše', 'Mezopotámie'],
    AF: ['starověký Egypt', 'Starověký Egypt', 'Maghreb'],
    NA: ['Mezoamerika', 'Karibik', 'Severní Amerika', 'Long Island', 'Curaçao', 'Portoriko'],
    OC: ['Havaj']
};
const HISTORIC_BY_NAME = new Map(Object.entries(HISTORIC).flatMap(([code, names]) => names.map(name => [name, code])));
// Státy podle českého jména: kontinent (sporné státy null, státy na dvou kontinentech jen když žádný není Evropa)
export const continentByName = (countries) => {
    const map = new Map();
    for (const [q, country] of Object.entries(countries)) {
        if (AMBIGUOUS_STATES.has(q)) map.set(country.name, null);
        else if (TWO_CONTINENTS[q]) map.set(country.name, TWO_CONTINENTS[q].includes('EU') ? null : 'NOT_EU');
        else map.set(country.name, country.continent);
    }
    for (const [name, code] of HISTORIC_BY_NAME) if (!map.has(name)) map.set(name, code);
    return map;
};
// Odpověď na Pocházíš z Evropy? podle seznamu zemí: 1, 0, 'cast' (Evropa i jinde) nebo undefined (sporné nebo neznámé)
export const europeOfLands = (byName, lands) => {
    const list = (Array.isArray(lands) ? lands : String(lands || '').split(', ')).map(s => String(s).trim()).filter(Boolean);
    if (!list.length) return undefined;
    const codes = list.map(name => (byName.has(name) ? byName.get(name) : undefined));
    if (codes.some(code => code === undefined || code === null)) return undefined;
    const eu = codes.filter(code => code === 'EU').length;
    return eu === codes.length ? 1 : eu === 0 ? 0 : 'cast';
};
