// Zajímavost dne v prohlížečových testech: vlastní soubor měsíce (data/zajimavosti/<MM>.json) jen s jedním dnem. Bez mudrlant.faktTest
// hra v automatických testech zajímavost nenačítá (app.js factAllowed), ať skutečné texty nemění úvod ostatním testům podle dne.
const KEY = 'mudrlant.faktTest';
const PATH = /\/data\/zajimavosti\/\d{2}\.json$/;
// Obsah souboru měsíce: day = „RRRR-MM-DD“, fact = zajímavost toho dne
const monthOf = (day, fact) => ({ [day.slice(8)]: fact });
const FACT = {
    year: 1922, title: 'Objev hrobky Tutanchamona', text: 'V roce 1922 objevil Howard Carter vchod do hrobky faraona Tutanchamona.',
    url: 'https://cs.wikipedia.org/wiki/Tutanchamon', page: 'Tutanchamon', category: 'věda a technika'
};
// Nejdelší text (430 znaků) a titulek (55 znaků), jaké pravidla dovolí (scripts/zajimavosti.js), a dlouhý název článku
const LONGEST = {
    ...FACT, title: 'Schod v písku dovedl archeologa k hrobce faraona Egypta',
    text: 'V roce 1922 našel britský archeolog Howard Carter v egyptském Údolí králů schod, který vedl k zapomenuté hrobce faraona Tutanchamona. Hledal ji pět let a lord Carnarvon, který výpravu platil, už chtěl skončit. Schod prý objevil chlapec, který dělníkům nosil vodu. Za zazděnými dveřmi leželo přes 5 000 předmětů, mezi nimi zlatá maska těžká 10 kilogramů a dýka z meteoritu. Vyklízení čtyř místností trvalo týmu odborníků deset let.',
    page: 'Mezinárodní výstava dekorativních umění a průmyslu'
};
module.exports = { KEY, PATH, FACT, LONGEST, monthOf };
