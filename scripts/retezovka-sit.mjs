// Ruční síť známých věcí pro Řetězovku (scripts/retezovka-sit/*.txt) a typy vazeb s otázkami. Čte ji build-retezovka-hotove.mjs a test.
//
// Zápis sítě: „## typ [cz]“ začíná oddíl (cz = české věci: nesprávné možnosti se berou přednostně z českých), řádek „Levá = pravá; pravá“ je
// víc vazeb. Před pravou stranou: * vazba, kterou zná skoro každý, nic = zná ji většina, ! = těžší, + = pravda, na kterou se otázka
// nedělá (jen hlídá, aby se nedostala mezi nesprávné možnosti). „Jméno@druh“ rozliší stejná jména (Hamlet hra a postava), {věta} doplní
// vysvětlení. U rolí je pravá strana „Herec:Postava“. Tvary jmen, zobrazované názvy a pády míst jsou v tvary.txt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const Chain = require('../chain.js');
const DIR = path.join(ROOT, 'scripts', 'retezovka-sit');
const normed = new Map();
export const norm = (text) => {
    const from = String(text || '');
    let done = normed.get(from);
    if (done === undefined) {
        done = from.toLocaleLowerCase('cs').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
        if (normed.size > 300000) normed.clear();
        normed.set(from, done);
    }
    return done;
};

// --- Druhy věcí ---
// data = kde hledat fotku a úvod (téma a kategorie), icon = druh pro obrazovku (KIND_ICON v chain.js), common = obecné jméno (uprostřed věty
// malým písmenem)
const PEOPLE = [['literatura', 'spisovatele', 'writer'], ['film', 'herci', 'actor'], ['film', 'reziseri', 'director'], ['hudba', 'skladatele', 'composer'], ['hudba', 'hudebnici', 'musician'],
    ['umeni', 'umelci', 'artist'], ['architektura', 'architekti', 'architect'], ['sport', 'sportovci', 'athlete'], ['historie', 'panovnik', 'ruler'], ['historie', 'statnik', 'statesman'],
    ['historie', 'osobnost', 'figure'], ['fyzika', 'fyzici', 'physicist'], ['fyzika', 'astronomove', 'astronomer'], ['chemie', 'chemici', 'chemist'], ['technika', 'vynalezci', 'inventor'],
    ['literatura', 'filozofove', 'philosopher'], ['mytologie', 'svetci', 'figure'], ['umeni', 'fotografove', 'artist'], ['umeni', 'ilustratori', 'artist'], ['umeni', 'moda', 'artist'], ['umeni', 'design', 'artist'],
    ['jidlo', 'kuchari', 'chef'], ['biologie', 'lekari', 'chemist'], ['historie', 'pirati', 'figure'], ['historie', 'archeologie', 'figure']];
const PLACES = [['architektura', 'stavby', 'landmark'], ['architektura', 'hrady', 'landmark'], ['architektura', 'mrakodrapy', 'landmark'], ['architektura', 'mosty', 'landmark'], ['zemepis', 'stavba', 'landmark'],
    ['zemepis', 'dedictvi', 'landmark'], ['zemepis', 'priroda', 'region'], ['technika', 'stavby', 'facility'], ['sport', 'sportoviste', 'stadium'], ['umeni', 'sochy', 'artwork'], ['zemepis', 'mesto', 'city'], ['mytologie', 'zahady', 'region'],
    ['historie', 'tradice', 'region'], ['geologie', 'utvary', 'region']];
const ANIMALS = [['biologie', 'savci', 'species'], ['biologie', 'ptaci', 'species'], ['biologie', 'plazi', 'species'], ['biologie', 'ryby', 'species'], ['biologie', 'hmyz', 'species'], ['biologie', 'bezobratli', 'species'], ['biologie', 'pravek', 'species'], ['biologie', 'plemena', 'breed']];
const FOOD = ['pokrmy', 'sladkosti', 'syry', 'alkohol', 'napoje', 'koreni', 'zelenina', 'ovoce'].map(c => ['jidlo', c, 'food']);
export const KINDS = {
    obor: { data: [], icon: 'style', common: true },
    stoleti: { data: [], icon: 'period' },
    leta: { data: [], icon: 'period' },
    surovina: { data: [], icon: 'food', common: true },
    zanr: { data: [], icon: 'style', common: true },
    mesicroku: { data: [], icon: 'period', common: true },
    cislo: { data: [], icon: 'games' },
    cena: { data: [], icon: 'prize', common: false },
    osoba: { data: PEOPLE, icon: 'figure' },
    postava: { data: [['literatura', 'postavy', 'character'], ['mytologie', 'recka', 'myth'], ['mytologie', 'severska', 'myth'], ['mytologie', 'egyptska', 'myth'], ['mytologie', 'slovanska', 'myth'], ['mytologie', 'bytosti', 'myth'], ['mytologie', 'svetci', 'myth'], ['mytologie', 'keltska', 'myth'], ['mytologie', 'indicka', 'myth'], ['mytologie', 'nabozenstvi', 'myth'], ['film', 'komiksy', 'character']], icon: 'character' },
    kniha: { data: [['literatura', 'dila', 'book'], ['literatura', 'hry', 'book'], ['literatura', 'pohadky', 'book']], icon: 'book' },
    film: { data: [['film', 'filmy', 'film'], ['film', 'animovane', 'film']], icon: 'film' },
    serial: { data: [['film', 'serialy', 'film'], ['film', 'vecernicky', 'film'], ['film', 'komiksy', 'film'], ['film', 'animovane', 'film'], ['film', 'porady', 'film']], icon: 'film' },
    kapela: { data: [['hudba', 'kapely', 'band']], icon: 'band' },
    pisen: { data: [], icon: 'music' },
    skladba: { data: [['hudba', 'dila', 'music'], ['hudba', 'opery', 'music']], icon: 'music' },
    nastroj: { data: [], icon: 'music', common: true },
    tanec: { data: [['hudba', 'tance', 'music']], icon: 'music', common: true },
    sport: { data: [['sport', 'sporty', 'athlete']], icon: 'athlete', common: true },
    klub: { data: [['sport', 'kluby', 'club']], icon: 'club' },
    stadion: { data: [['sport', 'sportoviste', 'stadium']], icon: 'stadium' },
    akce: { data: [], icon: 'games' },
    olympiada: { data: [['sport', 'olympiady', 'games']], icon: 'games' },
    hra: { data: [['sport', 'videohry', 'games'], ['sport', 'deskove', 'games']], icon: 'games' },
    firma: { data: [['technika', 'firmy', 'company'], ['technika', 'auta', 'company']], icon: 'company' },
    vyrobek: { data: [], icon: 'product' },
    zeme: { data: [['zemepis', 'stat', 'country'], ['historie', 'rise', 'realm']], icon: 'country', geo: true },
    kontinent: { data: [], icon: 'region', geo: true },
    mesto: { data: [['zemepis', 'mesto', 'city']], icon: 'city', geo: true },
    reka: { data: [['zemepis', 'reka', 'river']], icon: 'river' },
    more: { data: [['zemepis', 'jezero', 'lake']], icon: 'lake' },
    jezero: { data: [['zemepis', 'jezero', 'lake']], icon: 'lake' },
    hora: { data: [['zemepis', 'hora', 'peak']], icon: 'peak' },
    pohori: { data: [['zemepis', 'hora', 'range'], ['zemepis', 'priroda', 'range']], icon: 'range' },
    ostrov: { data: [['zemepis', 'ostrov', 'island']], icon: 'island' },
    misto: { data: PLACES, icon: 'landmark' },
    udalost: { data: [], icon: 'battle' },
    rok: { data: [], icon: 'period' },
    teleso: { data: [['fyzika', 'vesmir', 'planet']], icon: 'planet' },
    mise: { data: [['fyzika', 'mise', 'invention']], icon: 'planet' },
    prvek: { data: [['chemie', 'prvky', 'element']], icon: 'element', common: true },
    material: { data: [['chemie', 'materialy', 'element'], ['geologie', 'kameny', 'gem'], ['geologie', 'nerosty', 'mineral'], ['geologie', 'horniny', 'mineral']], icon: 'mineral', common: true },
    zvire: { data: ANIMALS, icon: 'species', common: true },
    rostlina: { data: [['biologie', 'rostliny', 'species'], ['biologie', 'houby', 'species']], icon: 'species', common: true },
    jidlo: { data: FOOD, icon: 'food', common: true },
    dilo: { data: [['umeni', 'obrazy', 'artwork'], ['umeni', 'sochy', 'artwork']], icon: 'artwork' },
    sloh: { data: [['architektura', 'slohy', 'style'], ['umeni', 'smery', 'movement']], icon: 'style', common: true },
    jazyk: { data: [], icon: 'book', common: true },
    pojem: { data: [], icon: 'invention', common: true },
    popis: { data: [], icon: 'invention', phrase: true }
};
// Stejné jméno u těchto druhů je jedna věc (osobnost je osobnost, ať je v síti jako herec, nebo jako panovník)
const SAME = { umelec: ['kapela', 'osoba'] };

// --- Slova ---
const lower = (text) => text.charAt(0).toLocaleLowerCase('cs') + text.slice(1);
// Jméno uprostřed věty: obecné malým písmenem, vlastní jména, značky a zkratky zůstávají (GPS, Wi-Fi, Morseova abeceda, Clark Kent)
const LOWER_FIRST = /^(?:Svat[ýáé]|Pivo|Boeuf|Palačinky|Rallye|Věnec|Strýček|Karneval|Bankovka|Koník|Kachna|Kyblík|Baobab) /u;
// Obecné slovo před vlastním jménem nebo zkratkou je uprostřed věty malým písmenem (raketa V2, kůň Převalského, zakladatel ODS)
const COMMON_FIRST = /^(?:Auto|Domov|Dům|Dvoušroubovice|Galaxie|Hádanka|Hlas|Hněv|Hrob|Chorvatský|Kladivo|Klub|Komorník|Kůň|Kytarista|Lebka|Letci|Letoun|Lokomotiva|Loď|Malíř|Malý|Manžel|Manželka|Maskot|Meč|Město|Modrá|Náčelník|Nápis|Objev|Objevení|Odděluje|Otec|Palác|Panenka|Paprsky|Pastýř|Pistole|Poručík|Primář|Princezna|Program|Pronásledovatel|Přezdívka|Pád|Raketa|Režisér|Rod|Sbor|Sonda|Sopka|Spojuje|Stavebnice|Stavitel|Stíhačka|Test|Tramvaj|Tužka|Tvář|Únos|Varoval|Věže|Vítěz|Vládce|Vykopávky|Vznik|Vysloužilec|Zabil|Zakladatel|Založení|Žena|Život|Čtyřhranka|Česk[áý]|Stěna|Smrt|Konec|Filmový|Dar|Televizní) \p{Lu}/u;
const midOf = (text, proper) => (proper || text.length <= 2 || /^[^\s]+\p{Lu}/u.test(text) || /^\p{Lu}[\p{Ll}]+(?:ova|ův|ovo) /u.test(text) || (/^\p{Lu}[\p{L}-]+,? \p{Lu}/u.test(text) && !LOWER_FIRST.test(text) && !COMMON_FIRST.test(text)) ? text : lower(text));
const upper = (text) => text.charAt(0).toLocaleUpperCase('cs') + text.slice(1);
const q = (text) => `„${text}“`;
const outOf = (word) => `${/^[szšž]/i.test(word) ? 'ze' : 'z'} ${word}`;
const outOfTongue = (node) => (/ina$/.test(node.mid) ? outOf(node.mid.replace(/ina$/, 'iny')) : `z jazyka ${node.mid}`);
const lake = (node) => (/jezero|pleso|oko$|^loch|^lago|see$/i.test(node.name) ? node.name : `jezero ${node.name}`);
const spot = (node) => node.in || `na místě ${node.name}`;
// Sloveso podle čísla: Španělské schody se nacházejí, Louvre se nachází (množná jména jsou v tvary.txt v oddílu „mnozne“)
const count = (node, one, many) => (node.plural ? many : one);

