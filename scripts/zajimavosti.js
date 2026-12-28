// Pravidla textů zajímavosti dne (docs/sovicka/159-zajimavosti.md) a jejich vložení do hry. Stejná pravidla hlídá tests/zajimavosti.test.js.
//   node scripts/zajimavosti.js                          zkontroluje, co je ve hře (data/zajimavosti a docs/zajimavosti-zdroje)
//   node scripts/zajimavosti.js --vloz <složka> [MM …]   vezme <složka>/<MM>.json a <MM>-zdroje.json, zkontroluje a zapíše do hry.
//                                                        Měsíc s chybou se nezapíše, ostatní ano
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const Zajimavost = require('../zajimavost.js');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data', 'zajimavosti');
const SOURCES = path.join(ROOT, 'docs', 'zajimavosti-zdroje');
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTHS = DAYS.map((_, i) => String(i + 1).padStart(2, '0'));
const CATEGORIES = ['věda a technika', 'kultura a umění', 'sport', 'příroda a objevy', 'politika a státy', 'významné osobnosti', 'společnost a každodenní život'];
const FIELDS = ['year', 'title', 'text', 'url', 'page', 'category'];
const TITLE_MAX = 55;
const TEXT_MIN = 220;
const TEXT_MAX = 430;
const LAST_YEAR = 2025; // rok před první sadou, další sada ho posune
// Středník, tři tečky, dlouhá pomlčka, odkazy, značky a emoji
const FORBIDDEN = /;|…|\.\.\.|—|https?:|www\.|["*#_<>[\]{}|\\]|\p{Extended_Pictographic}/u;
// Text se čte každý rok znovu: nic, co platí jen v roce, kdy vznikl
const TIMED = /před \d[\d\s]* (?:lety|roky)|před (?:rokem(?!\s\d)|sto lety|padesáti lety|dvěma sty lety)|letos|letošní|(?<!\p{L})v?loni(?!\p{L})|(?:dodnes|dosud) nepřekon|v současnosti|v současné době|nejnovější|(?:stále|dodnes) žije|zatím poslední|Věděli jste/iu;
const daysOf = (mm) => Array.from({ length: DAYS[mm - 1] }, (_, i) => String(i + 1).padStart(2, '0'));
// 29. únor musel v roce události existovat (do roku 1582 juliánský kalendář)
const leap = (year) => year % 4 === 0 && (year < 1582 || year % 100 !== 0 || year % 400 === 0);
const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (error) { return ''; } };

const checkFact = (id, fact) => {
    const errors = [];
    const err = (text) => errors.push(`${id} ${text}`);
    const title = String(fact.title || '');
    const text = String(fact.text || '');
    const extra = Object.keys(fact).filter(key => !FIELDS.includes(key));
    if (extra.length) err(`navíc pole ${extra.join(', ')}`);
    if (!Number.isInteger(fact.year) || fact.year < 1 || fact.year > LAST_YEAR) err(`rok ${fact.year}`);
    else if (id === '02-29' && !leap(fact.year)) err(`rok ${fact.year} neměl 29. únor`);
    if (!title || title.length > TITLE_MAX || /[.!]$/.test(title)) err(`titulek má ${title.length} znaků (nejvýš ${TITLE_MAX}, bez tečky): ${title}`);
    if (text.length < TEXT_MIN || text.length > TEXT_MAX) err(`text má ${text.length} znaků (${TEXT_MIN} až ${TEXT_MAX})`);
    for (const value of [title, text]) if (value !== value.trim() || /\s{2}|\n/.test(value)) err('mezery navíc');
    const sign = `${title} ${text}`.match(FORBIDDEN);
    if (sign) err(`zakázaný znak „${sign[0]}“`);
    const timed = `${title} ${text}`.match(TIMED);
    if (timed) err(`platí jen v roce čtení: „${timed[0]}“`);
    if (!text.includes(String(fact.year))) err(`v textu není rok ${fact.year}`);
    if (!Zajimavost.URL_RE.test(fact.url || '')) err(`odkaz ${fact.url}`);
    if (!fact.page) err('chybí název článku');
    if (!CATEGORIES.includes(fact.category)) err(`kategorie ${fact.category}`);
    if (!errors.length && !Zajimavost.valid(fact)) err('hra ji nepřijme (zajimavost.js valid)');
    return errors;
};
const checkSources = (id, item) => {
    if (!item || !Array.isArray(item.sources) || item.sources.length < 2) return [`${id} chybí dva zdroje`];
    const errors = [];
    const hosts = item.sources.map(source => host(source && source.url));
    if (hosts.some(name => !name) || !hosts.some(name => !/wikipedia|wikidata|wikiwand|dbpedia/.test(name))) errors.push(`${id} chybí zdroj mimo Wikipedii (${hosts.join(', ')})`);
    if (item.sources.some(source => !source || typeof source.says !== 'string' || source.says.length < 15)) errors.push(`${id} zdroj bez obsahu`);
    return errors;
};
// Jeden měsíc: missing = dny bez textu, errors = všechno ostatní. Pestrost kategorií se počítá, až když je měsíc celý
const checkMonth = (mm, data, sources) => {
    const missing = [];
    const errors = Object.keys(data).filter(day => !daysOf(mm).includes(day)).map(day => `${mm}-${day} takový den není`);
    const counts = Object.fromEntries(CATEGORIES.map(name => [name, 0]));
    let row = 0;
    let last = '';
    for (const day of daysOf(mm)) {
        const id = `${mm}-${day}`;
        const fact = data[day];
        if (!fact) { missing.push(id); row = 0; last = ''; continue; }
        errors.push(...checkFact(id, fact), ...checkSources(id, sources[day]));
        if (fact.category in counts) counts[fact.category]++;
        row = fact.category === last ? row + 1 : 1;
        last = fact.category;
        if (row > 2) errors.push(`${id} třetí stejná kategorie za sebou`);
    }
    if (!missing.length) for (const [name, count] of Object.entries(counts)) if (count < 3 || count > 7) errors.push(`${mm} kategorie ${name}: ${count}× (3 až 7)`);
    return { missing, errors, counts };
};
// Opakování napříč celým rokem: months = { '01': data, … }. Chyba je stejný titulek, text nebo stejný článek se stejným rokem (tatáž událost
// podruhé). Stejný článek s jiným rokem je jiná událost (Karel IV. se narodil i zemřel), to je jen upozornění (notes)
const checkRepeats = (months) => {
    const errors = [];
    const notes = [];
    const look = (keyOf, name, list) => {
        const seen = new Map();
        for (const [mm, data] of Object.entries(months)) for (const [day, fact] of Object.entries(data)) {
            const key = String(keyOf(fact)).toLocaleLowerCase('cs');
            if (seen.has(key)) list.push(`${mm}-${day} stejný ${name} jako ${seen.get(key)}: ${fact.page} (${fact.title})`);
            else seen.set(key, `${mm}-${day}`);
        }
    };
    look(fact => fact.title, 'titulek', errors);
    look(fact => fact.text, 'text', errors);
    look(fact => `${fact.page} ${fact.year}`, 'článek a rok', errors);
    look(fact => fact.page, 'článek', notes);
    return { errors, notes: notes.filter(note => !errors.some(error => error.startsWith(note.slice(0, 5)))) };
};
const readJson = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {});
const load = () => ({
    months: Object.fromEntries(MONTHS.map(mm => [mm, readJson(path.join(DATA, `${mm}.json`))])),
    sources: Object.fromEntries(MONTHS.map(mm => [mm, readJson(path.join(SOURCES, `${mm}.json`))]))
});
// Jeden den = jeden řádek, dny popořadě (změna jednoho textu je v historii vidět jako jeden řádek)
const lines = (mm, data) => `{\n${daysOf(mm).filter(day => data[day]).map(day => `"${day}":${JSON.stringify(data[day])}`).join(',\n')}\n}\n`;
const save = (mm, data, sources) => {
    for (const [dir, value] of [[DATA, data], [SOURCES, sources]]) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `${mm}.json`), lines(mm, value)); }
};

