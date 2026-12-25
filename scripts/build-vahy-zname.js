// Sestaví vahy-zname.js: ručně vybrané opravdu známé věci pro Váhy dne (od 26. 12. 2026) a Lehkou volnou hru a vlastní data
// (hmotnost zvířat, délka březosti, kalorie). Seznamy se píšou tady jménem, do modulu jdou Q-id, takže přejmenování v datech nevadí.
// Spuštění: node scripts/build-vahy-zname.js. Seznamy pro už hrané dny NEMĚNIT (změnily by zadání), viz docs/sovicka/64-vahy.md.
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const Vahy = require('../vahy.js');
const items = {};
const load = (topic) => items[topic] || (items[topic] = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topic}.json`), 'utf8')).items);

const STATES = 'Čína, Indie, Spojené státy americké, Indonésie, Brazílie, Nigérie, Rusko, Mexiko, Japonsko, Egypt, Vietnam, Írán, Turecko, Německo, Francie, Spojené království, Thajsko, Jihoafrická republika, Itálie, Jižní Korea, Španělsko, Keňa, Argentina, Ukrajina, Irák, Polsko, Kanada, Maroko, Peru, Saúdská Arábie, Madagaskar, Austrálie, Severní Korea, Chile, Rumunsko, Nizozemsko, Belgie, Tunisko, Kuba, Česko, Švédsko, Řecko, Portugalsko, Spojené arabské emiráty, Izrael, Maďarsko, Švýcarsko, Bělorusko, Rakousko, Srbsko, Bulharsko, Singapur, Dánsko, Finsko, Norsko, Slovensko, Nový Zéland, Irsko, Chorvatsko, Bosna a Hercegovina, Mongolsko, Litva, Albánie, Slovinsko, Lotyšsko, Estonsko, Kypr, Lucembursko, Černá Hora, Malta, Island';
const LISTS = {
    'zemepis-stat-obyvatele': STATES,
    'zemepis-stat-rozloha': STATES.replace(', Singapur', '').replace(', Malta', ''),
    'zemepis-reka-delka': 'Nil, Amazonka, Jang-c\'-ťiang, Žlutá řeka, Kongo, Mekong, Mississippi, Volha, Yukon, Indus, Rio Grande, Dunaj, Amur, Eufrat, Ganga, Ural, Colorado, Dněpr, Orinoco, Don, Tigris, Rýn, Labe, Visla, Loira, Tisa, Sáva, Odra, Rhôna, Seina, Dráva, Pád, Hudson, Moskva, Vltava, Tibera, Morava, Temže, Lužická Nisa, Jordán, Ohře, Dyje, Sázava, Lužnice, Svratka, Jizera, Berounka, Otava, Svitava, Úpa, Bečva, Orlice',
    'zemepis-hora-vyska': 'Mount Everest, K2, Annapurna, Nanga Parbat, Aconcagua, Chimborazo, Denali, Elbrus, Popocatépetl, Mount Kenya, Ararat, Mont Blanc, Matterhorn, Grossglockner, Fudži, Pico de Teide, Etna, Zugspitze, Olymp, Triglav, Mount St. Helens, Hora Sinaj, Mount Rushmore, Sněžka, Praděd, Králický Sněžník, Plechý, Ben Nevis, Lysá hora, Vesuv, Klínovec, Radhošť, Kleť, Stolová hora, Ještěd, Milešovka, Hostýn, Blaník, Říp, Petřín, Kunětická hora',
    'zemepis-ostrov-rozloha': 'Nová Guinea, Borneo, Sumatra, Velká Británie, Jáva, Irsko, Sachalin, Tchaj-wan, Vancouver, Newfoundland, Kréta, Mallorca, Long Island, Gotland, Skye, Réunion, Lesbos, Fuerteventura, Gran Canaria, Oahu, Maui, Rhodos, Tahiti, Okinawa, Rujána, Lanzarote, Menorca, Korfu, Bornholm, Ibiza, Džerba, Samos, Zakynthos, Kós, Elba, Velikonoční ostrov, Mykonos, Santorini, Capri, Barbuda, Antigua, Wight',
    'zemepis-mesto-obyvatele': 'Praha, Brno, Ostrava, Plzeň, Liberec, Olomouc, České Budějovice, Hradec Králové, Pardubice, Ústí nad Labem, Zlín, Kladno, Havířov, Most, Opava, Jihlava, Frýdek-Místek, Teplice, Karlovy Vary, Karviná, Mladá Boleslav, Chomutov, Děčín, Jablonec nad Nisou, Prostějov, Přerov, Česká Lípa, Třebíč, Tábor, Znojmo, Třinec, Kolín, Cheb, Příbram, Písek, Trutnov, Kroměříž, Vsetín, Uherské Hradiště, Šumperk, Břeclav, Havlíčkův Brod, Hodonín, Klatovy, Strakonice, Kutná Hora, Beroun, Jindřichův Hradec, Žďár nad Sázavou, Mělník, Náchod, Benešov, Pelhřimov, Jičín, Nymburk, Poděbrady, Turnov, Mariánské Lázně, Český Krumlov, Vrchlabí, Domažlice, Litomyšl, Třeboň, Mikulov, Slavkov u Brna, Františkovy Lázně, Telč, Luhačovice, Terezín, Harrachov, Špindlerův Mlýn, Pec pod Sněžkou',
    'architektura-mrakodrapy-vyska': 'Burdž Chalífa, Tokyo Sky Tree, Shanghai Tower, Lotte World Tower, CN Tower, One World Trade Center, Tchaj-pej 101, Empire State Building, Petronas Twin Towers, Berliner Fernsehturm, Tokyo Tower, Eiffelova věž, Burdž al-Arab, Chrysler Building, The Shard, Žižkovský vysílač, Tour Montparnasse, Trump Tower, Turning Torso, Space Needle, 30 St Mary Axe, Rozhledna a televizní vysílač Praděd, AZ Tower, Zvonice svatého Marka, Big Ben, Ještěd, Petřínská rozhledna',
    'architektura-mosty-delka': 'Gotthardský úpatní tunel, Eurotunel, Krymský most, Most Vasca da Gamy, Montblanský tunel, Most přes Öresund, Tunelový komplex Blanka, Golden Gate Bridge, Viadukt Millau, Pelješacký most, Brooklynský most, Bosporský most, Avignonský most, Libeňský most, Žďákovský most, Karlův most, Nuselský most, Széchenyiho řetězový most, London Bridge, Pont du Gard, Trojský most, Vyšehradský železniční most, Tower Bridge, Mánesův most, Čechův most, Kamenný most v Písku, Ponte Vecchio, Most Rialto, Starý most, Most vzdechů, Sky Bridge 721, Millennium Bridge',
    'film-serialy-dily': 'Ulice, Ordinace v růžové zahradě, Simpsonovi, Lokomotiva Tomáš, Námořní vyšetřovací služba, Chirurgové, Griffinovi, Teletubbies, Prasátko Peppa, Myšlenky zločince, Městečko South Park, Kriminálka Las Vegas, Pohotovost, Spongebob v kalhotách, Bořek stavitel, Beverly Hills 90210, Teorie velkého třesku, Dva a půl chlapa, Ženatý se závazky, Tlapková patrola, Taková moderní rodinka, Sběratelé kostí, Pobřežní hlídka, Přátelé, Akta X, Jak jsem poznal vaši matku, Máša a medvěd, Ovečka Shaun, Zoufalé manželky, Čarodějky, Dr. House, Živí mrtví, Castle na zabití, Flintstoneovi, Gilmorova děvčata, Futurama, Mentalista, Specialisté, Ztraceni, Vyprávěj, Alf, Kačeří příběhy, Dexter, Sex ve městě, Útěk z vězení, Vikingové, Rodina Sopránů, Hra o trůny, Hercule Poirot, Perníkový táta, Koruna, Comeback, Papírový dům, Městečko Twin Peaks, Stranger Things, Četnické humoresky, Pan Tau, Zaklínač, 30 případů majora Zemana, Nemocnice na kraji města, Návštěvníci, Hra na oliheň, Wednesday, Mr. Bean, Sherlock, Arabela, My všichni školou povinní, Žena za pultem, Chalupáři, Most!, Černobyl, Byl jednou jeden dům',
    'literatura-dila-strany': 'Vojna a mír, Bídníci, Hrabě Monte Cristo, Pán prstenů, To, Bratři Karamazovi, Harry Potter a Fénixův řád, Idiot, Andělé a démoni, Hra o trůny, Bílá velryba, Osvícení, Osudy dobrého vojáka Švejka za světové války, Dekameron, Tři mušketýři, Jana Eyrová, Zločin a trest, Duna, Jméno růže, Egypťan Sinuhet, Kmotr, Quo vadis, Oliver Twist, Jurský park, Šifra mistra Leonarda, Drákula, Odysseia, Hlava XXII, Chrám Matky Boží v Paříži, Zbabělci, Anna ze Zeleného domu, Mistr a Markétka, Krakatit, Pí a jeho život, Nekonečný příběh, Lolita, Gulliverovy cesty, Harry Potter a vězeň z Azkabanu, Příběh služebnice, 1984, Dvacet tisíc mil pod mořem, Na Větrné hůrce, Pýcha a předsudek, Paní Bovaryová, Harry Potter a Kámen mudrců, Harry Potter a Tajemná komnata, Sto roků samoty, Fantom opery, Heidi, děvčátko z hor, Hvězdy nám nepřály, Nesnesitelná lehkost bytí, Dobrodružství Sherlocka Holmese, Hobit aneb Cesta tam a zase zpátky, Jako zabít ptáčka, Bílý tesák, Žert, Obraz Doriana Graye, Robinson Crusoe, Proces, Kdo chytá v žitě, Na západní frontě klid, Frankenstein, Válka s Mloky, Babička, Pes baskervillský, Cesta do středu Země, Dobrodružství Toma Sawyera, Matylda, Cesta kolem světa za osmdesát dní, Ostrov pokladů, Děvčátko Momo a ukradený čas, Stopařův průvodce po Galaxii, Hoši od Bobří řeky, Ronja, dcera loupežníka, Válka světů, Velký Gatsby, Mechanický pomeranč, Deset malých černoušků, Hamlet, 451 stupňů Fahrenheita, Romeo a Julie, Karlík a továrna na čokoládu, Alenka v říši divů, Spalovač mrtvol, Farma zvířat, Stroj času, Rozmarné léto, Macbeth, Lakomec, O myších a lidech, Volání divočiny, R.U.R., Antigona',
    'biologie-psi-hmotnost': 'Německá doga, Novofundlandský pes, Komondor, Bullmastif, Irský vlkodav, Bloodhound, Rotvajler, Dobrman, Německý ovčák, Výmarský ohař, Aljašský malamut, Rhodéský ridgeback, Český fousek, Greyhound, Baset, Německý boxer, Sibiřský husky, Afghánský chrt, Československý vlčák, Anglický buldok, Anglický kokršpaněl, Francouzský buldoček, Welsh Corgi Pembroke, Český teriér, Bígl, Mops, Shih-tzu, Kavalír King Charles španěl, Jack Russell teriér, Pekingský palácový psík, Maltézský psík, Yorkšírský teriér, Čivava',
    'biologie-pravek-delka': 'Argentinosaurus, Diplodocus, Brachiosaurus, Apatosaurus, Spinosaurus, Elasmosaurus, Edmontosaurus, Tyrannosaurus rex, Allosaurus, Iguanodon, Parasaurolophus, Triceratops, Stegosaurus, Ankylosaurus, Carnotaurus, Dilophosaurus, Plateosaurus, Gallimimus, Liopleurodon, Styracosaurus, Pachycephalosaurus, Plesiosaurus, Deinonychus, Ichthyosaurus, Velociraptor, Oviraptor, Protoceratops, Compsognathus, Archaeopteryx',
    'technika-lode-delka': 'Icon of the Seas, Oasis of the Seas, Queen Mary 2, USS Enterprise, USS Nimitz, RMS Queen Mary, Admiral Kuzněcov, Exxon Valdez, RMS Queen Elizabeth 2, Costa Concordia, USS Missouri, Titanic, Jamato, Charles de Gaulle, Bismarck, RMS Lusitania, Great Eastern, USS Arizona, Carpathia, USS Nautilus, Cutty Sark, HMS Victory, USS Constitution, Vasa, Endurance, Rainbow Warrior, RV Calypso, Fram, Golden Hind, Mary Celeste, Bounty, Victoria, HMS Beagle, Santa María',
    'zemepis-svet-od-prahy': 'Paříž, Londýn, Řím, Moskva, Berlín, New York, Peking, Madrid, Hongkong, Rio de Janeiro, Tokio, Washington, D.C., Jeruzalém, Vídeň, Helsinky, Istanbul, Athény, Varšava, Amsterdam, Stockholm, Chicago, Kyjev, Buenos Aires, Lisabon, Sydney, Bangkok, Káhira, Budapešť, Soul, Ciudad de México, Barcelona, Oslo, Kodaň, Mnichov, Brusel, San Francisco, Nairobi, Dublin, Bukurešť, Benátky, Bombaj, Vilnius, Bělehrad, Hamburk, Sofie, Bratislava, Milán, Riga, Toronto, Dubaj, Reykjavík, Kapské Město, Sarajevo, Záhřeb, Melbourne, Neapol, Curych, Havana, Las Vegas, Edinburgh, Krakov, Drážďany, Gdaňsk, Lipsko, Honolulu, Wellington, Miami',
    'zemepis-cesko-od-prahy': 'Brno, Ostrava, Plzeň, Liberec, Olomouc, České Budějovice, Hradec Králové, Pardubice, Ústí nad Labem, Zlín, Kladno, Opava, Jihlava, Karlovy Vary, Mladá Boleslav, Děčín, Prostějov, Přerov, Třebíč, Tábor, Znojmo, Kolín, Cheb, Příbram, Písek, Trutnov, Kroměříž, Uherské Hradiště, Břeclav, Havlíčkův Brod, Klatovy, Kutná Hora, Beroun, Mělník, Náchod, Benešov, Pelhřimov, Jičín, Nymburk, Poděbrady, Turnov, Mariánské Lázně, Český Krumlov, Domažlice, Litomyšl, Třeboň, Mikulov, Telč, Luhačovice, Terezín, Harrachov, Špindlerův Mlýn, Říčany, Slaný, Kralupy nad Vltavou, Kadaň, Strakonice, Frýdek-Místek'
};
// Vlastní data: typická hmotnost dospělého zvířete v kg, obvyklá délka březosti ve dnech a kalorie (kcal) ve 100 g jídla. Všechno
// jsou obvyklé hodnoty z příruček (kalorie podle tabulek USDA), proto se ve hře ukazují s „asi“
const OWN = {
    zvirata: 'Slon africký 6000, Kosatka dravá 5000, Nosorožec tuponosý 2200, Hroch 1500, Mrož 1100, Žralok bílý 1000, Žirafa 1000, Bizon 800, Kráva 650, Velbloud 550, Kůň 500, Lední medvěd 450, Los 400, Zebra 300, Delfín skákavý 250, Medvěd hnědý 250, Osel 200, Tygr 200, Lev 180, Gorila 160, Jelen 150, Lama 140, Pštros 110, Panda velká 100, Divočák 90, Jaguár 85, Ovce 70, Varan komodský 70, Klokan rudý 65, Levhart 60, Koza 55, Gepard 50, Šimpanz 45, Vlk 40, Tučňák císařský 30, Srnec 25, Bobr 22, Rys ostrovid 20, Jezevec 12, Labuť 10, Koala 9, Vydra 8, Liška 6, Surikata 0.75, Husa 5, Kočka domácí 4.5, Zajíc 4, Slepice 2.5, Ježek 0.9, Morče 1, Veverka 0.35, Křeček 0.12, Myš 0.02',
    brezost: 'Slon africký 660, Nosorožec tuponosý 480, Žirafa 450, Velbloud 400, Zebra 370, Osel 365, Delfín skákavý 360, Lama 350, Kůň 340, Kráva 283, Člověk 270, Zubr 265, Gorila 255, Hroch 240, Jelen 235, Šimpanz 230, Ovce 150, Koza 152, Kapybara 150, Prase 114, Lev 110, Hyena 110, Bobr 107, Tygr 105, Levhart 95, Gepard 92, Surikata 75, Rys ostrovid 70, Kočka domácí 65, Morče 65, Pes 63, Vlk 63, Liška 52, Zajíc 42, Fretka 42, Veverka 38, Koala 35, Ježek 35, Klokan rudý 33, Králík 31, Potkan 22, Myš 20, Křeček 16',
    jidlo: 'Slunečnicový olej 884, Sádlo 900, Máslo 717, Majonéza 680, Vlašské ořechy 654, Mandle 579, Arašídy 567, Hořká čokoláda 560, Čokoládová pomazánka 540, Slanina 540, Mléčná čokoláda 535, Bramborové chipsy 535, Uherský salám 500, Popcorn 387, Cukr 387, Ovesné vločky 380, Kobliha 370, Parmazán 400, Niva 355, Hranolky 310, Med 304, Rozinky 299, Párek 290, Rohlík 290, Mozzarella 280, Datle 280, Eidam 270, Chléb 250, Marmeláda 250, Losos 208, Zmrzlina 207, Avokádo 160, Vařené těstoviny 158, Vařené vejce 155, Vařená rýže 130, Kuřecí prsa 120, Kečup 110, Banán 89, Vařené brambory 87, Víno 83, Hrášek 81, Hroznové víno 69, Bílý jogurt 61, Hruška 57, Borůvky 57, Jablko 52, Ananas 50, Mléko 47, Pomeranč 47, Pivo 43, Kola 42, Mrkev 41, Cibule 40, Jahody 32, Paprika 31, Meloun 30, Žampiony 22, Rajče 18, Okurka 15'
};
const splitNames = (text, names) => {
    // Jména smějí obsahovat čárku (Washington, D.C.; Heidi, děvčátko z hor): bere se nejdelší shoda
    const parts = text.split(', ');
    const list = [];
    for (let i = 0; i < parts.length;) {
        let taken = 0;
        for (let n = Math.min(3, parts.length - i); n > 0 && !taken; n--) if (names.has(parts.slice(i, i + n).join(', '))) taken = n;
        if (!taken) { console.error(`Chybí v datech: ${parts[i]}`); i++; continue; }
        list.push(parts.slice(i, i + taken).join(', '));
        i += taken;
    }
    return list;
};
const known = {};
for (const [id, text] of Object.entries(LISTS)) {
    const prop = Vahy.PROP_BY_ID.get(id);
    const byName = new Map();
    for (const item of load(prop.topic)) if (Vahy.isEligible(prop, item) && (item.k === 1 || !byName.has(item.n))) byName.set(item.n, item);
    const names = splitNames(text, byName);
    if (new Set(names).size !== names.length) throw new Error(`${id}: jméno dvakrát`);
    known[id] = names.map(name => byName.get(name).q);
}
// Druhý průchod (--cile, spouští se sám): cíle, ke kterým se ze seznamů zadání spolehlivě sestaví (šest zkoušek ze šesti), zamíchané
const targets = {};
if (process.argv.includes('--cile')) {
    const core = require('../quiz-core.js');
    const plan = Vahy.DAILY_PLANS.find(one => one.level === 'zname');
    for (const id of plan.topics.flat()) {
        const prop = Vahy.PROP_BY_ID.get(id);
        const own = require('../vahy-zname.js').OWN[prop.own];
        const pool = own || load(prop.topic).filter(item => Vahy.isEligible(prop, item) && Vahy.isListed(prop, item));
        const good = pool.filter(item => [0, 1, 2, 3, 4, 5].filter(i => Vahy.makeRound({ spec: id, items: load(prop.topic), level: 'zname', seed: `cile|${i}`, turn: 0, only: item.q })).length === 6);
        targets[id] = core.shuffle(good.map(item => item.q).sort(), core.createSeededRandom(`vahy|cile|${id}`));
        console.log(`${id}: věcí ${pool.length}, cílů ${good.length}`);
    }
}
const lines = [
    '// Váhy: ručně vybrané opravdu známé věci pro Váhy dne a Lehkou (KNOWN: vlastnost → Q-id) a vlastní data (OWN: zvířata, březost, jídlo).',
    '// Soubor generuje scripts/build-vahy-zname.js (tam jsou seznamy jmen a zdroje), ručně NEUPRAVOVAT. Popis: docs/sovicka/64-vahy.md.',
    '(function (root, factory) {',
    '    const api = factory();',
    "    if (typeof module === 'object' && module.exports) module.exports = api;",
    '    else root.MudrlantVahyZname = api;',
    "})(typeof self !== 'undefined' ? self : this, () => {",
    "    'use strict';",
    '    const KNOWN = {',
    ...Object.entries(known).map(([id, ids], i, all) => `        '${id}': '${ids.join(' ')}'${i < all.length - 1 ? ',' : ''}`),
    '    };',
    '    const TARGETS = {',
    ...Object.entries(targets).map(([id, ids], i, all) => `        '${id}': '${ids.join(' ')}'${i < all.length - 1 ? ',' : ''}`),
    '    };',
    '    const OWN = {',
    ...Object.entries(OWN).map(([id, text], i, all) => `        ${id}: '${text}'${i < all.length - 1 ? ',' : ''}`),
    '    };',
    "    // Vlastní položka ve tvaru položky z dat: { q: 'zvirata-lev', n: 'Lev', c: 'zvirata', k: 1, f: { v: 180 } }",
    '    const own = (id) => OWN[id].split(\', \').map(part => {',
    "        const [, name, value] = /^(.+) ([\\d.]+)$/.exec(part);",
    "        const slug = name.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');",
    '        return { q: `${id}-${slug}`, n: name, t: name, c: id, k: 1, f: { v: Number(value) } };',
    '    });',
    '    return {',
    "        TARGETS: Object.fromEntries(Object.entries(TARGETS).map(([id, ids]) => [id, ids.split(' ')])),",
    "        KNOWN: Object.fromEntries(Object.entries(KNOWN).map(([id, ids]) => [id, new Set(ids.split(' '))])),",
    '        OWN: Object.fromEntries(Object.keys(OWN).map(id => [id, own(id)]))',
    '    };',
    '});', ''
];
fs.writeFileSync(path.join(ROOT, 'vahy-zname.js'), lines.join('\n'));
if (!process.argv.includes('--cile')) require('node:child_process').execFileSync(process.execPath, [__filename, '--cile'], { stdio: 'inherit' });