// --- Typy vazeb ---
// l, r = druh levé a pravé strany („?“ = podle jména odjinud ze sítě, jinak druh za lomítkem), domain = okruh. fwd(a, b) = otázka na pravou
// stranu, rev(b, a) = otázka na levou, why = věta po odpovědi. hard = přirážka k obtížnosti, expert = odborná vazba (nejvýš jedna v řetězu, jen
// v článcích 6 a 7), origin = „odkud pochází“ (nejvýš jedna v řetězu), place = místní otázka (jména možností bez měst a zemí), noFwd / noRev = směr
// se nepoužívá, group = druh otázky pro střídání.
const T = {};
const type = (id, info) => { T[id] = { id, hard: 0, ...info }; };
const about = (node) => (node.kind === 'osoba' || node.kind === 'postava' ? `ke jménu ${node.name}` : `k pojmu ${node.mid}`);
type('autor', { l: 'osoba', r: 'kniha', domain: 'literatura', fwd: a => `Které dílo ${a.v('napsal')} ${a.name}?`, rev: b => `Kdo napsal dílo ${b.name}?`, why: (a, b) => `Dílo ${b.name} ${a.v('napsal')} ${a.name}${b.year ? ` (${b.yearText})` : ''}.` });
type('postava', { l: 'kniha', r: 'postava', domain: 'literatura', fwd: a => `Která postava patří do díla ${a.name}?`, rev: b => `Do kterého díla ${count(b, 'patří postava', 'patří postavy')} ${b.name}?`, why: (a, b) => `${b.name} ${count(b, 'je postava', 'jsou postavy')} z díla ${a.name}${a.author ? `, autor: ${a.author}` : ''}.` });
type('tvurce', { l: 'osoba', r: 'postava', domain: 'literatura', fwd: a => `Kterou postavu ${a.v('vymyslel')} ${a.name}?`, rev: b => `Kdo vymyslel postav${b.sex === 'p' ? 'y' : 'u'} jménem ${b.name}?`, why: (a, b) => `Postav${b.sex === 'p' ? 'y' : 'u'} jménem ${b.name} ${a.v('vymyslel')} ${a.name}.` });
type('rezie', { l: 'osoba', r: 'film', domain: 'film', fwd: a => `Který film ${a.v('natočil')} ${a.name}?`, rev: b => `Kdo natočil film ${b.name}?`, why: (a, b) => `Film ${b.name}${b.year ? ` z roku ${b.year}` : ''} ${a.v('natočil')} ${a.name}.` });
type('filmherec', { l: 'film', r: 'osoba', domain: 'film', fwd: (a, b, e) => (e.main ? `Kdo hrál hlavní roli ve filmu ${a.name}?` : `Kdo hrál jednu z hlavních rolí ve filmu ${a.name}?`), rev: (b, a, e) => `Ve kterém filmu ${b.v('hrál')} ${e.main ? 'hlavní roli' : 'jednu z hlavních rolí'} ${b.name}?`, why: (a, b, e) => `Ve filmu ${a.name}${a.year ? ` (${a.year})` : ''} ${b.v('hrál')} ${b.name}${e.role ? `, role: ${e.role}` : ''}.` });
type('filmpostava', { l: 'film', r: 'postava', domain: 'film', fwd: a => `Která postava vystupuje ve filmu ${a.name}?`, rev: b => `Do kterého filmu patří ${b.name}?`, why: (a, b, e) => `${b.name} patří do filmu ${a.name}${a.year ? ` z roku ${a.year}` : ''}${e.actor ? `, v této roli: ${e.actor}` : ''}.` });
// Postava, po které se film jmenuje (Robin Hood ve filmu Robin Hood (2010))
const titleRole = (a, e) => Boolean(e.film) && e.film.replace(/ \(\d{4}\)$/, '') === a.name;
type('role', { l: 'postava', r: 'osoba', domain: 'film', fwd: (a, b, e) => (titleRole(a, e) ? `Kdo hrál hlavní roli ve filmu ${e.film}?` : e.film ? `Kdo hrál ve filmu ${e.film} postavu jménem ${a.name}?` : `Kdo hrál postavu jménem ${a.name}?`), rev: b => `Kterou postavu ${b.v('hrál')} ${b.name}?`, why: (a, b, e) => (titleRole(a, e) ? `Ve filmu ${e.film} ${b.v('hrál')} hlavní roli ${b.name}.` : e.film ? `Ve filmu ${e.film} ${b.v('hrál')} ${b.name} postavu jménem ${a.name}.` : `Postavu jménem ${a.name} ${b.v('hrál')} ${b.name}.`) });
type('serialpostava', { l: 'serial', r: 'postava', domain: 'film', fwd: a => `Která postava patří do seriálu ${a.name}?`, rev: b => `Do kterého seriálu patří ${b.name}?`, why: (a, b) => `${b.name} patří do seriálu ${a.name}${a.year ? `, který se začal vysílat roku ${a.year}` : ''}.` });
type('predloha', { l: 'osoba', r: 'film', domain: 'literatura', hard: 0.25, fwd: a => `Který film vznikl podle ${a.sex === 'f' ? 'knihy, kterou napsala' : 'knihy, kterou napsal'} ${a.name}?`, rev: b => `Kdo napsal předlohu filmu ${b.name}?`, why: (a, b) => `Film ${b.name}${b.year ? ` z roku ${b.year}` : ''} vznikl podle předlohy, kterou ${a.v('napsal')} ${a.name}.` });
type('dej', { l: '?mesto', r: '?kniha', domain: 'literatura', fwd: a => `Který příběh se odehrává ${a.in}?`, rev: b => `Kde se odehrává ${b.kind === 'film' ? 'film' : b.kind === 'skladba' ? 'opera' : b.kind === 'serial' ? 'seriál' : 'příběh'} ${b.name}?`, why: (a, b) => `${b.kind === 'film' ? 'Film' : b.kind === 'skladba' ? 'Opera' : b.kind === 'serial' ? 'Seriál' : 'Příběh'} ${b.name} se odehrává ${a.in}.` });
type('cena', { l: 'cena', r: 'osoba', domain: 'historie', fwd: a => `Kdo získal ${a.accusative}?`, rev: b => `Které ocenění ${b.v('získal')} ${b.name}?`, why: (a, b) => `${b.name} ${b.v('získal')} ${a.accusative}.` });
// Zajímavost u jména (nemoc, zvíře, kus oblečení, sloh) může být snadná, ale neříká, že obor toho jména zná každý
const SIDE_FACTS = new Set(['smer', 'smerhudby', 'smerliteratury', 'motiv', 'nemocosoba', 'pribehvedy', 'odev', 'mazlicek', 'prezdivka']);
// Rozcestníky odvozené z dat témat (obor, století, desetiletí): jen u jmen, která už v ruční síti jsou
type('obor', { l: 'obor', r: 'osoba', domain: 'obor', hub: true, fwd: a => `Kdo se proslavil v oboru ${a.mid}?`, rev: b => `Ve kterém oboru se ${b.v('proslavil')} ${b.name}?`, why: (a, b) => `${who(b)} se ${b.v('proslavil')} v oboru ${a.mid}.` });
type('stoleti', { l: 'stoleti', loose: true, r: 'osoba', domain: 'historie', hub: true, hard: 0.25, fwd: a => `Kdo žil ${a.when}?`, rev: b => `Ve kterém století ${b.v('žil')} ${b.name}?`, why: (a, b) => `${b.name} ${b.v('žil')} v letech ${b.bornText || b.born} až ${b.died}.` });
type('leta', { l: 'leta', r: 'film', domain: 'film', hub: true, fwd: a => `Který film vznikl ${a.when}?`, rev: b => `Kdy vznikl film ${b.name}?`, why: (a, b) => `Film ${b.name} je z roku ${b.year}.` });
type('kapelaleta', { l: 'leta', r: 'kapela', domain: 'hudba', hub: true, hard: 0.25, fwd: a => `Která skupina vznikla ${a.when}?`, rev: b => `Kdy vznikla skupina ${b.name}?`, why: (a, b) => `Skupina ${b.name} vznikla roku ${b.year}.` });
// Vazby mezi okruhy (zahusteni.txt)
const WORK = { kniha: 'dílo', dilo: 'dílo', skladba: 'dílo', film: 'film', serial: 'seriál' };
const upWork = (node) => work(node).replace(/^./u, letter => letter.toLocaleUpperCase('cs'));
const work = (node) => (WORK[node.kind] ? `${WORK[node.kind]} ${node.name}` : node.phrase || ['pojem', 'popis'].includes(node.kind) ? lowerPhrase(node.name) : node.mid);
type('psaljazyk', { l: 'jazyk', r: 'osoba', domain: 'literatura', fwd: a => `Kdo psal ${a.adv}?`, rev: b => `Ve kterém jazyce ${b.v('psal')} ${b.name}?`, why: (a, b) => `${who(b)} ${b.v('psal')} ${a.adv}.` });
type('zanrfilmu', { l: 'zanr', r: 'film', domain: 'film', fwd: a => `Co z toho je ${a.mid}?`, rev: b => `Jaký žánr má film ${b.name}?`, why: (a, b) => `Film ${b.name}${b.year ? ` z roku ${b.year}` : ''} je ${a.mid}.` });
type('zanrhudby', { l: 'zanr', r: 'umelec', domain: 'hudba', fwd: a => `Kdo z nich patří k žánru ${a.mid}?`, rev: b => `Ke kterému hudebnímu žánru patří ${b.name}?`, why: (a, b) => `${b.kind === 'kapela' ? `Skupina ${b.name}` : b.name} patří k žánru ${a.mid}.` });
type('stoletiveci', { l: 'stoleti', loose: true, r: '?misto', domain: 'historie', hub: true, fwd: a => `Co z toho vzniklo ${a.when}?`, rev: b => `Ze kterého století ${count(b, 'pochází', 'pocházejí')} ${work(b)}?`, why: (a, b) => `${upWork(b)} ${count(b, 'pochází', 'pocházejí')} ${a.from}${b.year && Math.ceil(b.year / 100) === parseInt(a.name, 10) ? ` (${b.year})` : ''}.` });
type('stoletiudalosti', { l: 'stoleti', loose: true, r: 'udalost', domain: 'historie', hub: true, fwd: a => `Která událost patří do ${a.name}?`, rev: b => `Do kterého století patří událost ${q(b.name)}?`, why: (a, b) => `Událost ${q(b.name)} patří do ${a.name}.` });
type('mesic', { l: 'mesicroku', r: '?udalost', domain: 'historie', fwd: a => `Co z toho patří k měsíci ${a.mid}?`, rev: b => `Ke kterému měsíci patří ${q(b.name)}?`, why: (a, b) => `${q(b.name.charAt(0).toLocaleUpperCase('cs') + b.name.slice(1))} patří k měsíci ${a.mid}.` });
type('dres', { l: 'cislo', r: 'osoba', domain: 'sport', fwd: a => `Kdo proslavil číslo ${a.name}?`, rev: b => `Které číslo ${b.v('proslavil')} ${b.name}?`, why: (a, b) => `${b.name} a číslo ${a.name} patří k sobě.` });
type('pocethracu', { l: 'cislo', r: 'sport', domain: 'sport', fwd: a => `Ve kterém sportu má tým ve hře ${a.name} ${Number(a.name) < 5 ? 'hráče' : 'hráčů'}?`, rev: b => `Kolik hráčů má ve hře jeden tým ve sportu ${b.mid}?`, why: (a, b) => `Ve sportu ${b.mid} má tým ve hře ${a.name} ${Number(a.name) < 5 ? 'hráče' : 'hráčů'}.` });
type('chutna', { l: 'postava', r: '?jidlo', domain: 'jidlo', fwd: a => `Co k jídlu nebo pití patří ke jménu ${a.name}?`, rev: b => `Ke kterému jménu patří ${b.mid}?`, why: (a, b) => `Ke jménu ${a.name} patří ${b.mid}.` });
type('material', { l: '?misto', r: 'material', domain: 'veda', fwd: a => `Z čeho ${count(a, 'je', 'jsou')} hlavně ${a.name}?`, rev: b => `Co z toho je hlavně ${b.made}?`, why: (a, b) => `${a.name}: hlavním materiálem je ${b.mid}.` });
type('telocast', { l: '?postava', r: 'pojem', domain: 'veda', fwd: a => `Která část těla je spojená se jménem ${a.name}?`, rev: b => `Se kterým jménem je spojená část těla ${q(b.mid)}?`, why: (a, b) => `Ke jménu ${a.name} patří ${b.mid}.` });
type('postavamisto', { l: '?postava', r: '?misto', domain: 'mytologie', fwd: a => `Které místo patří ke jménu ${a.name}?`, rev: b => `Které jméno patří k místu ${b.name}?`, why: (a, b) => `Ke jménu ${a.name} patří ${b.name}.` });
type('tezba', { l: '?mesto', r: 'prvek', domain: 'veda', fwd: a => `Kterou surovinou proslula těžba ${a.in}?`, rev: (b, a) => `${a.kind === 'zeme' ? 'Kterou zemi' : 'Které město'} proslavila těžba ${b.gen}?`, why: (a, b) => `${a.name}: slavná těžba ${b.gen}.` });
type('logo', { l: '?firma', r: '?zvire', domain: 'technika', fwd: a => `Co má ve znaku nebo v logu značka ${a.name}?`, rev: b => `Která značka má ve znaku nebo v logu motiv ${q(b.mid)}?`, why: (a, b) => `Znak nebo logo značky ${a.name}: ${b.mid}.` });
type('klubsport', { l: 'sport', r: '?klub', domain: 'sport', fwd: a => `Který tým hraje ${a.mid}?`, rev: b => `Který sport hraje tým ${b.name}?`, why: (a, b) => `Tým ${b.name} hraje ${a.mid}.` });
type('rekastavba', { l: 'reka', r: '?misto', domain: 'architektura', fwd: a => `Co z toho stojí u řeky ${a.name}?`, rev: b => `U které řeky stojí ${b.name}?`, why: (a, b) => `${b.name} stojí u řeky ${a.name}.` });
type('nataceni', { l: '?misto', r: 'film', domain: 'film', fwd: a => `Který film nebo seriál se natáčel ${spot(a)}?`, rev: b => `Kde se natáčel ${show(b)} ${b.name}?`, why: (a, b) => `${b.kind === 'serial' ? 'Seriál' : 'Film'} ${b.name} se natáčel ${spot(a)}.` });
type('dilozeme', { l: 'zeme', r: '?film', domain: 'film', origin: true, fwd: (a, b) => `Který ${show(b)} pochází ${a.from}?`, rev: b => `Ze které země pochází ${show(b)} ${b.name}?`, why: (a, b) => `${b.kind === 'serial' ? 'Seriál' : 'Film'} ${b.name}${b.year ? ` (${b.year})` : ''} pochází ${a.from}.` });
const mate = (domain, ask, why) => ({ l: 'postava', r: 'postava', domain, fwd: ask, rev: ask, why });
type('protivnik', mate('literatura', a => `Kdo stojí proti postav${a.sex === 'p' ? 'ám' : 'ě'} jménem ${a.name}?`, (a, b) => `${a.name} a ${b.name}: slavní protivníci.`));
type('kamarad', mate('literatura', a => `Kdo tvoří nerozlučnou dvojici s postavou jménem ${a.name}?`, (a, b) => `${a.name} a ${b.name} k sobě patří.`));
type('mytpar', mate('mytologie', a => `Kdo tvoří v mytologii pár s postavou jménem ${a.name}?`, (a, b) => `${a.name} a ${b.name}: pár z mytologie.`));
type('vynalezzeme', { l: 'zeme', r: '?popis', domain: 'technika', fwd: a => `Který vynález nebo výrobek pochází ${a.from}?`, rev: b => `Ze které země ${count(b, 'pochází', 'pocházejí')} ${work(b)}?`, why: (a, b) => `${upWork(b)} ${count(b, 'pochází', 'pocházejí')} ${a.from}.` });
type('zaklad', { l: 'surovina', r: 'jidlo', domain: 'jidlo', fwd: a => `Co z toho se dělá hlavně ${outOf(a.gen)}?`, rev: b => `Která surovina je hlavní v receptu ${q(b.mid)}?`, why: (a, b) => `${b.name}: základ je ${outOf(a.gen)}.` });
// Jméno s letopočty: Karel Čapek (1890 až 1938), Ivan Lendl (* 1960)
const who = (node) => `${node.name}${node.born && node.died ? ` (${node.bornText || node.born} až ${node.died})` : node.born ? ` (* ${node.born})` : ''}`;
const show = (node) => (node.kind === 'serial' ? 'seriál' : 'film');
type('letiste', { l: 'mesto', r: 'osoba', domain: 'technika', fwd: a => `Čí jméno nese letiště ${a.in}?`, rev: b => `Které město má letiště, které nese jméno ${b.name}?`, why: (a, b) => `Letiště ${a.in} nese jméno ${b.name}.` });
type('zivotopis', { l: 'film', r: '?osoba', domain: 'film', fwd: a => `O kom vypráví film ${a.name}?`, rev: b => `Který film vypráví ${b.kind === 'postava' ? 'o postavě' : 'o člověku'} jménem ${b.name}?`, why: (a, b) => `Film ${a.name}${a.year ? ` z roku ${a.year}` : ''} vypráví ${b.kind === 'postava' ? 'o postavě' : 'o člověku'} jménem ${b.name}.` });
type('filmsport', { l: 'film', r: 'sport', domain: 'sport', fwd: a => `Který sport je hlavní ${show(a) === 'film' ? 've filmu' : 'v seriálu'} ${a.name}?`, rev: (b, a) => `Ve kterém ${show(a)}u je hlavním sportem ${b.mid}?`, why: (a, b) => `${show(a) === 'film' ? 'Ve filmu' : 'V seriálu'} ${a.name}${a.year ? ` (${a.year})` : ''} je hlavním sportem ${b.mid}.` });
type('filmzvire', { l: 'film', r: '?zvire', domain: 'priroda', fwd: a => `Které zvíře hraje hlavní roli ve filmu ${a.name}?`, rev: b => `Ve kterém filmu hraje hlavní roli ${b.mid}?`, why: (a, b) => `Ve filmu ${a.name}${a.year ? ` (${a.year})` : ''} hraje hlavní roli ${b.mid}.` });
type('filmudalost', { l: 'film', r: 'udalost', domain: 'historie', fwd: a => `Která událost patří k ději filmu ${a.name}?`, rev: b => `Který film se vrací k události ${q(b.name)}?`, why: (a, b) => `Film ${a.name}${a.year ? ` (${a.year})` : ''} se vrací k události ${q(b.name)}.` });
type('postavazeme', { l: 'postava', r: 'zeme', domain: 'literatura', origin: true, fwd: a => `Ke které zemi patří postav${a.sex === 'p' ? 'y' : 'a'} jménem ${a.name}?`, rev: b => `Která postava patří ${b.to}?`, why: (a, b) => `${a.name} patří ${b.to}.` });
type('hrob', { l: '?misto', r: 'osoba', domain: 'historie', fwd: a => `Kdo má hrob ${spot(a)}?`, rev: b => `Kde má hrob ${b.name}?`, why: (a, b) => `${b.name} má hrob ${spot(a)}.` });
type('bankovka', { l: 'pojem', r: 'osoba', domain: 'historie', fwd: a => `Čí portrét nese ${a.mid}?`, rev: b => `Na které bankovce je ${b.name}?`, why: (a, b) => `Portrét na bankovce: ${b.name}, ${a.mid}.` });
const both = (domain, ask, why) => ({ l: 'osoba', r: 'osoba', domain, fwd: ask, rev: ask, why });
type('dvojice', both('historie', a => `Kdo tvoří slavnou dvojici se jménem ${a.name}?`, (a, b) => `${a.name} a ${b.name} jsou slavná dvojice.`));
type('sourozenci', both('historie', a => `Čí sourozenec je ${a.name}?`, (a, b) => `${a.name} a ${b.name} jsou sourozenci.`));
type('souperi', both('historie', a => `S kým ${a.v('vedl')} slavný souboj ${a.name}?`, (a, b) => `${a.name} a ${b.name}: ${a.sex === 'f' && b.sex === 'f' ? 'slavné soupeřky' : 'slavní soupeři'}.`));
type('osobazeme', { l: 'zeme', r: 'osoba', domain: 'zeme', origin: true, fwd: a => `Kdo pochází ${a.from}?`, rev: b => `Ze které země ${count(b, 'pochází', 'pocházejí')} ${b.name}?`, why: (a, b) => `${who(b)} ${count(b, 'pochází', 'pocházejí')} ${a.from}.` });
type('zpev', { l: 'osoba', r: 'kapela', domain: 'hudba', fwd: a => `Ve které skupině se ${a.v('proslavil')} ${a.name}?`, rev: b => `Kdo se proslavil ve skupině ${b.name}?`, why: (a, b) => `${a.name} se ${a.v('proslavil')} ve skupině ${b.name}${b.year ? `, která vznikla roku ${b.year}` : ''}.` });
type('pisen', { l: 'umelec', r: 'pisen', domain: 'hudba', fwd: a => `Která píseň proslavila ${a.kind === 'kapela' ? 'skupinu' : 'jméno'} ${a.name}?`, rev: b => `Kdo proslavil píseň ${b.name}?`, why: (a, b) => `Píseň ${b.name} proslavila ${a.kind === 'kapela' ? 'skupinu' : 'jméno'} ${a.name}.` });
type('sklada', { l: 'osoba', r: 'skladba', domain: 'hudba', fwd: a => `Které dílo ${a.v('složil')} ${a.name}?`, rev: b => `Kdo složil dílo ${b.name}?`, why: (a, b) => `Dílo ${b.name} ${a.v('složil')} ${a.name}${b.year ? ` (${b.year})` : ''}.` });
type('filmhudba', { l: 'osoba', r: 'film', domain: 'hudba', hard: 0.5, fwd: a => `Ke kterému filmu ${a.v('složil')} hudbu ${a.name}?`, rev: b => `Kdo složil hudbu k filmu ${b.name}?`, why: (a, b) => `Hudbu k filmu ${b.name}${b.year ? ` z roku ${b.year}` : ''} ${a.v('složil')} ${a.name}.` });
type('filmpisen', { l: 'film', r: 'pisen', domain: 'film', fwd: a => `Která píseň zní ve filmu ${a.name}?`, rev: b => `Ve kterém filmu zní píseň ${b.name}?`, why: (a, b) => `Píseň ${b.name} zní ve filmu ${a.name}${a.year ? ` z roku ${a.year}` : ''}.` });
const origin = (domain, r, extra = {}) => ({ l: 'zeme', r, domain, origin: true, fwd: a => `Kdo pochází ${a.from}?`, rev: b => (b.kind === 'kapela' ? `Ze které země pochází skupina ${b.name}?` : `Ze které země ${count(b, 'pochází', 'pocházejí')} ${b.name}?`),
    why: (a, b) => `${b.kind === 'kapela' ? `Skupina ${b.name}` : who(b)} ${count(b, 'pochází', 'pocházejí')} ${a.from}${b.kind === 'kapela' && b.year ? ` a vznikla roku ${b.year}` : ''}.`, ...extra });