if (require.main === module) {
    const [mode, from, ...only] = process.argv.slice(2);
    if (mode && (mode !== '--vloz' || !from)) { console.error('Použití: node scripts/zajimavosti.js [--vloz <složka> [MM …]]'); process.exit(2); }
    let bad = 0;
    const report = (list) => { for (const text of list) console.log(`CHYBA ${text}`); bad += list.length; };
    if (mode) {
        for (const mm of only.length ? only : MONTHS) {
            const file = path.join(from, `${mm}.json`);
            if (!fs.existsSync(file)) { report([`${mm}: soubor ve složce není, ve hře zůstává dosavadní měsíc`]); continue; }
            const data = readJson(file);
            const sources = readJson(path.join(from, `${mm}-zdroje.json`));
            const { missing, errors } = checkMonth(mm, data, sources);
            report(errors);
            const [before, sourcesBefore] = [DATA, SOURCES].map(dir => readJson(path.join(dir, `${mm}.json`)));
            const changed = (now, was) => daysOf(mm).filter(day => JSON.stringify(now[day]) !== JSON.stringify(was[day])).length;
            const what = `změněných textů ${changed(data, before)}, zdrojů ${changed(sources, sourcesBefore)}`;
            if (!errors.length) save(mm, data, sources);
            console.log(`${mm}: ${errors.length ? 'NEZAPSÁNO, ve hře zůstává dosavadní měsíc' : 'zapsáno'}, dnů ${Object.keys(data).length}, chybí ${missing.length}, ${what}`);
        }
    }
    const { months, sources } = load();
    const missing = [];
    for (const mm of MONTHS) { const found = checkMonth(mm, months[mm], sources[mm]); missing.push(...found.missing); if (!mode) report(found.errors); }
    const repeats = checkRepeats(months);
    report(repeats.errors);
    for (const note of repeats.notes) console.log(`POZOR ${note}`);
    if (missing.length) console.log(`Ve hře chybí ${missing.length} dnů: ${missing.join(' ')}`);
    console.log(bad ? `chyb: ${bad}` : missing.length ? 'co je, je v pořádku' : 'všech 366 dnů je v pořádku');
    process.exitCode = bad || missing.length ? 1 : 0;
}

module.exports = { DATA, SOURCES, DAYS, MONTHS, CATEGORIES, FIELDS, TITLE_MAX, TEXT_MIN, TEXT_MAX, daysOf, checkFact, checkSources, checkMonth, checkRepeats, load, lines };
