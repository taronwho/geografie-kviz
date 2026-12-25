#!/usr/bin/env node
'use strict';
// Obrázky pro Skládačku (puzzle-obrazky.js): ručně vybrané známé a hezké fotky a obrazy z dat témat (Wikimedia Commons).
// Spuštění: node scripts/build-skladacka-obrazky.js. Nový obrázek = jméno (pole n) do seznamu u tématu a skupiny.
// Skládačka dne bere z výsledného modulu pevné pořadí (puzzle.js photoDaily): po nasazení seznam NEMĚNIT, změnilo by se
// pořadí dne i archiv. Nové obrázky patří do nového plánu (viz docs/sovicka/116-skladacka-dilky.md).
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const LISTS = {
    painting: {
        'umeni/obrazy': ['Mona Lisa', 'Poslední večeře', 'Výkřik', 'Hvězdná noc', 'Dívka s perlou', 'Svoboda vede lid na barikády', 'Athénská škola', 'Stvoření Adama', 'Noční hlídka', 'Zrození Venuše', 'Dvorní dámy', 'Jedlíci brambor', 'Imprese, východ slunce', 'Polibek', 'Dáma s hranostajem', 'Slunečnice', 'Zahrada pozemských rozkoší', 'Poutník nad mořem mlhy', 'Vor Medúzy', 'Odpověď záporožských kozáků sultánovi Mehmetovi IV.', 'Americká gotika', 'Dojička', 'Svatba manželů Arnolfiniových', 'Pšeničné pole s vránami', 'Přísaha Horatiů', 'Primavera', 'Terasa kavárny v noci', 'Bar ve Folies Bergère', 'Lovci ve sněhu', 'Svatá rodina se svatou Annou', 'Napoleonova korunovace', 'Hvězdná noc nad Rhônou', 'Sixtinská madona', 'Stavba babylonské věže', 'Burlaci na Volze', 'Hráči karet', 'Zlatá Adele', 'Vyslanci', 'Ofélie', 'Lekníny', 'Napoleon překračující Alpy', 'Svatba v Káni galilejské', 'Whistlerova matka', 'Vůz na seno', 'Dáma se slunečníkem', 'Klanění tří králů – Sandro Botticelli', 'Růžencová slavnost', 'Rudolf II. jako Vertumnus', 'V zemi peciválů', 'Já, portrét-krajina', 'Jízda králů', 'Maroldovo panorama Bitvy u Lipan']
    },
    building: {
        'architektura/stavby': ['Tádž Mahal', 'Koloseum', 'Bílý dům', 'Katedrála Notre-Dame (Paříž)', 'Šikmá věž v Pise', 'Sagrada Família', 'Sixtinská kaple', 'Mešita sultána Ahmeda', 'Katedrála svatého Petra v Kolíně nad Rýnem', 'Westminsterský palác', 'Vítězný oblouk (Paříž)', 'Braniborská brána', 'El Escorial', 'Pantheon', 'Allianz Arena', 'Katedrála Narození Panny Marie v Miláně', 'Kapitol Spojených států amerických', 'Bolšoj těatr', 'Budova Říšského sněmu v Berlíně', 'La Scala', 'Pantheon (Paříž)', 'Dóžecí palác (Benátky)', 'Katedrála Notre-Dame (Remeš)', 'Džama Masdžíd', 'Katedrála svatého Víta v Praze', 'Hawa Mahal', 'Castel del Monte', 'Országház', 'Olympiastadion Mnichov', 'Katedrála svatého Izáka', 'Vídeňská státní opera', 'Mešita Hasana II.', 'Faisalova mešita', 'Casa Milà', 'Katedrála svatého Alexandra Něvského', 'Palác kultury', 'Evangelická katedrála', 'Budova Organizace spojených národů', 'Flatiron Building', 'Erechtheion', 'Tančící dům'],
        'architektura/hrady': ['Pražský hrad', 'Versailles', 'Trosky', 'Buckinghamský palác', 'Moskevský Kreml', 'Špilberk', 'Tower', 'Zámek Hluboká nad Vltavou', 'Zámek Windsor', 'Zámek Konopiště', 'Bran', 'Bojnický zámek', 'Český Krumlov', 'Hofburg', 'Spišský hrad', 'Bezděz', 'Houska', 'Pevnost Boyard', 'Loket', 'Zimní palác', 'Schönbrunn', 'Belveder (palác)', 'Pevnost Königstein', 'Červená Lhota', 'Zámek Miramare', 'Kokořín', 'Zámek Mikulov', 'Buchlov', 'Książ', 'Královský hrad', 'Okoř', 'Blatná', 'Rabí', 'Střekov'],
        'architektura/mosty': ['Tower Bridge', 'Brooklynský most', 'Viadukt Millau', 'Karlův most', 'Starý most', 'Most vzdechů'],
        'architektura/mrakodrapy': ['Burdž Chalífa', 'Tři soutěsky', 'Empire State Building', 'One World Trade Center', 'Willis Tower', 'Petronas Twin Towers', 'Big Ben', 'Tchaj-pej 101', 'Shanghai Tower', 'Abrádž Al-Bajt'],
        'umeni/sochy': ['Socha Svobody', 'Socha Krista Spasitele', 'Malá mořská víla', 'Socha Jednoty', 'Matka vlast volá', 'Myslitel']
    },
    animal: {
        'biologie/savci': ['Kočka domácí', 'Kůň', 'Lev', 'Tur domácí', 'Tygr', 'Ovce domácí', 'Vlk obecný', 'Prase domácí', 'Koza domácí', 'Levhart skvrnitý', 'Osel domácí', 'Prase divoké', 'Medvěd lední', 'Liška obecná', 'Hroch obojživelný', 'Panda velká', 'Žirafa severní', 'Irbis', 'Jaguár americký', 'Los evropský', 'Koala medvídkovitý', 'Puma americká', 'Jezevec lesní', 'Ptakopysk podivný', 'Mrož lední', 'Rys ostrovid', 'Panda červená', 'Mýval severní', 'Veverka obecná', 'Jelen lesní', 'Karakal', 'Kojot prérijní', 'Srnec obecný', 'Kapybara', 'Lama krotká', 'Kočka divoká', 'Serval', 'Lama alpaka', 'Velbloud dvouhrbý', 'Šimpanz učenlivý'],
        'biologie/ptaci': ['Kur domácí', 'Kachna', 'Labuť', 'Pštros dvouprstý', 'Vrabec domácí', 'Krkavec velký', 'Straka obecná', 'Dudek chocholatý', 'Krocan', 'Kos černý', 'Červenka obecná', 'Pelikán', 'Konipas bílý', 'Špaček obecný', 'Volavka popelavá', 'Sojka obecná', 'Sýkora koňadra', 'Vlaštovka obecná', 'Orel skalní', 'Výr velký', 'Čáp bílý', 'Orlovec říční', 'Poštolka obecná', 'Stehlík obecný'],
        'biologie/plazi': ['Varan komodský', 'Zmije obecná', 'Krokodýl mořský', 'Axolotl mexický', 'Kareta obrovská', 'Mlok skvrnitý'],
        'biologie/ryby': ['Karas zlatý', 'Žralok obrovský'],
        'biologie/hmyz': ['Otakárek fenyklový', 'Kudlanka nábožná', 'Slunéčko sedmitečné'],
        'biologie/plemena': ['Německý ovčák', 'Labradorský retrívr', 'Zlatý retrívr', 'Anglický buldok', 'Jezevčík', 'Rotvajler', 'Siamská kočka', 'Mops', 'Sibiřský husky', 'Dalmatin']
    },
    landscape: {
        'zemepis/hora': ['Mount Everest', 'Skalnaté hory', 'Fudži', 'Karpaty', 'Aconcagua', 'K2', 'Denali', 'Pamír', 'Mount Rushmore', 'Altaj', 'Annapurna', 'Matterhorn', 'Nanga Parbat', 'Athos', 'Mount St. Helens'],
        'zemepis/priroda': ['Niagarské vodopády', 'Yellowstonský národní park', 'Grand Canyon', 'Viktoriiny vodopády', 'Iguaçu', 'Uluru', 'Kerepakupai Merú', 'Yosemitský národní park', 'Son Doong', 'Antarktický poloostrov', 'Národní park Serengeti', 'Éllóra', 'Meteora'],
        'geologie/utvary': ['Gejzír', 'Fjord', 'Meandr', 'Korálový útes', 'Duna', 'Impaktní kráter', 'Ledovec'],
        'zemepis/jezero': ['Karibské moře', 'Bajkal', 'Titicaca']
    },
    food: {
        'jidlo/pokrmy': ['Pizza', 'Suši', 'Hamburger', 'Brynzové halušky', 'Hranolky', 'Boršč', 'Špagety', 'Hot dog', 'Falafel', 'Kuskus', 'Lasagne', 'Rámen', 'Ratatouille', 'Paella', 'Taco', 'Guacamole', 'Fish and chips', 'Volské oko', 'Pelmeně', 'Fondue', 'Smažený sýr', 'Burrito', 'Phở', 'Řecký salát', 'Nachos', 'Chačapuri', 'Pekingská kachna', 'Šašlik', 'Šakšúka'],
        'jidlo/sladkosti': ['Chléb', 'Zmrzlina', 'Rohlík', 'Baklava', 'Buchta', 'Americká kobliha', 'Tiramisu', 'Croissant', 'Trdelník', 'Vafle', 'Lívanec', 'Preclík', 'Bageta', 'Sacherův dort', 'Koláč', 'Medovník', 'Brownie', 'Cheesecake'],
        'jidlo/ovoce': ['Jablko', 'Hroznové víno', 'Pomeranč', 'Mango', 'Meruňka', 'Liči', 'Třešně', 'Kiwi', 'Švestka', 'Rybíz', 'Pitahaya', 'Malina', 'Limeta'],
        'jidlo/zelenina': ['Kukuřice', 'Rajče', 'Cibule', 'Česnek', 'Mrkev', 'Hrách', 'Ředkev', 'Chilli paprička', 'Zelí']
    },

};
const cache = {};
const topic = (id) => cache[id] || (cache[id] = JSON.parse(fs.readFileSync(path.join(ROOT, `data/${id}.json`), 'utf8')).items);
const cap = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');
const spaced = (value) => String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const factOf = (kind, item) => {
    const f = item.f || {};
    if (kind === 'painting') return [f.by, f.year ? `${f.ya ? 'kolem roku ' : ''}${f.year}` : '', f.coll].filter(Boolean).join(' · ');
    if (kind === 'landscape' && f.elev > 0 && /hor|sop/i.test(item.d || '')) return `${cap(item.d)} · ${spaced(f.elev)} m n. m.`;
    return cap(item.d || '');
};
const out = {};
for (const [kind, groups] of Object.entries(LISTS)) {
    out[kind] = [];
    for (const [key, names] of Object.entries(groups)) {
        const [topicId, group] = key.split('/');
        for (const name of names) {
            const item = topic(topicId).find(one => one.c === group && (one.n || one.t) === name && one.im && one.ih);
            if (!item) throw new Error(`Chybí ${key}: ${name}`);
            if (out[kind].some(row => row[0] === item.q)) throw new Error(`Dvakrát ${name}`);
            out[kind].push([item.q, item.n || item.t, group, item.im, item.ih, factOf(kind, item)]);
        }
    }
}
const body = Object.entries(out).map(([kind, rows]) => `        ${kind}: [\n${rows.map(row => `            ${JSON.stringify(row)}`).join(',\n')}\n        ]`).join(',\n');
fs.writeFileSync(path.join(ROOT, 'puzzle-obrazky.js'), `// Obrázky pro Skládačku: vygenerováno scripts/build-skladacka-obrazky.js, neupravovat ručně.
// Řádek = [Q-id, název, skupina pro tip, soubor na Commons, začátek haše, fakt po složení]
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPuzzleObrazky = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    return {
${body}
    };
});
`);
for (const [kind, rows] of Object.entries(out)) console.log(kind, rows.length);