type('hudebnikzeme', origin('hudba', 'umelec'));
type('sportzeme', origin('sport', 'osoba'));
type('malirzeme', origin('umeni', 'osoba'));
type('kosmonautzeme', origin('veda', 'osoba'));
const cityName = (domain) => ({ domain, l: 'mesto', fwd: a => `Které jméno je spojené s městem ${a.name}?`, rev: b => (b.kind === 'kapela' ? `Které město je spojené se skupinou ${b.name}?` : `Které město je spojené se jménem ${b.name}?`),
    why: (a, b) => (b.kind === 'kapela' ? `Skupina ${b.name} je spojená s městem ${a.name}.` : `Jméno ${who(b)} je spojené s městem ${a.name}.`) });
type('hudebnikmesto', { ...cityName('hudba'), r: 'umelec' });
type('osobamesto', { ...cityName('historie'), r: '?osoba', hard: 0.25 });
type('nastroj', { l: 'nastroj', r: 'osoba', domain: 'hudba', fwd: a => `Které jméno je spojené s hudebním nástrojem ${a.mid}?`, rev: b => `Se kterým hudebním nástrojem je spojené jméno ${b.name}?`, why: (a, b) => `Ke jménu ${b.name} patří ${a.mid}.` });
type('nastrojzeme', { l: 'nastroj', r: 'zeme', domain: 'hudba', fwd: a => `Ke které zemi patří hudební nástroj ${a.mid}?`, rev: b => `Který hudební nástroj patří ${b.to}?`, why: (a, b) => `Hudební nástroj ${a.mid} patří ${b.to}.` });
type('nastrojdruh', { l: 'pojem', r: 'nastroj', domain: 'hudba', fwd: a => `Co patří mezi ${a.mid}?`, rev: b => `Mezi které nástroje patří ${b.mid}?`, why: (a, b) => `${b.name} patří mezi ${a.mid}.` });
type('tanec', { l: 'zeme', r: 'tanec', domain: 'hudba', fwd: a => `Který tanec nebo hudební styl patří ${a.to}?`, rev: b => `Ke které zemi patří ${b.mid}?`, why: (a, b) => `${b.name} patří ${a.to}.` });
type('sportovec', { l: 'sport', r: 'osoba', domain: 'sport', fwd: a => `Které jméno je spojené se sportem ${a.mid}?`, rev: b => `Se kterým sportem je spojené jméno ${b.name}?`, why: (a, b) => `Jméno ${who(b)} patří ke sportu ${a.mid}.` });
type('naradi', { l: 'sport', r: 'pojem', domain: 'sport', fwd: a => `Co patří ke sportu ${a.mid}?`, rev: b => `Ke kterému sportu patří ${b.mid}?`, why: (a, b) => `${b.name} patří ke sportu ${a.mid}.` });
type('vzniksportu', { l: 'zeme', r: 'sport', domain: 'sport', fwd: a => `Který sport vznikl ${a.in}?`, rev: b => `Ve které zemi vznikl sport ${b.mid}?`, why: (a, b) => `Sport ${b.mid} vznikl ${a.in}.` });
type('klubmesto', { l: 'mesto', r: 'klub', domain: 'sport', fwd: a => `Který klub sídlí ${a.in}?`, rev: b => `Ve kterém městě sídlí klub ${b.name}?`, why: (a, b) => `Klub ${b.name} sídlí ${a.in}.` });
type('stadion', { l: 'stadion', r: 'mesto', domain: 'sport', fwd: a => `Ve kterém městě stojí stadion ${a.name}?`, rev: b => `Který stadion stojí ${b.in}?`, why: (a, b) => `Stadion ${a.name} stojí ${b.in}.` });
type('hrac', { l: 'klub', r: 'osoba', domain: 'sport', hard: 0.25, fwd: a => `Které jméno je spojené s klubem ${a.name}?`, rev: b => `Se kterým klubem je spojené jméno ${b.name}?`, why: (a, b) => `V klubu ${a.name} se ${b.v('proslavil')} ${b.name}.` });
type('zavod', { l: '?mesto', r: 'akce', domain: 'sport', fwd: a => `Který závod nebo turnaj se koná ${a.in}?`, rev: b => `Ke kterému místu patří ${b.name}?`, why: (a, b) => `${b.name} se koná ${a.in}.` });
type('olympiada', { l: 'olympiada', r: 'mesto', domain: 'sport', expert: true, fwd: a => `Které město hostilo ${lower(a.name)}?`, rev: b => `Které olympijské hry hostilo město ${b.name}?`, why: (a, b) => `${a.name} hostilo město ${b.name}.` });
type('deskovky', { l: 'hra', r: 'pojem', domain: 'sport', fwd: a => `Co patří ke hře ${a.name}?`, rev: b => `Ke které hře patří ${b.mid}?`, why: (a, b) => `${b.name} patří ke hře ${a.name}.` });
type('videohra', { l: 'firma', r: 'hra', domain: 'technika', hard: 0.25, fwd: a => `Která hra pochází ze studia ${a.name}?`, rev: b => `Které studio stojí za hrou ${b.name}?`, why: (a, b) => `Za hrou ${b.name}${b.year ? ` z roku ${b.year}` : ''} stojí ${a.name}.` });
type('hlavni', { l: 'zeme', r: 'mesto', domain: 'zemepis', fwd: a => `Které město je hlavním městem ${a.of}?`, rev: b => `Který stát má hlavní město ${b.name}?`, why: (a, b) => `${b.name} ${count(b, 'je', 'jsou')} hlavní město ${a.of}.` });
type('mesto', { l: 'zeme', r: 'mesto', domain: 'zemepis', fwd: a => `Které město leží ${a.in}?`, rev: b => `Ve které zemi leží město ${b.name}?`, why: (a, b) => `Město ${b.name} leží ${a.in}.` });
type('statkontinent', { l: 'kontinent', r: 'zeme', domain: 'zemepis', fwd: a => `Která země leží ${a.in}?`, rev: b => `Ve které části světa leží ${b.name}?`, why: (a, b) => `${b.name} leží ${a.in}.` });
type('rekamesto', { l: 'reka', r: 'mesto', domain: 'zemepis', fwd: a => `Které město leží na řece ${a.name}?`, rev: b => `Která řeka protéká městem ${b.name}?`, why: (a, b) => `Městem ${b.name} protéká řeka ${a.name}.` });
type('rekamore', { l: 'reka', r: 'more', domain: 'zemepis', hard: 0.25, fwd: a => `Kam se vlévá řeka ${a.name}?`, rev: b => `Která řeka se vlévá do ${b.gen}?`, why: (a, b) => `Řeka ${a.name} se vlévá do ${b.gen}.` });
type('rekazeme', { l: 'zeme', r: 'reka', domain: 'zemepis', fwd: a => `Která řeka teče ${a.in}?`, rev: b => `Ve které zemi teče řeka ${b.name}?`, why: (a, b) => `Řeka ${b.name} teče ${a.in}.` });
type('jezerozeme', { l: 'zeme', r: 'jezero', domain: 'zemepis', fwd: a => `Které jezero leží ${a.in}?`, rev: b => `Ve které zemi leží ${lake(b)}?`, why: (a, b) => `${upper(lake(b))} leží ${a.in}.` });
type('horazeme', { l: 'zeme', r: 'hora', domain: 'zemepis', fwd: a => `Která hora nebo sopka leží ${a.in}?`, rev: b => `Ve které zemi leží ${b.name}?`, why: (a, b) => `${b.name} leží ${a.in}${b.elev ? ` a měří ${b.elev} metrů` : ''}.` });
type('horapohori', { l: 'pohori', r: 'hora', domain: 'zemepis', fwd: a => `Která hora patří do pohoří ${a.name}?`, rev: b => `Do kterého pohoří patří ${b.name}?`, why: (a, b) => `${b.name} patří do pohoří ${a.name}${b.elev ? ` a měří ${b.elev} metrů` : ''}.` });
type('ostrovzeme', { l: 'zeme', r: 'ostrov', domain: 'zemepis', fwd: a => `Který ostrov nebo souostroví patří ${a.to}?`, rev: b => `Ke které zemi patří ${b.name}?`, why: (a, b) => `${b.name} patří ${a.to}.` });
type('prirodazeme', { l: 'zeme', r: 'misto', domain: 'zemepis', place: true, fwd: a => `Které místo najdeš ${a.in}?`, rev: b => `Ve které zemi leží ${b.name}?`, why: (a, b) => `${b.name} leží ${a.in}.` });
type('poust', { l: 'kontinent', r: 'misto', domain: 'zemepis', place: true, fwd: a => `Která poušť leží ${a.in}?`, rev: b => `Ve které části světa leží poušť ${b.name}?`, why: (a, b) => `Poušť ${b.name} leží ${a.in}.` });
type('mena', { l: 'zeme', r: 'pojem', domain: 'zemepis', fwd: a => `Čím se platí ${a.in}?`, rev: b => `Která země má měnu ${q(b.mid)}?`, why: (a, b) => `Platidlo ${b.mid} patří ${a.to}.` });
type('jazykzeme', { l: 'zeme', r: 'jazyk', domain: 'zemepis', fwd: a => `Který jazyk je úřední ${a.in}?`, rev: b => `Kde je úředním jazykem ${b.mid}?`, why: (a, b) => `${b.name} je úřední jazyk ${a.in}.` });
type('symbolzeme', { l: 'zeme', r: '?pojem', domain: 'zemepis', fwd: a => `Který symbol patří ${a.to}?`, rev: b => `Ke které zemi patří ${b.mid}?`, why: (a, b) => `${b.name} patří ${a.to}.` });
type('prulivy', { l: 'misto', r: 'zeme', domain: 'zemepis', fwd: a => `Ve které zemi leží ${a.name}?`, rev: b => `Které místo najdeš ${b.in}?`, why: (a, b) => `${a.name} leží ${b.in}.` });
type('stavbamesto', { l: 'mesto', r: '?misto', domain: 'architektura', place: true, fwd: a => `Co z toho najdeš ${a.in}?`, rev: b => `Ve kterém městě se ${count(b, 'nachází', 'nacházejí')} ${b.name}?`, why: (a, b) => `${b.name}${b.year && b.year > 0 ? ` (${b.year})` : ''} se ${count(b, 'nachází', 'nacházejí')} ${a.in}.` });
type('stavbazeme', { l: 'zeme', r: 'misto', domain: 'architektura', place: true, fwd: a => `Která památka nebo stavba leží ${a.in}?`, rev: b => `Ve které zemi leží ${b.name}?`, why: (a, b) => `${b.name} leží ${a.in}.` });
type('architekt', { l: 'osoba', r: 'misto', domain: 'architektura', hard: 0.25, fwd: a => `Kterou stavbu ${a.v('navrhl')} ${a.name}?`, rev: b => `Kdo navrhl stavbu ${b.name}?`, why: (a, b) => `Stavbu ${b.name} ${a.v('navrhl')} ${a.name}.` });
type('slavnyhrad', { l: 'osoba', r: '?misto', domain: 'historie', fwd: a => `Které místo je spojené se jménem ${a.name}?`, rev: b => `Které jméno je spojené s místem ${b.name}?`, why: (a, b) => `${b.name}: místo spojené se jménem ${a.name}.` });
type('hradreka', { l: 'reka', r: 'misto', domain: 'architektura', fwd: a => `Který hrad nebo zámek stojí nad řekou ${a.name}?`, rev: b => `Nad kterou řekou stojí ${b.name}?`, why: (a, b) => `${b.name} stojí nad řekou ${a.name}.` });
type('hradregion', { l: 'misto', r: '?misto', domain: 'zemepis', fwd: a => `Co leží v oblasti ${a.name}?`, rev: b => `Ve které oblasti leží ${b.name}?`, why: (a, b) => `${b.name} leží v oblasti ${a.name}.` });
const land = { l: 'zeme', r: 'osoba', domain: 'historie', fwd: a => `Které jméno patří k dějinám ${a.of}?`, rev: b => `Ke kterému národu nebo zemi patří ${b.name}?`, why: (a, b) => `${who(b)} patří k dějinám ${a.of}.` };
type('panovnikzeme', land);
type('prezident', land);
type('manzele', { l: 'osoba', r: 'osoba', domain: 'historie', fwd: a => pair(a), rev: b => pair(b), why: (a, b) => `${a.name} a ${b.name}: slavný manželský pár.` });
const pair = (node) => `S kým ${node.v('vstoupil')} do slavného manželství ${node.name}?`;
type('rodic', { l: '?osoba', r: '?osoba', domain: 'historie', fwd: a => `Koho má nebo měl${a.sex === 'f' ? 'a' : ''} mezi svými dětmi ${a.name}?`, rev: b => `Čí ${b.sex === 'f' ? 'dcera' : 'syn'} je ${b.name}?`, why: (a, b) => `${a.name} (${a.sex === 'f' ? 'matka' : 'otec'}) a ${b.name} (${b.sex === 'f' ? 'dcera' : 'syn'}).` });
const deed = (domain, extra = {}) => ({ l: 'osoba', r: 'popis', domain, fwd: a => `Co je spojené se jménem ${a.name}?`, rev: b => `Se kterým jménem se pojí ${q(b.name)}?`, why: (a, b) => `${q(b.name)} patří ke jménu ${who(a)}.`, ...extra });
type('objevitel', deed('historie'));
type('osobaudalost', deed('historie', { r: 'udalost' }));
type('objevvedy', deed('veda'));
type('vynalezce', deed('technika', { fwd: a => `Který vynález nebo novinka se pojí se jménem ${a.name}?`, rev: b => `Kdo stojí za vynálezem nebo novinkou ${q(b.name)}?`, why: (a, b) => `Za vynálezem nebo novinkou ${q(b.name)} stojí ${who(a)}.` }));
type('poradi', deed('historie', { fwd: a => `Co platí o osobě jménem ${a.name}?`, rev: b => `O kom platí ${q(b.name)}?`, why: (a, b) => `${who(a)}: ${lowerPhrase(b.name)}.` }));
type('rok', { l: 'rok', r: 'udalost', domain: 'historie', fwd: a => `Co se stalo v roce ${a.name}?`, rev: b => `Do kterého roku patří ${q(b.name)}?`, why: (a, b) => `Událost ${q(b.name)} patří do roku ${a.name}.` });
type('mistoudalosti', { l: '?zeme', r: 'udalost', domain: 'historie', fwd: a => `Která událost se odehrála ${spot(a)}?`, rev: b => `Kde se odehrála událost ${q(b.name)}?`, why: (a, b) => `Událost ${q(b.name)} se odehrála ${spot(a)}.` });
type('naboz', { l: 'pojem', r: '?pojem', domain: 'mytologie', fwd: a => `Co patří k náboženství ${a.mid}?`, rev: b => `Ke kterému náboženství patří ${b.mid}?`, why: (a, b) => `${b.name} patří k náboženství ${a.mid}.` });
type('vyrok', { l: '?osoba', r: 'popis', domain: 'historie', fwd: a => `Který výrok patří ke jménu ${a.name}?`, rev: b => `Komu patří výrok ${q(b.name)}?`, noRev: false, why: (a, b) => `Výrok ${q(b.name)} patří ke jménu ${a.name}.` });
T.vyrok.rev = b => `Ke kterému jménu patří výrok ${q(b.name)}?`;
type('buhobor', { l: 'postava', r: 'pojem', domain: 'mytologie', fwd: a => `Který obor má v mytologii na starosti ${a.name}?`, rev: b => `Které jméno z mytologie se pojí s oborem ${q(b.mid)}?`, why: (a, b) => `${a.name} má v mytologii na starosti obor ${q(b.mid)}.` });
type('rimprotejsek', { l: 'postava', r: 'postava', domain: 'mytologie', fwd: a => `Které římské jméno patří k řeckému jménu ${a.name}?`, rev: b => `Které řecké jméno patří k římskému jménu ${b.name}?`, why: (a, b) => `Řecké jméno ${a.name} má římský protějšek ${b.name}.` });
type('pantheon', { l: 'pojem', r: 'postava', domain: 'mytologie', hub: true, fwd: a => `Které jméno patří do okruhu ${a.mid}?`, rev: b => `Do kterého okruhu příběhů patří ${b.name}?`, why: (a, b) => `${b.name} patří do okruhu ${a.mid}.` });
const describe = (domain, l, extra = {}) => ({ l, r: 'popis', domain, fwd: a => `Co patří ${about(a)}?`, rev: (b, a) => `${a.kind === 'postava' ? 'Ke které postavě' : a.kind === 'osoba' ? 'Ke kterému jménu' : 'K čemu z nabídky'} patří ${q(b.name)}?`, why: (a, b) => `${a.name}: ${lowerPhrase(b.name)}.`, ...extra });
// Popis za dvojtečkou malým písmenem, když nezačíná vlastním jménem
const PROPER = /^(?:Jupiter|Kolumb|Magalh|Drák|Ginger|Oválná|Baker|Agent|Anglie|Atlantik|Asie|Slunc|Marie|Bohem|Nil |Nobel|Měsíc|Ježíš|Otcové poutníci|K \+|„|\d|[A-Z][a-z]+ova |[A-ZŠČŘŽÁÉÍÓÚ]{2})/u;
// Obyvatelé a národy, jména postav, míst a lidí, přivlastňovací jména (Hitlerův, Žižkova, Hadriánovo)
const NAMES = /^(?:Američan|Athény|Australan|Belgičan|Castro|Cosetta|Gaskoněc|Gándhí|Harpagon|Chaplin|Japonec|Kecal|Lauda|Maďar(?! ?sk)|Marianne|Maryška|Napoleon|Nessun|Nizozemec|Normané|Novozélanďan|Papageno|Rumburak|Rusko|Sherlock|Skot(?!sk)|Španěl(?!sk)|Švéd(?!sk)|Tolkien|Tootsie|Triglav|Washington|You|DeLorean|Bazinga|Sever proti|Šípkov|Kitty|Smrt na|Platón|Péťa|Jack|Bond|Diana|Gándhí|Hitler|Stalin|Mozart|Žižk|Hadrián|Lenin|Noem|Seifert|Šemík)|^\p{Lu}\p{Ll}+(?:ův|ova|ovo|ovy) \p{L}/u;
const NOT_NAMES = /^(?:Slova|Nova|Nová|Krásnova)/u;
const lowerPhrase = (text) => (!COMMON_FIRST.test(text) && (PROPER.test(text) || (NAMES.test(text) && !NOT_NAMES.test(text)) || /^\p{Lu}\p{Ll}+ (?:a )?\p{Lu}/u.test(text) || /^(?:Q a |Ó kap|Ken|Peter|Manka|Jiřík|Maruška|Holena|Bača|Plaváček|Jeskyňky|Nessie|Kryptonit|Gotham|Robin|Bobík|Myšpulín|Pinďa|Fifinka|Asgard|Menhir|Vicodin|Big Mac|Whopper|Frappuccino|Vodník|Polednice|Krakonoš|Petr|Čmelda|Ája)/u.test(text)) ? text : lower(text));
type('mytus', describe('mytologie', '?postava'));
// Krátká nápověda ke známé věci (okruh má otázka podle té věci, retezovka-plan.mjs)
const TO_WHICH = { osoba: 'Ke kterému jménu', postava: 'Ke které postavě', film: 'Ke kterému filmu', serial: 'Ke kterému seriálu', kniha: 'Ke kterému literárnímu dílu', skladba: 'Ke které skladbě', kapela: 'Ke které kapele', misto: 'Ke kterému místu', hora: 'Ke kterému místu',
    pohori: 'Ke kterému pohoří', ostrov: 'Ke kterému ostrovu', udalost: 'Ke které události', jidlo: 'Ke kterému jídlu nebo pití', dilo: 'Ke kterému uměleckému dílu', zvire: 'Ke kterému zvířeti', klub: 'Ke kterému klubu', firma: 'Ke které značce' };
type('napoveda', describe('historie', '?osoba', { fwd: a => `Co z toho patří ${a.kind === 'osoba' ? `ke jménu ${a.name}` : a.kind === 'postava' ? `k postavě jménem ${a.name}` : `k heslu ${q(a.name)}`}?`, rev: (b, a) => `${TO_WHICH[a.kind] || 'K čemu'} patří ${q(b.name)}?` }));
type('svatek', describe('mytologie', '?pojem'));
type('popis', describe('veda', '?misto'));
type('vesmir', describe('veda', 'teleso', { fwd: a => `Co platí o tělese ${a.name}?`, rev: b => `O kterém vesmírném tělese platí ${q(b.name)}?` }));
type('mesicplaneta', { l: 'teleso', r: 'teleso', domain: 'veda', fwd: a => `Který měsíc obíhá kolem tělesa ${a.name}?`, rev: b => `Kolem kterého tělesa obíhá měsíc ${b.name}?`, why: (a, b) => `Kolem tělesa ${a.name} obíhá měsíc ${b.name}.` });
type('kosmonaut', { l: 'mise', r: '?osoba', domain: 'veda', fwd: a => `Kdo letěl v lodi ${a.name}?`, rev: b => `Ve které lodi ${b.v('letěl')} ${b.name}?`, why: (a, b) => `${b.name} ${b.v('letěl')} do vesmíru v lodi ${a.name}.` });
type('mise', { l: 'teleso', r: 'mise', domain: 'veda', hard: 0.25, fwd: a => `Která mise nebo sonda patří k tělesu ${a.name}?`, rev: b => `Ke kterému vesmírnému tělesu mířila mise nebo sonda ${b.name}?`, why: (a, b) => `${b.name}: cíl ${a.name}.` });
type('prvekuziti', { l: 'prvek', r: '?popis', domain: 'veda', fwd: a => `Co souvisí s prvkem ${a.mid}?`, rev: b => `Se kterým chemickým prvkem souvisí ${b.phrase ? q(b.name) : b.mid}?`, why: (a, b) => `${b.phrase ? q(b.name) : b.name} souvisí s prvkem ${a.mid}.` });
type('znacka', { l: 'prvek', r: 'pojem', domain: 'veda', fwd: a => `Jakou značku má prvek ${a.mid}?`, rev: b => `Který prvek má značku ${b.name}?`, why: (a, b) => `Prvek ${a.mid} má značku ${b.name}.` });
type('slitina', { l: 'material', r: 'popis', domain: 'veda', fwd: a => `Co tvoří slitinu ${a.mid}?`, rev: b => `Kterou slitinu tvoří ${b.name.charAt(0).toLocaleLowerCase('cs') + b.name.slice(1)}?`, why: (a, b) => `${a.name}: ${lower(b.name)}.` });
type('kamenbarva', { l: 'pojem', r: 'material', domain: 'priroda', fwd: a => `Který kámen nebo minerál je typicky ${a.adj}?`, rev: b => `Jakou barvu má typicky ${b.mid}?`, why: (a, b) => `${b.name}: typická barva je ${a.mid}.` });
type('kamenzeme', { l: '?zeme', r: 'material', domain: 'priroda', noFwd: true, rev: b => `Které místo je proslulé nalezišti, ze kterých pochází ${b.mid}?`, why: (a, b) => `${a.name} je proslulé naleziště, ze kterého pochází ${b.mid}.` });
type('kamenpuvod', describe('priroda', 'material', { fwd: a => `Z čeho nebo jak vzniká ${a.mid}?`, rev: b => `Co vzniká takto: ${q(b.name)}?` }));
type('hornina', { l: 'pojem', r: 'material', domain: 'priroda', fwd: a => `Co patří mezi ${a.mid}?`, rev: b => `Mezi které horniny patří ${b.mid}?`, why: (a, b) => `${b.name} patří mezi ${a.mid}.` });
type('tvrdost', describe('priroda', 'material', { fwd: a => `Co platí o minerálu ${a.mid}?`, rev: b => `O kterém minerálu platí ${q(b.name)}?` }));
type('telo', { l: 'pojem', r: 'pojem', domain: 'veda', fwd: a => `Co patří k části těla ${q(a.mid)}?`, rev: b => `Ke které části těla patří ${b.mid}?`, why: (a, b) => `${b.name} patří k části těla ${q(a.mid)}.` });
type('jednotka', { l: 'pojem', r: 'pojem', domain: 'veda', fwd: a => `Co se měří v jednotce ${a.mid}?`, rev: b => `Ve které jednotce nebo stupnici se měří ${b.mid}?`, why: (a, b) => `${b.name}: jednotka nebo stupnice ${a.mid}.` });
type('pristroj', { l: 'pojem', r: 'pojem', domain: 'veda', fwd: a => `Co se zjišťuje přístrojem jménem ${a.mid}?`, rev: b => `Který přístroj se hodí na ${q(b.mid)}?`, why: (a, b) => `${a.name}: ${b.mid}.` });
type('veda', { l: 'pojem', r: 'pojem', domain: 'veda', fwd: a => `Co je předmětem oboru ${a.mid}?`, rev: b => `Který obor se zabývá tématem ${q(b.mid)}?`, why: (a, b) => `${a.name}: obor, jehož téma je ${q(b.mid)}.` });
const habitat = { l: '?zeme', domain: 'priroda', fwd: a => `Který druh patří k přírodě ${a.of}?`, rev: b => `Ke které zemi patří ${b.mid}?`, why: (a, b) => `${b.name} patří k přírodě ${a.of}.` };
type('zvirezeme', { ...habitat, r: '?zvire' });
type('rostlinazeme', { ...habitat, r: 'rostlina' });
type('zvirekontinent', { l: 'kontinent', r: '?zvire', domain: 'priroda', fwd: a => `Které zvíře patří k přírodě ${a.of}?`, rev: b => `Ke které části světa patří ${b.mid}?`, why: (a, b) => `${b.name} patří k přírodě ${a.of}.` });
type('zvirepotrava', describe('priroda', '?zvire', { fwd: a => `Co má v jídelníčku ${a.mid}?`, rev: b => `Které zvíře má v jídelníčku ${q(lower(b.name))}?`, why: (a, b) => `${a.name} má v jídelníčku: ${lower(b.name)}.` }));
type('zvirezajimavost', describe('priroda', '?zvire', { fwd: a => `Která zajímavost patří ke zvířeti ${a.mid}?`, rev: b => `Ke kterému zvířeti patří ${q(b.name)}?` }));
type('zvirepostava', { l: '?zvire', r: 'postava', domain: 'priroda', fwd: a => `Která slavná postava patří ke druhu ${a.mid}?`, rev: b => `Ke kterému zvířecímu druhu patří ${b.name}?`, why: (a, b) => `${b.name}: zvířecí druh ${a.mid}.` });
type('mlade', { l: '?zvire', r: 'pojem', domain: 'priroda', fwd: a => `Jak se říká mláděti druhu ${a.mid}?`, rev: b => `Ke kterému druhu patří mládě ${b.mid}?`, why: (a, b) => `${b.name}: mládě druhu ${a.mid}.` });
type('skupina', { l: 'pojem', r: '?zvire', domain: 'priroda', hub: true, fwd: a => `Které zvíře patří mezi ${a.acc}?`, rev: b => `Mezi které živočichy patří ${b.mid}?`, why: (a, b) => `${b.name} patří mezi ${a.acc}.` });
type('plod', { l: 'rostlina', r: 'pojem', domain: 'priroda', fwd: a => `Co roste na rostlině ${a.mid}?`, rev: b => `Ke které rostlině patří ${b.mid}?`, why: (a, b) => `${b.name}: plod nebo semeno rostliny ${a.mid}.` });
type('rostlinauziti', { l: 'rostlina', r: '?popis', domain: 'priroda', fwd: a => `Co souvisí s rostlinou ${a.mid}?`, rev: b => `Se kterou rostlinou souvisí ${b.phrase ? q(b.name) : b.mid}?`, why: (a, b) => `${b.phrase ? q(b.name) : b.name} souvisí s rostlinou ${a.mid}.` });
type('houba', describe('priroda', 'rostlina', { fwd: a => `Co platí o houbě jménem ${a.mid}?`, rev: b => `O které houbě platí ${q(b.name)}?` }));
type('hnizdo', describe('priroda', '?zvire', { fwd: a => `Který domov patří ke druhu ${a.mid}?`, rev: b => `Ke kterému zvířeti patří domov ${q(lower(b.name))}?` }));
type('plemenozeme', { l: 'zeme', r: '?zvire', domain: 'priroda', origin: true, fwd: a => `Které plemeno pochází ${a.from}?`, rev: b => `Ze které země pochází plemeno ${b.mid}?`, why: (a, b) => `Plemeno ${b.mid} pochází ${a.from}.` });
type('pravek', describe('priroda', '?zvire', { fwd: a => `Co platí o pravěkém tvorovi jménem ${a.mid}?`, rev: b => `O kterém pravěkém tvorovi platí ${q(b.name)}?` }));
type('doba', { l: 'pojem', r: '?zvire', domain: 'priroda', hard: 0.25, fwd: a => `Který tvor patří do období ${a.mid}?`, rev: b => `Do kterého období patří ${b.mid}?`, why: (a, b) => `${b.name} patří do období ${a.mid}.` });
type('vyrobek', { l: 'firma', r: '?vyrobek', domain: 'technika', fwd: a => `Který výrobek nebo služba patří firmě ${a.name}?`, rev: b => `Která firma stojí za jménem ${b.name}?`, why: (a, b) => `Za jménem ${b.name} stojí firma ${a.name}.` });
type('firmazeme', { l: 'zeme', r: 'firma', domain: 'technika', origin: true, fwd: a => `Která značka pochází ${a.from}?`, rev: b => `Ze které země pochází značka ${b.name}?`, why: (a, b) => `Značka ${b.name} pochází ${a.from}${b.year ? `, vznik ${b.year}` : ''}.` });
type('zakladatel', { l: 'osoba', r: '?firma', domain: 'technika', fwd: a => `Která značka vděčí za svůj vznik jménu ${a.name}?`, rev: b => `Kdo stojí za vznikem značky ${b.name}?`, why: (a, b) => `Za vznikem značky ${b.name} stojí ${a.name}.` });
type('firmamesto', { l: 'mesto', r: '?firma', domain: 'technika', fwd: a => `Která firma nebo značka je doma ${a.in}?`, rev: b => `Které město je domovem značky ${b.name}?`, why: (a, b) => `Značka ${b.name} je doma ${a.in}.` });
type('jidlomesto', { l: 'mesto', r: '?jidlo', domain: 'jidlo', fwd: a => `Která pochoutka nebo nápoj patří k městu ${a.name}?`, rev: b => `Ke kterému městu patří ${b.mid}?`, why: (a, b) => `${b.name} patří k městu ${a.name}.` });
type('akcemesto', { l: 'mesto', r: 'akce', domain: 'hudba', fwd: a => `Která akce patří k městu ${a.name}?`, rev: b => `Ke kterému městu patří ${b.mid}?`, why: (a, b) => `${b.name} patří k městu ${a.name}.` });
type('mestojine', describe('historie', 'mesto', { fwd: a => `Co patří k místu ${a.name}?`, rev: b => `Ke kterému místu patří ${q(b.name)}?` }));
type('doprava', describe('technika', '?vyrobek', { fwd: a => `Co patří ke jménu ${a.name}?`, rev: b => `Ke kterému dopravnímu prostředku nebo stavbě patří ${q(b.name)}?` }));
type('zkratky', describe('technika', 'pojem', { fwd: a => `Co znamená ${a.name}?`, rev: b => `Jak se jmenuje ${q(lower(b.name))}?` }));
type('jidlozeme', { l: 'zeme', r: 'jidlo', domain: 'jidlo', fwd: a => `Které jídlo nebo pití patří ${a.to}?`, rev: b => `Ke které zemi patří ${b.mid}?`, why: (a, b) => `${b.name} patří ${a.to}.` });
type('surovina', { l: 'jidlo', r: 'pojem', domain: 'jidlo', fwd: a => `Co je základem receptu ${q(a.mid)}?`, rev: b => `Ke kterému jídlu nebo pití patří ${q(b.mid)}?`, why: (a, b) => `${b.name}: základ receptu ${q(a.mid)}.` });
type('koktejl', { l: 'jidlo', r: 'pojem', domain: 'jidlo', fwd: a => `Co nesmí chybět v nápoji ${a.name}?`, rev: b => `Ve kterém nápoji nesmí chybět ${b.mid}?`, why: (a, b) => `${a.name}: ${b.mid}.` });
type('podnik', { l: 'firma', r: '?jidlo', domain: 'jidlo', fwd: a => `Co patří ke značce ${a.name}?`, rev: b => `Ke které značce patří ${b.mid}?`, why: (a, b) => `${b.name} patří ke značce ${a.name}.` });
type('malir', { l: 'osoba', r: 'dilo', domain: 'umeni', fwd: a => `Které dílo ${a.v('vytvořil')} ${a.name}?`, rev: b => `Kdo vytvořil dílo ${b.name}?`, why: (a, b) => `Dílo ${b.name} ${a.v('vytvořil')} ${a.name}${b.year ? ` (${b.year})` : ''}.` });
type('sochar', { ...T.malir, r: '?dilo', id: 'sochar', rev: b => `Kdo vytvořil sochařské dílo ${b.name}?`, fwd: a => `Které sochařské dílo ${a.v('vytvořil')} ${a.name}?` });
type('obrazmuzeum', { l: '?misto', r: 'dilo', domain: 'umeni', hard: 0.25, fwd: a => `Které dílo najdeš na místě jménem ${a.name}?`, rev: b => `Kde uvidíš dílo ${b.name}?`, why: (a, b) => `${a.name}: tady uvidíš dílo ${b.name}.` });
type('sochamesto', { l: 'mesto', r: '?dilo', domain: 'umeni', place: true, fwd: a => `Kterou sochu nebo pomník najdeš ${a.in}?`, rev: b => `Ve kterém městě se nachází dílo ${b.name}?`, why: (a, b) => `Dílo ${b.name} se nachází ${a.in}.` });
type('sloh', { l: 'sloh', r: '?misto', domain: 'umeni', expert: true, fwd: a => `Co je příkladem slohu nebo směru ${a.mid}?`, rev: b => `Do kterého slohu nebo směru patří ${b.name}?`, why: (a, b) => `${b.name}: ${a.mid}.` });
type('pribeh', describe('literatura', '?serial', { fwd: a => `Co patří do příběhu ${a.name}?`, rev: b => `Do kterého příběhu patří ${q(b.name)}?`, why: (a, b) => `${b.name}: příběh ${a.name}.` }));
type('civil', { l: '?postava', r: 'pojem', domain: 'film', fwd: a => `Které občanské jméno patří ke jménu ${a.name}?`, rev: (b, a) => (a.kind === 'osoba' ? `Pod jakým jménem se ${a.v('proslavil')} ${b.name}?` : `Pod jakým jménem je ${b.sex === 'f' ? 'známá' : 'známý'} ${b.name}?`), why: (a, b) => `${a.name}: vlastním jménem ${b.name}.` });
type('hrdinaatribut', describe('film', '?postava'));
type('partner', describe('film', '?postava'));
type('slovopuvod', { l: 'pojem', r: 'jazyk', domain: 'literatura', fwd: a => `Ze kterého jazyka pochází slovo ${q(a.mid)}?`, rev: b => `Které slovo pochází ${outOfTongue(b)}?`, why: (a, b) => `Slovo ${q(a.mid)} pochází ${outOfTongue(b)}.` });
type('pismopozdrav', { l: 'jazyk', r: 'popis', domain: 'literatura', fwd: a => `Které slovo nebo slovní spojení patří do jazyka ${a.mid}?`, rev: b => `Do kterého jazyka patří ${q(b.name)}?`, why: (a, b) => `${q(b.name)}: ${a.mid}.` });
type('barvavlajky', { l: 'popis', r: 'zeme', domain: 'zemepis', fwd: a => `Ke kterému státu patří vlajka: ${lower(a.name)}?`, rev: b => `Co je na vlajce ${b.of}?`, why: (a, b) => `Vlajka ${b.of}: ${lower(a.name)}.` });
type('rekordy', describe('zemepis', '?misto', { fwd: a => `Co platí o místě ${a.name}?`, rev: b => `O kterém místě platí ${q(b.name)}?` }));
// --- Druhá etapa (soubory povolani, zvyky, vecernicky, cisla, zdravi, obloha, slovicka, znacky, kuchyne, smery, bohove, rostliny, zvirata, realie) ---
// Pomocník: oba směry a vysvětlení na jednom řádku
const link = (id, l, r, domain, fwd, rev, why, extra = {}) => type(id, { l, r, domain, fwd, rev, why, ...extra });
link('pomucka', 'pojem', '?pojem', 'technika', a => `Co patří k povolání ${a.mid}?`, b => `Ke kterému povolání patří ${b.mid}?`, (a, b) => `${b.name} patří k povolání ${a.mid}.`);
link('profese', 'pojem', '?postava', 'literatura', a => `Která postava má povolání ${a.mid}?`, b => `Které povolání má postava jménem ${b.name}?`, (a, b) => `${b.name}: povolání ${a.mid}.`);
link('zivobyti', 'pojem', '?osoba', 'historie', a => `Které slavné jméno má v životopise také povolání ${a.mid}?`, b => `Které povolání má v životopise také ${b.name}?`, (a, b) => `${b.name}: v životopise je i povolání ${a.mid}.`);
link('patron', '?pojem', 'pojem', 'mytologie', a => `Které povolání podle tradice ochraňuje ${a.mid}?`, b => `Kdo podle tradice ochraňuje povolání ${b.mid}?`, (a, b) => `${a.name} podle tradice ochraňuje povolání ${b.mid}.`);
link('zvyk', '?pojem', '?pojem', 'mytologie', a => `Co patří ke svátku nebo období ${q(a.name)}?`, b => `Ke kterému dni nebo období patří ${b.mid}?`, (a, b) => `${b.name} patří ke svátku nebo období ${q(a.name)}.`);
link('svatekzeme', 'zeme', '?pojem', 'mytologie', a => `Který svátek, slavnost nebo zvyk patří ${a.to}?`, b => `Ke které zemi patří ${b.mid}?`, (a, b) => `${b.name} patří ${a.to}.`);
link('nadilka', 'zeme', '?postava', 'mytologie', a => `Kdo podle tradice nosí zimní nadílku ${a.in}?`, b => `Ve které zemi podle tradice nosí zimní nadílku ${b.name}?`, (a, b) => `${b.name} podle tradice nosí nadílku ${a.in}.`);
const drawn = (node) => (node.kind === 'postava' ? `výtvarnou podobu postav${node.sex === 'p' ? ', které se jmenují' : 'y, která se jmenuje'} ${node.name}` : node.kind === 'serial' ? `výtvarnou podobu seriálu ${node.name}` : `ilustrace ke knize ${node.name}`);
link('ilustrace', 'osoba', '?kniha', 'umeni', (a, b) => (b.kind === 'postava' ? `Které postavě ${a.v('vytvořil')} výtvarnou podobu ${a.name}?` : b.kind === 'serial' ? `Kterému seriálu ${a.v('vytvořil')} výtvarnou podobu ${a.name}?` : `Kterou knihu ${a.v('ilustroval')} ${a.name}?`),
    b => `Kdo vytvořil ${drawn(b)}?`, (a, b) => `${a.name} ${a.v('vytvořil')} ${drawn(b)}.`);
link('ceskyhlas', 'osoba', '?serial', 'film', (a, b) => (b.kind === 'serial' ? `Který seriál ${a.v('vyprávěl')} ${a.name}?` : `Komu ${a.v('propůjčil')} český hlas ${a.name}?`),
    b => (b.kind === 'serial' ? `Čí hlas vypráví seriál ${b.name}?` : `Čí český hlas patří ke jménu ${b.name}?`), (a, b) => (b.kind === 'serial' ? `Seriál ${b.name} ${a.v('vyprávěl')} ${a.name}.` : `${b.name}: český hlas ${a.v('propůjčil')} ${a.name}.`));
link('pribehvedy', '?osoba', '?pojem', 'veda', a => `Co patří v příbězích z dějin vědy ke jménu ${a.name}?`, b => `Ke kterému jménu z dějin vědy patří ${b.mid}?`, (a, b) => `Ke jménu ${a.name} patří ${b.mid}.`);
link('nadile', 'dilo', '?postava', 'umeni', a => `Kdo je na výtvarném díle ${a.name}?`, b => `Na kterém výtvarném díle je ${b.name}?`, (a, b) => `Na díle ${a.name} je ${b.name}.`);
link('dilozvire', 'dilo', '?zvire', 'umeni', a => `Které zvíře je na díle ${a.name}?`, b => `Na kterém výtvarném díle je ${b.mid}?`, (a, b) => `Na díle ${a.name} je ${b.mid}.`);
link('stroj', '?postava', '?vyrobek', 'technika', a => `Který dopravní prostředek patří ke jménu ${a.name}?`, b => `Ke kterému jménu patří dopravní prostředek ${b.mid}?`, (a, b) => `Ke jménu ${a.name} patří ${b.mid}.`);
link('mazlicek', '?osoba', '?zvire', 'priroda', a => `Které zvíře je v životě nebo díle spojené se jménem ${a.name}?`, b => `Ke kterému slavnému jménu patří v životě nebo díle ${b.mid}?`, (a, b) => `Ke jménu ${a.name} patří ${b.mid}.`);
link('predmet', '?postava', '?pojem', 'literatura', a => `Který předmět patří ke jménu ${a.name}?`, b => `Ke kterému jménu patří ${b.mid}?`, (a, b) => `Ke jménu ${a.name} patří ${b.mid}.`);
link('pocet', 'cislo', 'popis', 'veda', a => `Co z toho odpovídá číslu ${a.name}?`, b => `Které číslo patří k heslu ${q(b.name)}?`, (a, b) => `${q(b.name)}: ${a.name}.`);
link('cislopribeh', 'cislo', 'popis', 'literatura', a => `Co z toho odpovídá číslu ${a.name}?`, b => `Které číslo patří k heslu ${q(b.name)}?`, (a, b) => `${q(b.name)}: ${a.name}.`);
const strings = (n) => (Number(n) < 5 ? 'struny' : 'strun');
link('struny', 'cislo', 'nastroj', 'hudba', a => `Který hudební nástroj má obvykle ${a.name} ${strings(a.name)}?`, b => `Kolik strun ${count(b, 'má', 'mají')} obvykle ${b.mid}?`, (a, b) => `${b.name} ${count(b, 'má', 'mají')} obvykle ${a.name} ${strings(a.name)}.`);
link('nohy', 'cislo', '?zvire', 'priroda', a => `Které zvíře má tolik nohou nebo chapadel: ${a.name}?`, b => `Kolik nohou nebo chapadel má ${b.mid}?`, (a, b) => `${b.name}: počet nohou nebo chapadel ${a.name}.`);
link('nemoc', 'pojem', 'pojem', 'veda', a => `Která nemoc nebo potíž patří k části těla ${q(a.mid)}?`, b => `Ke které části těla patří nemoc nebo potíž ${q(b.mid)}?`, (a, b) => `${b.name}: nemoc nebo potíž, která patří k části těla ${q(a.mid)}.`);
link('nemocosoba', 'pojem', '?osoba', 'historie', a => `Ke kterému jménu patří nemoc nebo postižení ${q(a.mid)}?`, b => `Která nemoc nebo postižení je spojené se jménem ${b.name}?`, (a, b) => `${b.name}: ${a.mid}.`);
link('prenasec', '?zvire', 'pojem', 'veda', a => `Kterou nemoc může přenést nebo šířit ${a.mid}?`, b => `Které zvíře může přenést nebo šířit nemoc ${q(b.mid)}?`, (a, b) => `${b.name}: nemoc, kterou může přenést nebo šířit ${a.mid}.`);
link('vitr', 'zeme', 'pojem', 'veda', a => `Který vítr nebo jev v ovzduší patří ${a.to}?`, b => `Ke které zemi patří ${b.mid}?`, (a, b) => `${b.name} patří ${a.to}.`);
link('slozeni', '?material', 'prvek', 'veda', a => `Který chemický prvek v sobě má ${lowerPhrase(a.name)}?`, b => `Co z toho obsahuje prvek ${b.mid}?`, (a, b) => `${a.name}: obsahuje prvek ${b.mid}.`);
link('organizace', '?pojem', '?osoba', 'historie', a => `Které jméno patří k organizaci ${a.name}?`, b => `Ke které organizaci patří ${b.name}?`, (a, b) => `${b.name} patří k organizaci ${a.name}.`);
link('mytrostlina', '?postava', '?rostlina', 'mytologie', a => `Která rostlina nebo plod patří v mýtech, legendách nebo bibli ke jménu ${a.name}?`, b => `Ke kterému jménu z mýtů a legend patří ${b.mid}?`, (a, b) => `Ke jménu ${a.name} patří ${b.mid}.`);
link('souhvezdi', 'pojem', '?teleso', 'veda', a => `Která hvězda nebo skupina hvězd patří do souhvězdí ${a.name}?`, b => `Do kterého souhvězdí patří ${b.name}?`, (a, b) => `${b.name} patří do souhvězdí ${a.name}.`, { hard: 0.25 });
link('znameni', 'pojem', 'mesicroku', 'mytologie', a => `Ve kterém měsíci začíná znamení zvěrokruhu ${a.name}?`, b => `Které znamení zvěrokruhu začíná v měsíci ${b.mid}?`, (a, b) => `Znamení ${a.name} začíná v měsíci ${b.mid}.`);
link('zivel', 'pojem', 'pojem', 'mytologie', a => `Které znamení zvěrokruhu patří k živlu ${a.mid}?`, null, (a, b) => `Znamení ${b.name} patří k živlu ${a.mid}.`, { noRev: true });
link('planetabuh', '?postava', 'teleso', 'mytologie', a => `Které těleso sluneční soustavy má římské jméno řeckého božstva ${a.name}?`, b => `Které řecké božstvo odpovídá římskému jménu tělesa ${b.name}?`, (a, b) => `${a.name} má u Římanů jméno ${b.name}, stejně jako těleso sluneční soustavy.`);
link('rceni', '?zvire', 'popis', 'literatura', a => `Do kterého rčení doplníš zvíře ${a.mid}?`, b => `Které zvíře chybí ve rčení ${q(b.name)}?`, (a, b) => `Ve rčení ${q(b.name)} chybí ${a.mid}.`);
link('rcenitelo', '?pojem', 'popis', 'literatura', a => `Do kterého rčení doplníš část těla ${q(a.mid)}?`, b => `Která část těla chybí ve rčení ${q(b.name)}?`, (a, b) => `Ve rčení ${q(b.name)} chybí ${a.mid}.`);
link('prirovnani', '?zvire', 'popis', 'literatura', a => `Které přirovnání končí slovem ${a.mid}?`, b => `Jak pokračuje přirovnání ${q(b.name)}?`, (a, b) => `${b.name} ${a.mid}.`);
link('hlaska', '?film', 'popis', 'film', a => `Která hláška zazní ve filmu ${a.name}?`, b => `Ve kterém filmu zazní hláška ${q(b.name)}?`, (a, b) => `Hláška ${q(b.name)} zazní ve filmu ${a.name}${a.year ? ` z roku ${a.year}` : ''}.`);
link('veta', '?kniha', 'popis', 'literatura', a => `Která věta patří do díla ${a.name}?`, b => `Ze kterého díla pochází věta ${q(b.name)}?`, (a, b) => `Věta ${q(b.name)} pochází z díla ${a.name}.`);
link('zkratka', '?pojem', 'popis', 'technika', a => `Co se skrývá za zkratkou ${a.name}?`, b => `Která zkratka patří k heslu ${q(b.name)}?`, (a, b) => `${a.name}: ${b.name}.`);
link('sidlo', 'mesto', '?pojem', 'historie', a => `Která organizace nebo instituce sídlí ${a.in}?`, b => `Ve kterém městě sídlí ${b.name}?`, (a, b) => `${b.name} sídlí ${a.in}.`);
link('prezdivka', '?osoba', 'pojem', 'historie', a => `Která přezdívka nebo přídomek patří ke jménu ${a.name}?`, b => `Ke kterému jménu patří přezdívka nebo přídomek ${q(b.name)}?`, (a, b) => `${a.name}: přezdívka nebo přídomek ${q(b.name)}.`);
link('prezdivkaklubu', '?klub', 'pojem', 'sport', a => `Která přezdívka patří klubu ${a.name}?`, b => `Kterému klubu patří přezdívka ${q(b.name)}?`, (a, b) => `${a.name}: přezdívka ${q(b.name)}.`);
link('slogan', '?firma', 'popis', 'technika', a => `Který slogan patří značce ${a.name}?`, b => `Které značce patří slogan ${q(b.name)}?`, (a, b) => `Slogan ${q(b.name)} patří značce ${a.name}.`);
const colorOf = (node) => node.mid.replace(/á$/, 'ou');
link('barvaznacky', 'pojem', '?firma', 'technika', a => `Která značka má typicky ${colorOf(a)} barvu?`, b => `Která barva je typická pro značku ${b.name}?`, (a, b) => `Značka ${b.name} má typicky ${colorOf(a)} barvu.`);
link('barvakvetu', 'pojem', '?rostlina', 'priroda', a => `Která rostlina má typicky ${colorOf(a)} barvu květů?`, b => `Jakou barvu mají typicky květy, které patří k rostlině ${b.mid}?`, (a, b) => `${b.name}: květy mají typicky ${colorOf(a)} barvu.`);
link('barvasportu', 'pojem', 'popis', 'sport', a => `Co ve sportu má typicky ${colorOf(a)} barvu?`, b => `Jakou barvu má ve sportu ${lowerPhrase(b.name)}?`, (a, b) => `${b.name}: barva ${a.mid}.`);
link('mpz', 'pojem', 'zeme', 'technika', a => `Ke které zemi patří mezinárodní značka ${a.name} na autě?`, b => `Která mezinárodní značka na autě patří ${b.to}?`, (a, b) => `Značka ${a.name} na autě patří ${b.to}.`);
link('dopravazeme', 'zeme', '?vyrobek', 'technika', a => `Který dopravní prostředek nebo dopravní stavba patří ${a.to}?`, b => `Ke které zemi patří ${b.mid}?`, (a, b) => `${b.name} patří ${a.to}.`);
link('jidlopopis', '?jidlo', 'popis', 'jidlo', a => `Co platí o jídle nebo pití jménem ${a.mid}?`, b => `O kterém jídle nebo pití platí ${q(b.name)}?`, (a, b) => `${a.name}: ${lowerPhrase(b.name)}.`);
link('jidlodruh', 'pojem', '?jidlo', 'jidlo', a => `Co patří mezi ${a.acc}?`, b => `Mezi co patří ${b.mid}?`, (a, b) => `${b.name} patří mezi ${a.acc}.`, { hub: true });
link('nadobi', 'pojem', '?jidlo', 'jidlo', a => `Ke kterému jídlu nebo pití patří ${a.mid}?`, b => `Která kuchyňská pomůcka nebo nádoba patří k jídlu nebo pití jménem ${b.mid}?`, (a, b) => `${a.name} patří k jídlu nebo pití jménem ${b.mid}.`);
link('klubzvire', '?klub', '?zvire', 'sport', a => `Které zvíře patří jako symbol, maskot nebo přezdívka ke klubu ${a.name}?`, b => `Ke kterému klubu patří jako symbol, maskot nebo přezdívka ${b.mid}?`, (a, b) => `${b.name} patří jako symbol, maskot nebo přezdívka ke klubu ${a.name}.`);
link('knihazvire', '?kniha', '?zvire', 'literatura', a => `Které zvíře má důležitou roli v knize ${a.name}?`, b => `Ve které knize má důležitou roli ${b.mid}?`, (a, b) => `${b.name} má důležitou roli v knize ${a.name}.`);
link('rostlinajmeno', '?osoba', '?rostlina', 'priroda', a => `Která rostlina je v životě nebo díle spojená se jménem ${a.name}?`, b => `Ke kterému slavnému jménu patří v životě nebo díle ${b.mid}?`, (a, b) => `Ke jménu ${a.name} patří ${b.mid}.`);
link('jidlozvire', '?jidlo', '?zvire', 'jidlo', a => `Od kterého zvířete pochází hlavní surovina pro ${q(a.mid)}?`, b => `Které jídlo nebo pití vzniká hlavně ze suroviny, kterou dá ${b.mid}?`, (a, b) => `${a.name}: hlavní surovinu dá ${b.mid}.`);
link('filmtema', 'film', 'pojem', 'film', a => `Které téma patří k filmu ${a.name}?`, b => `Ke kterému filmu patří téma ${q(b.mid)}?`, (a, b) => `K filmu ${a.name}${a.year ? ` z roku ${a.year}` : ''} patří téma ${q(b.mid)}.`);
link('filmjidlo', 'film', '?jidlo', 'jidlo', a => `Které jídlo nebo pití patří k filmu ${a.name}?`, b => `Ke kterému filmu patří ${b.mid}?`, (a, b) => `K filmu ${a.name}${a.year ? ` z roku ${a.year}` : ''} patří ${b.mid}.`);
const style = (domain) => ['sloh', 'osoba', domain, a => `Kdo patří ke slohu nebo směru ${a.mid}?`, b => `Ke kterému slohu nebo směru patří ${b.name}?`, (a, b) => `${b.name}: ${a.mid}.`];
link('smer', ...style('umeni'));
link('smerhudby', ...style('hudba'));
link('smerliteratury', ...style('literatura'));
link('motiv', 'osoba', 'popis', 'umeni', a => `Co je typické pro výtvarné jméno ${a.name}?`, b => `Pro které výtvarné jméno je typické ${q(b.name)}?`, (a, b) => `${a.name}: ${lowerPhrase(b.name)}.`);
link('divadlo', '?misto', '?osoba', 'umeni', a => `Které jméno patří k divadelní scéně ${q(a.name)}?`, b => `Ke které divadelní scéně patří ${b.name}?`, (a, b) => `${b.name} patří k divadelní scéně ${q(a.name)}.`);
link('odev', 'pojem', '?osoba', 'umeni', a => `Ke kterému jménu patří ${a.mid}?`, b => `Který kousek oblečení nebo doplněk patří ke jménu ${b.name}?`, (a, b) => `Ke jménu ${b.name} patří ${a.mid}.`);
link('mytzvire', '?postava', '?zvire', 'mytologie', a => `Které zvíře patří v příbězích ke jménu ${a.name}?`, b => `Ke kterému jménu z mýtů a legend patří ${b.mid}?`, (a, b) => `Ke jménu ${a.name} patří ${b.mid}.`);
link('mytvec', '?postava', 'pojem', 'mytologie', a => `Který předmět nebo zbraň patří v mýtech, legendách nebo bibli ke jménu ${a.name}?`, b => `Ke kterému jménu z mýtů a legend patří ${b.mid}?`, (a, b) => `Ke jménu ${a.name} patří ${b.mid}.`);
link('mytrodic', '?postava', '?postava', 'mytologie', a => `Koho ${/ a /.test(a.name) ? 'mají' : 'má'} v mýtech, legendách nebo bibli mezi svými dětmi ${a.name}?`, b => `Kdo je v mýtech, legendách nebo bibli rodič ${/ a /.test(b.name) ? 'postav' : 'postavy'} jménem ${b.name}?`, (a, b) => `${/ a /.test(b.name) ? 'Postavy' : 'Postava'} jménem ${b.name} ${/ a /.test(b.name) ? 'jsou' : 'je'} v mýtech, legendách nebo bibli ${/ a /.test(b.name) ? 'děti' : 'dítě'} ${/ a /.test(a.name) ? 'postav' : 'postavy'} jménem ${a.name}.`);
link('rostlinaskupina', 'pojem', '?rostlina', 'priroda', a => `Co patří mezi ${a.acc}?`, b => `Mezi co patří ${b.mid}?`, (a, b) => `${b.name} patří mezi ${a.acc}.`, { hub: true });
link('rostlinapuvod', 'kontinent', '?rostlina', 'priroda', a => `Která rostlina má původ ${a.in}?`, b => `Ze které části světa pochází ${b.mid}?`, (a, b) => `${b.name}: původ ${a.in}.`);
link('celed', 'pojem', '?zvire', 'priroda', a => `Které zvíře patří mezi ${a.acc}?`, b => `Mezi které živočichy patří ${b.mid}?`, (a, b) => `${b.name} patří mezi ${a.acc}.`, { hub: true });
link('hlas', '?zvire', 'pojem', 'priroda', a => `Který zvuk vydává ${a.mid}?`, b => `Které zvíře vydává zvuk jménem ${q(b.mid)}?`, (a, b) => `${b.name}: zvuk, který vydává ${a.mid}.`);
link('samec', '?zvire', 'pojem', 'priroda', a => `Které jméno pro samce nebo samici patří ke zvířeti ${a.mid}?`, b => `Ke kterému zvířeti patří samec nebo samice jménem ${b.mid}?`, (a, b) => `${b.name}: samec nebo samice zvířete ${a.mid}.`);
link('mestovyrobek', 'mesto', '?pojem', 'technika', a => `Který výrobek proslavil město ${a.name}?`, b => `Které město proslavila výroba ${b.product}?`, (a, b) => `${b.name}: výrobek, který proslavil město ${a.name}.`);
link('vzorec', '?material', 'pojem', 'veda', a => `Jaký chemický vzorec má ${lowerPhrase(a.name)}?`, b => `Která látka má chemický vzorec ${b.name}?`, (a, b) => `${a.name}: chemický vzorec ${b.name}.`);
link('original', 'film', 'pojem', 'film', a => `Jak se v originále jmenuje film ${a.name}?`, b => `Který film se v originále jmenuje ${b.name}?`, (a, b) => `Film ${a.name}${a.year ? ` z roku ${a.year}` : ''} se v originále jmenuje ${b.name}.`);
export const TYPES = T;
const ALIAS_TYPES = { animak: 'filmpostava', bond: 'role' };

// --- Čtení souborů ---
const strip = (text) => text.replace(/\{[^}]*\}/g, '').trim();
// Tyto soubory se čtou až po ostatních: hlavně přidávají vazby k věcem, které už jinde jsou
const LAST = ['povolani', 'zvyky', 'vecernicky', 'cisla', 'zdravi', 'obloha', 'smery', 'bohove', 'rostliny', 'zvirata', 'kuchyne', 'znacky', 'realie', 'slovicka', 'mosty', 'mosty2', 'napovedy'].map(name => `${name}.txt`);
export const readNet = (dir = DIR) => {
    const forms = {};
    const rows = [];
    for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.txt')).sort((a, b) => LAST.indexOf(a) - LAST.indexOf(b) || (a < b ? -1 : 1))) {
        let section = null;
        fs.readFileSync(path.join(dir, file), 'utf8').split('\n').forEach((line, index) => {
            const at = `${file}:${index + 1}`;
            if (!line.trim() || line.startsWith('//')) return;
            if (line.startsWith('## ')) { const [id, ...flags] = line.slice(3).trim().split(/\s+/); section = { id, cz: flags.includes('cz') }; return; }
            const cut = line.indexOf(' = ');
            if (cut < 0 || !section) { if (file !== 'tvary.txt') throw new Error(`${at}: nejde přečíst „${line}“`); return; }
            const left = line.slice(0, cut).trim();
            const right = line.slice(cut + 3).trim();
            if (file === 'tvary.txt') { (forms[section.id] = forms[section.id] || {})[left] = right; return; }
            for (const raw of right.split(';').map(item => item.trim()).filter(Boolean)) {
                const mark = /^[*+!]/.test(raw) ? raw[0] : '';
                const note = (/\{([^}]*)\}/.exec(raw) || [])[1] || '';
                rows.push({ type: section.id, cz: section.cz, left, right: strip(mark ? raw.slice(1) : raw), mark, note, at });
            }
        });
    }
    // Dvě jména jedné věci („stejne“ v tvary.txt) se čtou jako jedno
    const same = forms.stejne || {};
    const one = (text) => { const at = text.lastIndexOf('@'); const name = at > 0 ? text.slice(0, at) : text; return same[name] ? same[name] + (at > 0 ? text.slice(at) : '') : text; };
    for (const row of rows) { row.left = one(row.left); row.right = one(row.right); }
    return { rows, forms };
};

// --- Osoby: rod podle jména ---
const FEMALE = new Set(('Desireless Selina Adele Adina Agatha Agnetha Aja Alena Alexandra Alla Amelia Amy Angela Angelina Anna Anne Annie Antonia Astrid Audrey Ava Barbora Beyoncé Billie Björk Božena Bára Britney Carrie Carrie-Anne Cate Catherine Céline Charlize Charlotta Cher '
    + 'Christina Coco Courtney Dagmar Dana Debbie Demi Diana Dolly Dominika Edith Eleanor Eliška Emily Emma Enya Ester Eva Evita Ewa Florence Frances Frida Gabriela Gal Giorgia Gloria Golda Grace Greta Gwyneth Hana Harper Harriet Hatšepsut Helena Hermiona Hillary Hedy Indira Ingrid Iva Ivana Iveta Isabela Iga '
    + 'Jacqueline Jana Jane Janica Jarmila Jelena Jennifer Jennie Jiřina Joanne Jodie Josefína Joy Judit Julia Karolína Kate Kateřina Katarina Katie Katniss Katy Keira Kim Kleopatra Kristen Kristýna Kylie Květa Lady Lena Libuše Linda Lindsey Liv Liz Louise Lucie Lucy Madeleine Madonna Magdalena Margaret Margot Mariah Maria Marie Marilyn Markéta Marta '
    + 'Martha Martina Mary Matka Meghan Melania Melitta Meryl Michèle Michelle Mikaela Mila Miley Milla Milada Mireille Miroslava Monica Montserrat Naďa Nadia Nana Natalie Nefertiti Nena Nikola Olga Olivia Olympia Oprah Pamela Perchta Petra Princezna Rebecca Renée Rihanna Rosa Rosalind Rosamunde Ruth Sandra Scarlett Selma Serena Shakira Sharon Sigourney Simone Sinéad '
    + 'Steffi Stephenie Stevie-Nicks Stella Suzanne Svatá Sylvie Šárka Štěpánka Taylor Tina Tove Toyen-ne Uma Valentina Vendula Venus Věra Veronika Viktorie Victoria Vivien Whitney Whoopi Yoko Yvetta Zaha Zdena Zdenka Zdislava Zendaya Zoe Zuzana Žofie Královna Císařovna Andie Andrea Anastasia Cameron Adriana Louisa Emmanuelle Barunka Viktorka Princezna Nataša').split(/\s+/));
const NOT_FEMALE = new Set(['Kim Čong-un', 'Kim Ir-sen', 'Leif Eriksson', 'Lucas', 'Billie Joe Armstrong', 'Nikola Tesla', 'Andrea Bocelli']);
const sexOf = (name, item) => {
    if (item && item.sx) return item.sx;
    if (/ová(?: |$)/.test(name) && !/ a /.test(name)) return 'f';
    if (NOT_FEMALE.has(name)) return 'm';
    return FEMALE.has(name.split(' ')[0]) || name === 'Jana z Arku' ? 'f' : 'm';
};
const verb = (sex, word) => {
    if (word === 'podepsán') return sex === 'f' ? 'podepsaná' : sex === 'p' ? 'podepsaní' : 'podepsaný';
    if (word === 'navrhl') return sex === 'f' ? 'navrhla' : sex === 'p' ? 'navrhli' : 'navrhl';
    return sex === 'f' ? `${word}a` : sex === 'p' ? `${word}i` : word;
};

// --- Data témat: fotka, úvod, roky ---
const TOPICS = ['zemepis', 'architektura', 'hudba', 'literatura', 'umeni', 'film', 'sport', 'historie', 'fyzika', 'chemie', 'biologie', 'mytologie', 'geologie', 'technika', 'jidlo'];
export const loadData = (root = ROOT) => {
    const items = new Map();
    for (const topic of TOPICS) for (const item of JSON.parse(fs.readFileSync(path.join(root, 'data', `${topic}.json`), 'utf8')).items) {
        for (const name of new Set([item.n, item.t])) { const key = `${topic}|${item.c}|${name}`; if (!items.has(key)) items.set(key, item); }
    }
    return items;
};
const COUNTRY = Chain.COUNTRY_WORDS;
const wordForms = (forms, name, kind) => {
    const own = (forms.zeme || {})[`${name}@${kind}`] || (forms.zeme || {})[name];
    if (own) { const [from, at, to] = own.split(';').map(part => part.trim()); return { from, in: at, to, of: from.replace(/^ze? /, '') }; }
    const words = COUNTRY[name];
    if (!words) return null;
    const dative = words[1].replace(/^(?:ve?|na) /, '');
    return { from: words[0], in: words[1], to: `${/^(?:[SŠZŽ][^aeiouyáéíóúůýěAEIOUYÁÉÍÓÚŮÝĚ]|K)/.test(name) ? 'ke' : 'k'} ${dative}`, of: words[0].replace(/^ze? /, '') };
};

// --- Síť ---
export const buildNet = ({ rows, forms } = readNet(), data = loadData()) => {
    const nodes = new Map();
    const byName = new Map();
    const problems = [];
    const makeNode = (name, kind, cz) => {
        const id = `${kind}|${name}`;
        if (nodes.has(id)) { const node = nodes.get(id); if (cz) node.cz = true; return node; }
        const info = KINDS[kind];
        if (!info) throw new Error(`Neznámý druh ${kind} (${name})`);
        let found = null;
        let topic = '';
        let icon = info.icon;
        if (!(forms.bezfotky || {})[`${name}@${kind}`]) for (const [t, c, ic] of info.data) { const item = data.get(`${t}|${c}|${name}`); if (item) { if (!found || (item.k && !found.k)) { found = item; topic = t; icon = ic; } if (item.k) break; } }
        const shown = (forms.nazvy || {})[`${name}@${kind}`] || (forms.nazvy || {})[name] || name;
        const sex = kind === 'osoba' ? (/ a |^Bratři |^\S+ové$/.test(name) ? 'p' : sexOf(name, found)) : / a /.test(name) || (kind === 'postava' && /^\S+ové$/.test(name)) ? 'p' : sexOf(name, null);
        const f = (found && found.f) || {};
        const node = { id, key: name, name: shown, kind, icon, cz: Boolean(cz) || Boolean(found && found.cz), sex, phrase: Boolean(info.phrase), geo: Boolean(info.geo), known: found ? (found.k ? 1 : 0) : -1, edges: [], item: found, topic,
            mid: info.common ? midOf(shown, (forms.velka || {})[name]) : (forms.malymi || {})[name] && kind !== 'misto' ? lower(shown) : shown, v: (word) => verb(sex, word) };
        const own = (forms.rokvzniku || {})[`${name}@${kind}`] || (forms.rokvzniku || {})[name];
        const year = own === '-' ? 0 : Number(own || f.year || (kind === 'kapela' || kind === 'firma' ? f.from : 0));
        if (year > 1000 && (own || !f.ya) && !(kind === 'kapela' && (forms.bezroku || {})[name])) { node.year = year; node.yearText = String(year); }
        if (f.born && f.born > 1000) node.born = f.born;
        if (f.died && f.died > 1000) node.died = f.died;
        // Rok narození známý jen přibližně se píše se slovem „asi“
        if (kind === 'osoba' && node.born && (forms.narozeni || {})[name]) { node.born = Number(forms.narozeni[name]); node.bornText = `asi ${node.born}`; }
        if (f.elev && kind === 'hora') node.elev = String(f.elev).replace(/(\d)(?=(\d{3})+$)/g, '$1 ');
        const words = wordForms(forms, name, kind);
        if (words && ['zeme', 'kontinent'].includes(kind)) Object.assign(node, words);
        const place = (forms.mista || {})[`${name}@${kind}`] || (forms.mista || {})[name];
        if (place && !node.in) node.in = place;
        if (kind === 'jazyk') node.adv = { Řečtina: 'řecky', Čeština: 'česky', Němčina: 'německy', Francouzština: 'francouzsky', Latina: 'latinsky', Hebrejština: 'hebrejsky' }[name] || lower(name).replace(/ština$/, 'sky').replace(/čtina$/, 'cky').replace(/ctina$/, 'cky');
        node.plural = Boolean((forms.mnozne || {})[name]) || (kind === 'osoba' && sex === 'p') || (kind === 'postava' && / a /.test(name));
        if (['surovina', 'prvek', 'material'].includes(kind)) node.gen = (forms.zceho || {})[name];
        if ((forms.vyroba || {})[name]) node.product = forms.vyroba[name];
        if ((forms.vyrobeno || {})[name]) node.made = forms.vyrobeno[name];
        if (kind === 'leta') { const decade = Number((/^\d{4}/.exec(name) || [])[0]); node.name = decade >= 2000 ? `Léta ${decade} až ${decade + 9}` : `${decade % 100}. léta 20. století`; node.mid = lower(node.name); node.when = decade >= 2000 ? `v letech ${decade} až ${decade + 9}` : `${[20, 30, 40].includes(decade % 100) ? 've' : 'v'} ${decade % 100}. letech 20. století`; node.decade = decade; }
        if (kind === 'stoleti') { const number = parseInt(name, 10); node.when = `${[2, 3, 4, 12, 13, 14].includes(number) || number >= 20 ? 've' : 'v'} ${name}`; node.from = `${[2, 3, 4, 6, 7, 12, 13, 14, 16, 17, 20, 21].includes(number) ? 'ze' : 'z'} ${name}`; }
        if (kind === 'more') node.gen = (forms.more || {})[name];
        if (kind === 'cena') node.accusative = (forms.ceny || {})[name] || lower(name);
        if ((forms.barvy || {})[name]) node.adj = forms.barvy[name];
        if ((forms.mezi || {})[name]) node.acc = forms.mezi[name];
        nodes.set(id, node);
        if (!byName.has(name)) byName.set(name, []);
        byName.get(name).push(node);
        return node;
    };
    // Jméno a výchozí druh strany → uzel; „?druh“ = nejdřív stejné jméno odjinud ze sítě
    const side = (text, spec, cz, strict) => {
        const at = text.lastIndexOf('@');
        const name = at > 0 ? text.slice(0, at) : text;
        const tag = at > 0 ? text.slice(at + 1) : '';
        if (tag) return makeNode(name, KINDS[tag] ? tag : TAGS[tag] || (() => { throw new Error(`Neznámá značka @${tag} (${text})`); })(), cz);
        if (SAME[spec]) { const kind = data.get(`hudba|kapely|${name}`) || nodes.has(`kapela|${name}`) ? 'kapela' : 'osoba'; return makeNode(name, kind, cz); }
        if (!spec.startsWith('?')) return makeNode(name, spec, cz);
        const kind = spec.slice(1);
        if (nodes.has(`${kind}|${name}`)) return makeNode(name, kind, cz);
        const same = (byName.get(name) || []).filter(node => !strict || strict(node));
        if (same.length === 1) return makeNode(name, same[0].kind, cz);
        if (same.length > 1) problems.push(`nejasné: ${text} (${same.map(node => node.kind).join(', ')}) ${where}`);
        return same.length ? makeNode(name, same[0].kind, cz) : makeNode(name, kind, cz);
    };
    const edges = [];
    const known = new Set();
    const addEdge = (typeId, left, right, row, extra = {}) => {
        const key = `${typeId}|${left.id}|${right.id}`;
        if (known.has(key)) { const old = edges.find(edge => edge.key === key); if (old && old.truth && row.mark !== '+') Object.assign(old, { truth: false, level: row.mark === '*' ? 1 : row.mark === '!' ? 3 : 2 }); return old; }
        known.add(key);
        const edge = { key, type: typeId, a: left, b: right, cz: row.cz, truth: row.mark === '+', level: row.mark === '*' ? 1 : row.mark === '!' ? 3 : 2, note: row.note, at: row.at, ...extra };
        edges.push(edge);
        return edge;
    };
    const isLoose = (row) => { const info = T[ALIAS_TYPES[row.type] || row.type]; return info && (info.l.startsWith('?') || info.r.startsWith('?') || SAME[info.l] || SAME[info.r]); };
    let where = '';
    const work = (row) => {
        where = `${row.at} ${row.type}: ${row.left}`;
        if (row.type === 'hraje') {
            addEdge('filmherec', side(row.left, 'film', row.cz), side(row.right, 'osoba', row.cz), row, { role: '', main: row.mark === '*' });
            return;
        }
        if (row.type === 'role') {
            const film = makeNode(...(row.left.includes('@') ? [row.left.split('@')[0], 'film'] : [row.left, 'film']), row.cz);
            const [actorText, roleText] = row.right.split(':').map(part => part && part.trim());
            const actor = side(actorText, 'osoba', row.cz);
            addEdge('filmherec', film, actor, row, { role: roleText ? roleText.split('@')[0] : '', main: row.mark === '*' });
            if (!roleText) return;
            const role = side(roleText, 'postava', row.cz);
            addEdge('filmpostava', film, role, row, { actor: actor.name });
            addEdge('role', role, actor, row, { film: film.name });
            return;
        }
        const typeId = ALIAS_TYPES[row.type] || row.type;
        const info = T[typeId];
        if (!info) throw new Error(`${row.at}: neznámý typ ${row.type}`);
        if (row.mark === '+' && info.r.startsWith('?') && !row.right.includes('@')) {
            const all = byName.get(row.right) || [];
            if (all.length > 1) { for (const node of all) addEdge(typeId, side(row.left, info.l, row.cz), node, row); return; }
        }
        addEdge(typeId, side(row.left, info.l, row.cz), side(row.right, info.r, row.cz), row);
    };
    for (const row of rows.filter(entry => !isLoose(entry))) work(row);
    for (const row of rows.filter(entry => isLoose(entry))) work(row);
    // „Hlavní roli“ má jen jediná hvězda filmu, u víc hvězd je to „jedna z hlavních rolí“
    const stars = new Map();
    for (const edge of edges) if (edge.type === 'filmherec' && edge.main) stars.set(edge.a, (stars.get(edge.a) || 0) + 1);
    for (const edge of edges) if (edge.type === 'filmherec' && edge.main) edge.main = stars.get(edge.a) === 1;
    // Země původu cizích osobností z dat témat (jednoznačná národnost v popisu), kterým ji ruční síť nedává. Jména v „nezeme“ (tvary.txt)
    // ji nedostanou, protože se narodila jinde nebo patří k víc zemím
    const skip = new Set(Object.keys(forms.nezeme || {}));
    for (const node of [...nodes.values()]) {
        if (node.kind !== 'osoba' || !node.item || skip.has(node.key)) continue;
        if (edges.some(edge => (edge.b === node && edge.a.kind === 'zeme') || (edge.a === node && edge.b.kind === 'zeme'))) continue;
        const text = String(node.item.d || '');
        const from = Chain.nationalitiesIn(text);
        if (from.length !== 1 || from[0] === 'Česko' || from[0] === 'Dominikánská republika' || /původ|národnost|\p{L}-\p{L}+(?:sk|ck)/u.test(text) || !nodes.has(`zeme|${from[0]}`)) continue;
        addEdge('osobazeme', nodes.get(`zeme|${from[0]}`), node, { cz: false, mark: '', note: '', at: 'data' }, { derived: true });
    }
    // Obor: jen osobnosti, které data znají v jediném oboru a síť je nezná jinak (herec, který i režíruje, obor nedostane)
    const oborOf = (topic, c) => ({ spisovatele: 'Literatura', skladatele: 'Hudba', hudebnici: 'Hudba', architekti: 'Architektura', herci: 'Herectví', reziseri: 'Filmová režie', fyzici: 'Fyzika', astronomove: 'Astronomie', chemici: 'Chemie',
        filozofove: 'Filozofie', vynalezci: 'Vynálezy', moda: 'Móda', kuchari: 'Kuchařství', lekari: 'Medicína', umelci: 'Výtvarné umění', ilustratori: 'Výtvarné umění', fotografove: 'Fotografie', sportovci: 'Sport', panovnik: 'Politika', statnik: 'Politika' })[c];
    const EDGE_OBOR = { autor: 'Literatura', sklada: 'Hudba', pisen: 'Hudba', zpev: 'Hudba', filmhudba: 'Hudba', nastroj: '', architekt: 'Architektura', filmherec: 'Herectví', role: 'Herectví', rezie: 'Filmová režie', malir: 'Výtvarné umění', sochar: 'Výtvarné umění',
        sportovec: 'Sport', hrac: 'Sport', prezident: 'Politika', panovnikzeme: 'Politika', vynalezce: 'Vynálezy', objevvedy: 'věda', objevitel: 'cesty', zakladatel: 'firma', kosmonaut: 'vesmír', predloha: 'Literatura', tvurce: 'Literatura' };
    const by = forms.obory || {};
    for (const node of [...nodes.values()]) {
        if (node.kind !== 'osoba') continue;
        const fields = new Set();
        for (const [t, c] of PEOPLE) if (data.get(`${t}|${c}|${node.key}`) && oborOf(t, c)) fields.add(oborOf(t, c));
        for (const edge of edges) { if (edge.a !== node && edge.b !== node) continue; const field = EDGE_OBOR[edge.type]; if (field) fields.add(field); }
        fields.delete('věda');
        node.fields = fields;
        const own = by[node.key];
        if (own ? own === '-' : fields.size !== 1) continue;
        const field = own || [...fields][0];
        for (const extra of String((forms.obortaky || {})[node.key] || '').split(', ')) if (extra) fields.add(extra);
        if (!OBORY.has(field)) continue;
        addEdge('obor', makeNode(field, 'obor', false), node, { cz: node.cz, mark: edges.some(edge => (edge.a === node || edge.b === node) && edge.level === 1 && !edge.truth && !SIDE_FACTS.has(edge.type)) ? '*' : '', note: '', at: 'data' }, { derived: true });
    }
    // Století: celý život v jednom století. Desetiletí: rok vzniku filmu a skupiny z dat
    for (const node of [...nodes.values()]) {
        if (node.kind === 'osoba' && node.born && node.died && node.died > node.born && Math.ceil(node.born / 100) === Math.ceil(node.died / 100) && node.died <= 2000)
            addEdge('stoleti', makeNode(`${Math.ceil(node.born / 100)}. století`, 'stoleti', false), node, { cz: node.cz, mark: '', note: '', at: 'data' }, { derived: true });
        if ((node.kind === 'film' || node.kind === 'kapela') && node.year >= 1930 && node.year < 2020 && !(forms.bezroku || {})[node.key])
            addEdge(node.kind === 'film' ? 'leta' : 'kapelaleta', makeNode(`${Math.floor(node.year / 10) * 10}`, 'leta', false), node, { cz: node.cz, mark: '', note: '', at: 'data' }, { derived: true });
    }
    // Země známých staveb a měst v cizině (stát z dat položky, jen když je jediný)
    for (const edge of [...edges]) {
        if (edge.type !== 'stavbamesto' || edge.truth || edge.cz) continue;
        const codes = ((edge.b.item && edge.b.item.co) || []).map(code => COUNTRY_OF[code]).filter(Boolean);
        if (edge.b.kind !== 'misto' || codes.length !== 1 || codes[0] === 'Česko' || codes[0] === edge.a.key || !nodes.has(`zeme|${codes[0]}`)) continue;
        addEdge('stavbazeme', nodes.get(`zeme|${codes[0]}`), edge.b, { cz: false, mark: edge.level === 1 ? '*' : '', note: '', at: 'data' }, { derived: true });
    }
    for (const node of [...nodes.values()]) {
        if (node.kind !== 'mesto' || !node.item || edges.some(edge => (edge.type === 'mesto' || edge.type === 'hlavni') && edge.b === node)) continue;
        const codes = (node.item.co || []).map(code => COUNTRY_OF[code]).filter(Boolean);
        if (codes.length !== 1 || codes[0] === 'Česko' || codes[0] === node.key || !nodes.has(`zeme|${codes[0]}`)) continue;
        addEdge('mesto', nodes.get(`zeme|${codes[0]}`), node, { cz: false, mark: '', note: '', at: 'data' }, { derived: true });
    }
    // Autor knihy do vysvětlení
    for (const edge of edges) if (edge.type === 'autor' && !edge.truth) edge.b.author = edge.a.name;
    for (const edge of edges) { edge.a.edges.push(edge); if (edge.b !== edge.a) edge.b.edges.push(edge); }
    return { nodes, edges, problems, forms, byName };
};
export const OBORY = new Set(['Literatura', 'Hudba', 'Architektura', 'Herectví', 'Filmová režie', 'Fyzika', 'Astronomie', 'Chemie', 'Filozofie', 'Vynálezy', 'Móda', 'Kuchařství', 'Medicína', 'Výtvarné umění', 'Fotografie', 'Matematika', 'Biologie', 'Objevné cesty', 'Psychologie']);
const COUNTRY_OF = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'countries.json'), 'utf8')).countries).map(([code, info]) => [code, info.name]));
// Značky za @, které nejsou druhem: k čemu patří
const TAGS = { hrad: 'misto', mena: 'pojem', dilo: 'dilo', tym: 'klub', stat: 'zeme', planeta: 'teleso', mesic: 'teleso', objekt: 'misto', socha: 'dilo', obraz: 'dilo', panorama: 'dilo', zamek: 'misto', park: 'misto', vez: 'misto', klaster: 'misto', telo: 'pojem', pojem: 'pojem',
    hracka: 'vyrobek', auto: 'vyrobek', prasek: 'vyrobek', pivo: 'jidlo', napoj: 'jidlo', pastika: 'vyrobek', politik: 'osoba', letec: 'osoba', pohadka: 'kniha', festival: 'akce', lod: 'vyrobek', sonda: 'mise', odev: 'pojem', symbol: 'pojem', jednotka: 'pojem',
    rybnik: 'misto', prehrada: 'misto', spolek: 'firma', znacka: 'firma', bible: 'postava', objev: 'popis', pes: 'postava', houba: 'rostlina', hora2: 'hora', pozdrav: 'popis', ilustrace: 'dilo', rok: 'udalost' };

// Slova názvu, která by v jiném názvu prozradila spojení (kmen aspoň čtyř písmen, bez obecných slov)
const GENERIC = new Set(('hrad zamek palac kostel katedrala bazilika most muzeum galerie divadlo mesto hora hory jezero reka more ostrov ostrovy park narodni kral kralovna princ princezna cisar svaty svata svateho svate velka velky velke mala maly male nova novy nove stara stary stare '
    + 'cerna cerny cerne bila bily bile cervena cerveny zlata zlaty zlate prvni druhy druha druhe treti dolni horni svet sveta svetove republika stat staty cesta dum vila vez brana socha pomnik obraz kniha film pohadka pisen serial hvezda laska zivot smrt noc den dite deti muz zena pan pani '
    + 'pred nad pod mezi proti podle jako kdyz ktery ktera ktere jeho jeji ceska cesky ceske obecna obecny obecne domaci lesni polni jeden dva dve tri ctyri pet sest sedm osm devet deset mistr doktor kapitan valka valky bitva zemi zeme zemre spojene').split(' '));
export const stems = (text) => norm(text).split(' ').filter(word => word.length >= 4 && !GENERIC.has(word)).map(word => word.slice(0, Math.max(4, Math.min(6, word.length - 2))));
export const leaks = (first, second) => {
    const words = norm(second).split(' ');
    return stems(first).some(stem => words.some(word => word.startsWith(stem)));
};
// Totéž pro dva uzly: u dvou osobností rozhodují příjmení, stejné křestní jméno (Karel Čapek a Karel Gott) nic neprozradí
const surnameOf = (node) => { const words = node.name.split(' '); return node.kind !== 'osoba' || words.length < 2 || /[IVX]\.$/.test(node.name) ? node.name : words.slice(1).join(' '); };
// Stejný kořen slova v otázce a v odpovědi (box a boxerské rukavice, Praha a Pražské jaro, Rýn a Kolín nad Rýnem) odpověď prozradí. Porovnává se
// jméno věci z otázky i jeho skloněné tvary, hlásky se střídají (h, g, ž a z, k, č a c, ch a š, ou a u). Kořen, který se mění jinak (Karel a Karlštejn),
// je v tvary.txt v oddílu „pribuzne“, dvojice, které spolu nesouvisí (Svěrák a Svět), v oddílu „nekoren“
const sound = (word) => word.replace(/ch/g, 's').replace(/ou/g, 'u').replace(/[gh]/g, 'z').replace(/k/g, 'c').replace(/y/g, 'i');
const sameStart = (x, y) => { let at = 0; while (at < x.length && at < y.length && x[at] === y[at]) at += 1; return at; };
const listed = (list, fits) => Object.entries(list).some(([one, others]) => others.split(';').some(other => fits(one, other.trim())));
export const sameRoot = (asked, answer, text = '', { nekoren = {}, pribuzne = {} } = {}) => {
    const words = (value) => norm(value).split(' ').filter(Boolean);
    const own = words(asked);
    const all = new Set([...own, ...words(text).filter(word => own.some(name => sameStart(sound(word), sound(name)) >= Math.max(3, name.length - 4)))]);
    for (const x of words(answer)) for (const y of all) {
        const [first, second] = [sound(x), sound(y)];
        const start = sameStart(first, second);
        const close = start >= 4 || (start === 3 && Math.min(first.length, second.length) <= 4);
        if ((close && !listed(nekoren, (one, other) => (one === x && other === y) || (one === y && other === x)))
            || listed(pribuzne, (one, other) => (x.startsWith(one) && y.startsWith(other)) || (y.startsWith(one) && x.startsWith(other)))) return `${y} a ${x}`;
    }
    return '';
};
// Odpověď hned další otázky nesmí být v textu ani ve vysvětlení té předchozí ani jiným tvarem: hlásky se střídají (Praha a v Praze), pohyblivé e mizí
// (Karel a Karla) a platí i krátká slova (býk a v podobě býka). U osobností rozhoduje příjmení, obecná slova jen u názvů, které jiná nemají
// Slova, která nic neprozradí, i když jsou v obou textech
const SMALL = new Set('kdo kam odkud jsme jak pro nad pod bez ale aby van von der del the and let leta letech rok roku stoleti'.split(' '));
const ENDING = /^(?:[aeiou]|[aeiou][ms]|[aeiou]mi|[aeiou]ma|ov[aeiou]|uv|e[zr]o?|emu|er[aeiu]?|n[iae])?$/;
const cores = (word) => {
    const plain = sound(word).replace(/[aeiou]+$/, '').replace(/([^aeiou])\1$/, '$1');
    return [plain, plain.replace(/e([^aeiou])$/, '$1')].filter(core => core.length >= 2);
};
export const betrays = (node, text, { nekoren = {}, pribuzne = {} } = {}) => {
    const said = norm(text).split(' ').filter(Boolean);
    if (/^\d+$/.test(node.name)) return said.includes(node.name);
    const all = norm(surnameOf(node)).split(' ').filter(word => word.length >= 3 && !/^\d/.test(word) && !SMALL.has(word));
    const own = all.filter(word => !GENERIC.has(word));
    return (own.length ? own : all).some(word => said.some(other => {
        if (other === word) return true;
        if (listed(nekoren, (one, two) => (one === word && two === other) || (one === other && two === word))) return false;
        if (listed(pribuzne, (one, two) => (word.startsWith(one) && other.startsWith(two)) || (other.startsWith(one) && word.startsWith(two)))) return true;
        const heard = sound(other);
        return cores(word).some(core => heard.startsWith(core) && (core.length > 3 || ENDING.test(heard.slice(core.length))));
    }));
};
// Krátké jméno (Řím), které na kmeny nestačí: platí jen celé slovo
export const saysShort = (node, text) => { const name = norm(node.name); return /^[a-z]{3}$/.test(name) && !SMALL.has(name) && !GENERIC.has(name) && norm(text).split(' ').includes(name); };
// Jedna věc zapsaná pod dvěma názvy (Obraz a Portrét Doriana Graye): každý název by měl své pravdy a druhý by mohl být nesprávná možnost. Hlídá stejné
// názvy bez háčků a názvy, které se liší jediným slovem. Různé věci s podobným názvem jsou v tvary.txt v oddílu „ruzne“
export const twinNames = (net) => {
    const twins = [];
    const groups = new Map();
    for (const node of net.nodes.values()) {
        if (['popis', 'cena', 'cislo', 'leta', 'stoleti', 'olympiada', 'jazyk'].includes(node.kind)) continue;
        const words = norm(node.key).split(' ').filter(Boolean);
        for (const key of new Set([words.join(' '), ...words.map((word, i) => words.map((x, k) => (k === i ? '*' : x)).join(' '))])) {
            const id = `${node.kind}|${key}`;
            if (!groups.has(id)) groups.set(id, []);
            groups.get(id).push([node, key, words]);
        }
    }
    const allowed = net.forms.ruzne || {};
    const other = (x, y) => (allowed[x] || '').split(';').some(name => name.trim() === y);
    for (const list of groups.values()) for (let i = 0; i < list.length; i += 1) for (let k = i + 1; k < list.length; k += 1) {
        const [[a, key, first], [b, , second]] = [list[i], list[k]];
        const at = key.split(' ').indexOf('*');
        const rest = key.split(' ').filter(word => word.length >= 4).length;
        const [x, y] = [first[at] || '', second[at] || ''];
        if (at >= 0 && (x === y || /\d/.test(x + y) || (rest < 2 && sameStart(x, y) < (first.length > 1 ? 4 : 6)))) continue;
        if (!other(a.key, b.key) && !other(b.key, a.key)) twins.push(`${a.key} a ${b.key} (${a.kind})`);
    }
    return twins;
};
export const leakNames = (first, second) => (first.kind === 'osoba' && second.kind === 'osoba' ? leaks(surnameOf(first), surnameOf(second)) : leaks(first.name, second.name));
