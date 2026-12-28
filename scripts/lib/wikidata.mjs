// Společné pomocníky pro sestavení dat témat z Wikidat (dotazy na query.wikidata.org, zápis do data/)
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const ENDPOINT = 'https://query.wikidata.org/sparql';
// QLever (Univerzita Freiburg) zvládne i dotazy přes celý strom taxonů, na kterých query.wikidata.org vyprší
const QLEVER = 'https://qlever.dev/api/wikidata';
const QLEVER_PREFIXES = `PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX schema: <http://schema.org/> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX p: <http://www.wikidata.org/prop/> PREFIX ps: <http://www.wikidata.org/prop/statement/> PREFIX psn: <http://www.wikidata.org/prop/statement/value-normalized/>
PREFIX pq: <http://www.wikidata.org/prop/qualifier/>
`;
// WIKIDATA_USER_AGENT přepíše hlavičku (obecný název bez adresy a jména účtu, například „quiz-data-builder/1.0“)
const USER_AGENT = process.env.WIKIDATA_USER_AGENT || 'MudrlantBuild/1.0 (https://github.com/taronwho/mudrlant)';

export const CZECHIA = 'Q213';
export const CONTINENTS = { Q46: 'EU', Q48: 'AS', Q15: 'AF', Q49: 'NA', Q18: 'SA', Q538: 'OC', Q55643: 'OC', Q3960: 'OC', Q51: 'AN' };

export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Dotaz SPARQL s opakováním při přetížení (429, 5xx) i výpadku spojení
export const sparql = async (query, endpoint = ENDPOINT, attempts = 6) => {
    for (let attempt = 1; attempt <= attempts; attempt++) {
        let status;
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({ query })
            });
            if (response.ok) return (await response.json()).results.bindings;
            status = `HTTP ${response.status}`;
        } catch (error) {
            status = error.message;
        }
        console.warn(`  ${status}, zkouším znovu (${attempt}/${attempts})`);
        await sleep(15000 * attempt);
    }
    throw new Error('Wikidata neodpovídají');
};
export const qlever = (query, attempts) => sparql(QLEVER_PREFIXES + query, QLEVER, attempts);

// Hodnoty vlastnosti v pořadí výroků (SPARQL pořadí nevrací) s kvalifikátorem pořadí P1545: [[položka, [[hodnota, pořadí|null], …]], …].
// Z API Wikidat po 10 položkách za sebou (souběžné dotazy API odmítá s 429); zastaralé výroky vynechány
export const statementOrder = async (qids, property, onProgress) => {
    const result = [];
    for (let i = 0; i < qids.length; i += 10) {
        const batch = qids.slice(i, i + 10);
        for (let attempt = 1; attempt <= 6; attempt++) {
            try {
                const response = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${batch.join('|')}`,
                    { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(60000) });
                if (response.status === 429 || response.status >= 500) throw new Error(`HTTP ${response.status}`);
                const entities = (await response.json()).entities || {};
                for (const qid of batch) {
                    const claims = (((entities[qid] || {}).claims || {})[property] || []).filter(claim => claim.rank !== 'deprecated' && claim.mainsnak.datavalue);
                    result.push([qid, claims.map(claim => {
                        const ordinal = Number(((claim.qualifiers || {}).P1545 || []).map(qualifier => qualifier.datavalue && qualifier.datavalue.value).find(Boolean));
                        return [claim.mainsnak.datavalue.value.id, Number.isFinite(ordinal) && ordinal > 0 ? ordinal : null];
                    })]);
                }
                break;
            } catch (error) {
                if (attempt === 6) throw error;
                await sleep(5000 * attempt);
            }
        }
        if (onProgress) onProgress(Math.min(i + 10, qids.length), qids.length);
        await sleep(500);
    }
    return result;
};

export const id = (uri) => uri.split('/').pop();
export const round = (n, digits = 0) => Math.round(n * 10 ** digits) / 10 ** digits;
export const values = (qids) => qids.map(q => 'wd:' + q).join(' ');

// Souřadnice na jiném tělese (Olympus Mons na Marsu) mají před bodem odkaz na glóbus – ty vynecháme
export const parsePoint = (wkt) => {
    if (!wkt || wkt.trim().startsWith('<')) return null;
    const match = /Point\(([-\d.eE]+) ([-\d.eE]+)\)/i.exec(wkt);
    return match ? { lon: round(Number(match[1]), 3), lat: round(Number(match[2]), 3) } : null;
};

export const fileName = (commonsUrl) => decodeURIComponent(commonsUrl.split('/Special:FilePath/').pop());

// Náhled fotky přímo z upload.wikimedia.org: cesta podle MD5 názvu souboru
export const thumbHash = (file) => createHash('md5').update(file.replace(/ /g, '_')).digest('hex').slice(0, 2);

// Fotky z Wikidat, které nejdou použít (reports/licence-problemy.md: metadata Commons bez licence, smazaný soubor),
// a volná náhrada z Commons; prázdný řetězec = položka bez fotky
export const PHOTO_REPLACEMENTS = {
    // NASA PIA… bez šablony licence na Commons
    'PIA18317-SaturnMoon-Tethys-Cassini-20150411.jpg': 'Global view of Tethys from Cassini.jpg',
    'PIA24168-Asteroid-99942Apophis-RadarImages-20210326.jpg': '99942 Apophis shape.png',
    // Soubory, které na Commons už nejsou (Wikidata už mají jiné)
    'Bundesarchiv B 145 Bild-F078072-0004, Konrad Adenauer.jpg': 'Konrad Adenauer - 14. CDU-Bundesparteitag-kasf0095.JPG',
    'Parus atricapillus 2 (Marek Szczepanek).jpg': 'Poecile montanus Raschötz 20190905.jpg',
    'Slobodan Milosevic in French delegation 2000.png': 'Stevan Kragujević, Slobodan Milošević, portret.jpg',
    // Mapa, satelitní snímek, plán, znak, pečeť nebo naskenovaný obraz (PNG, GIF, TIF, SVG) místo fotky, když Wikidata mají u položky
    // i skutečnou fotku (další hodnota P18): hlavní hra ani Dobývání jinou než skutečnou fotku neukážou (quiz-core.js isRealPhoto).
    // Ověřeno na všech položkách míst a osob; mince, pečeti a obrázky jiných věcí jako náhrada ne (npm run build:fotky doplní náhrady
    // do hotových dat). Afrika: řeky Shire a Lualaba, jezero Bangweulu, faraon Šešonk I. (místo sfingy z Crystal Palace)
    'Shire (rivière).png': 'Shire fluss liwonde.jpg',
    'Bangweulu NASA satellite photo.PNG': 'Lake Bangweulu.jpg',
    'Lualaba River DRC.svg': 'Rivière Lualaba.jpg',
    'Crystal Palace sphinx.gif': 'HEAD OF Pharaoh Shoshenq I.jpg',
    'Lake Vättern.png': 'Vättern by Sentinel-2.jpg',
    'La Leitha.png': 'Leitha Pitten Schwarza.JPG',
    'Villa Romana del Casale - Plan (numbered).jpg': 'Villa Romana del Casale BW 2025-04-28 11-11-12.jpg',
    'AUT — Bundesland Salzburg — Bezirk Zell am See — Gemeinde Krimml (unterer Wasserfall) animiert Mattes 2021.gif': '1444 - Nationalpark Hohe Tauern - Krimmler Wasserfälle.JPG',
    'Coat of Arms Vladislaus II of Bohemia Křivoklát.jpg': 'Křivoklát, výhled na hrad (2018-05-08; 01).jpg',
    'Domus Aurea NEUTRA.png': 'EingangDomusAurea.jpg',
    'Hannes Meyer 1928.png': 'Hans Emil Meyer OB.F06496c cropped.jpg',
    'Fellnerhelmer.gif': 'Ferdinand Fellner jr.jpg',
    'Baden-Powell USZ62-96893 (retouched and cropped).png': 'Robert Baden-Powell in South Africa, 1896 (2).jpg',
    'Premier sceau de majesté de Louis IX détouré.png': 'Saintlouis.jpg',
    'Aureus of Licinius.png': 'Bronze bust of Licinius.jpg',
    'Frederik V, King of Denmark (Carl Gustav Pilo) - Nationalmuseum - 19318.tif': 'Portrait King Frederik V by Pilo.jpg',
    'King Charles X Gustavus (Sébastien Bourdon) - Nationalmuseum - 19702.tif': 'Sébastien Bourdons-Karl X Gustav.jpg',
    'Sebastien le Prestre de Vauban.png': 'Vauban.jpg',
    'Gustav IV Adolf (Johann Baptist Lampi d.ä.) - Nationalmuseum - 37526.tif': 'Gustav IV Adolf of Sweden.jpg',
    'Vladislaus II. of Bohemia and Hungary.gif': 'Vladislaus II of Bohemia and Hungary (1509, St. Vitus Cathedral).jpg',
    'Louis de France, dauphin (1745) by Maurice Quentin de La Tour.png': 'Portrait dauphin louis france hi.jpg',
    'SetiII-Heliopolis2005.png': 'Turin statue of Seti II.jpg',
    "Henri de Latour d'Auvergne de Turenne, 1611-1675 - Nationalmuseum - 15172.tif": "Portrait d'Henri de la Tour d'Auvergne, vicomte de Turenne (1611–1675).jpg",
    'Lennart Torstenson, 1603-51 - Nationalmuseum - 40308.tif': 'Lennart Torstenson.jpg',
    'Kristina Eberhardina, 1671-1727, prinsessa av Brandenburg-Bayreuth - Nationalmuseum - 15853.tif': 'Christiane Eberhardine of Brandenburg-Bayreuth.jpg',
    'Gottfried Henrich von Pappenheim-Treuchtlingen, 1594-1632 - Nationalmuseum - 15460.tif': 'Gottfried Heinrich von Pappenheim.jpg',
    'Beorhtric coin1.png': 'Beorhtric of Wessex.jpg',
    'ETH-BIB-Bloch, Felix (1905-1983)-Portr 03540.tif': 'Felix Bloch, Stanford University.jpg',
    'DaveBrubeckbyPabloSecca2.png': 'Dave Brubeck (1964).jpg',
    'Anton Rubinstein by J Ganz.png': 'Rubinstein-Anton.jpg',
    'Delibes Leo Luckhard.png': 'Leo Delibes 1888 BNF Gallica.jpg',
    'Ice Cube September 2025.png': 'Ice-Cube 2014-01-09-Chicago-photoby-Adam-Bielawski.jpg',
    'NoName skupina.png': 'SlovakNoName.JPG',
    'Tonya Harding 2006 crop.png': 'Tonya harding mac club 1994 crop.jpg',
    'Jon Jones being interviewed.png': 'Jon Jones in 2014 (cropped).jpg',
    'Eugene Fromentin Frontispice de Correspondance.png': 'FromentinEugene.jpg',
    'Miroslav Zikmund 2017-2018 3.10.png': 'Miroslav Zikmund, Zlín (2) (cropped).jpg',
    // Licence mimo povolené pro komerční užití (scripts/build-licenses.mjs ALLOWED_LICENSES, 22. 12. 2026, docs/sovicka/83-licence-komercni.md):
    // GFDL bez druhé licence CC, GPL, AGPL, CeCILL, Arphic, licence bankovek a soubory bez licence. Náhrada stejného druhu z Commons
    // s povolenou licencí (fotka za fotku JPG, mapa za mapu, ověřená licence i obsah, bez napsané odpovědi), jinak prázdná: obrázek se odebere
    'Jama Masjid, Delhi.jpg': 'Jama Masjid Delhi 2.jpg',
    '12-07-12-Washington National Cathedral-RalfR-N3S 5678-5694.jpg': '2009 05 10 - 5856 - Washington DC - National Cathedral (3848473623).jpg',
    '16-04-04-Felsendom-Tempelberg-Jerusalem-RalfR-WAT 6385.jpg': 'قبة الصخرة ليلا.jpg',
    'Lotus temple daytime.jpg': 'Lotus temple in Delhi, India.jpg',
    'Bridge Alcantara.JPG': 'El puente de Alcántara, Cáceres.jpg',
    'Tsing Ma Bridge 2.jpg': 'Tsing Ma Bridge 2008.jpg',
    'Bright red tomato and cross section02.jpg': 'European tomates from Ivory Coast 01.jpg',
    'Cuculus canorus vogelartinfo chris romeiks CHR0791 cropped.jpg': 'Cuculus canorus2.jpg',
    'Canteloupe and cross section.jpg': 'Cucumis melo var. reticulatus (photo by Scott Bauer).jpg',
    '18-08-25-Åland RRK6596a.jpg': 'Lama glama Laguna Colorada 2.jpg',
    'Musca domestica housefly.jpg': 'Musca.domestica.female.jpg',
    'Budgerigar-male-strzelecki-qld.jpg': 'Budgerigar. - Flickr - Laurie R B.jpg',
    'Royal Spoonbill mouth open.jpg': 'Eurasian Spoonbill.jpg',
    'Luscinia luscinia vogelartinfo chris romeiks CHR3635.jpg': 'Nightingale of ancient Uglich.JPG',
    'Japanese Macaque area.svg': 'Japanese Macaque area.png',
    'Mapa Pinus pinea.png': 'Pinus pinea range.svg',
    'Blismes elm 2007.jpg': 'Illustration Ulmus carpinifolia0.jpg',
    'Magpie goose.jpg': 'Magpie Goose - East Point.jpg',
    'House-Crow444.jpg': 'A house crow in Viharamahadevi Park, Colombo.jpg',
    'Wild shortbeak echidna.jpg': 'Echidna in the Karawatha Forest - Radford.jpg',
    'Argentinosaurus DSC 2943.jpg': 'Argentinosaurus BW.jpg',
    'Canetoadfemale.jpg': 'Cane toad (Bufo marinus).jpg',
    'Eastern grey kangaroo dec07 02.jpg': 'Macropus giganteus - Brunkerville.jpg',
    'Freckled-duck-female.jpg': 'Freckled Duck female RWD3.jpg',
    'Frenguellisaurus ischigualastensis DSC 6185.jpg': 'Herrerasaurus ischigualastensis Illustration.jpg',
    'Elf Ow Cropped very small.jpg': 'Micrathene whitneyi 29APR12 Madera Canyon AZ.jpg',
    'Cannabis indica Selkem.jpg': 'Cannabis indica plant IMGP3337.jpg',
    'Crimson rosella feeding on african boxthorn.jpg': 'Platycercus elegans Wilsons Prom.jpg',
    'European wasp white bg.jpg': 'European wasp - Deutsche Wespe (Vespula germanica) 2020-08-30.jpg',
    'Australian wood duck - male.jpg': 'Chenonetta jubata female 2.jpg',
    'French marigold Tagetes patula.jpg': 'French marigold.jpg',
    'Willow gentian.jpg': 'Gentiana asclepiadea - Botanischer Garten, Frankfurt am Main - DSC02648.JPG',
    'Agrotis segetum01.jpg': 'Agrotis segetum (8899057508).jpg',
    'Ampulex compressa.jpg': 'Emerald Cockroach Wasp.JPG',
    'Boletus appendiculatus.jpg': 'Anhängsel-Röhrling Boletus appendiculatus.jpg',
    'Mycena pura Rettichhelmling.jpg': 'Mycena pura 11.jpg',
    'English pointer.jpg': 'English Pointer 001.jpg',
    'AmericanCollie2.jpg': 'Rough Collie head.jpg',
    'Spaltlampe-2.jpg': 'AR Examination.jpg',
    'Sparadrap 2.jpg': 'Adhesive bandage.jpg',
    'Françoise Barré-Sinoussi-press conference Dec 06th, 2008-1.jpg': 'FBarré-Sinoussi EPFL 2014 (cropped).jpg',
    'Luc Montagnier-press conference Dec 06th, 2008-6.jpg': 'Luc Montagnier1995 w (headshot).jpg',
    'Helium discharge tube.jpg': 'HeTube.jpg',
    'Martin Chalfie-press conference Dec 07th, 2008-4.jpg': 'Martin Chalfie Royal Society.jpg',
    'Dorf Lore - Schnaps-Destillation.jpg': 'Extracción de aceite de Neem por arrastre de vapor.jpg',
    'Melag Autoclave 11.JPG': 'Sterilisator offen.jpg',
    'Watered pattern on sword blade1.Iran.JPG': 'Boker damascus knife.jpg',
    'Hot metalwork.jpg': 'Red hot iron is forged with hammer and anvil.jpg',
    'Hamal b.jpg': 'Aries constellation map.svg',
    'MCA friction net.gif': '21-S-C8-JK-821-crate-push-tall.png',
    'Canon PowerShot A95 - front and back.jpg': 'A red digital camera.jpg',
    '1e9m comparison Gamma Orionis, Algol B, the Sun, and smaller - antialiased no transparency.png': 'Giant Blue Star 1.png',
    '14-09-30-Velký-strahovský-stadion-RalfR-001.jpg': 'Strahov Stadium from air.jpg',
    'Elaine Thompson Beijing 2015.jpg': 'Elaine Thompson 2016 Summer Olympics.jpg',
    '2009-09-gulasch-pörkölt-paprikas-3.jpg': 'Rindergulasch mit Polenta.jpg',
    '3matzot.jpg': 'Matza.jpg',
    'Rod laver arena by night.jpg': '2017-01 Rod Laver Arena.jpg',
    'Zuzana Hejnová Moscow 2013.jpg': '2013 World Championships in Athletics (August, 15) – Zuzana Hejnová.JPG',
    'POL Jozef Goslawski 1960.jpg': 'POL Jozef Goslawski.jpg',
    'Lina Kostenko (cropped).jpg': 'Костенко Л.jpg',
    'Lech Kaczyński.jpg': 'Lech Kaczyński Lech Wałęsa 1657948088892 19910404 VisitPolishPres-29 MOBILE (Kaczyński cropped3).jpg',
    '10000 won banknote (cropped).jpg': 'Portrait of King Sejong 1965.jpg',
    'Michel Platini 2010 (cropped).jpg': 'Michel Platini 2008.jpg',
    'Shelly Fraser Oregon 22.jpg': 'Jamaica sportspeople awarding on 2013 World Championships in Athletics.jpg',
    'YosriRotiTempayan.jpg': 'A variety of naan (8608405187).jpg',
    'Femke Bol Oregon 2022.jpg': 'Femke Bol at Doha 2019 3.jpg',
    'Vítězslav Veselý 2010 Arena Games.jpg': '2012-06-07 Bislett Games Vesely.jpg',
    'Dar es Salaam before dusk.jpg': 'Dar es Salaam (Aerial).jpg',
    'Muenster-100725-16079-Lamberti.jpg': 'Münster, Prinzipalmarkt -- 2014 -- 4689-93.jpg',
    'Mass demonstration in Iran, date unknown.jpg': 'Group of Armed Revolutionaries during Iranian Revolution.jpg',
    'Proton Yakovlev Yak-42 RA-42434 Ryabtsev.jpg': 'Yak-42D (5742470447).jpg',
    'McDonnell Douglas DC-10-10, Turkish Airlines AN1815013.jpg': 'Paris DC-10 Crash- March 3, 1974.jpg',
    'Tangerine-dream-ebw-2 (cropped).jpg': 'Tangerine-dream-ebw-4.jpg',
    'Horkýže Slíže na úvalském festivalu.jpg': 'Horkýže Slíže, Gaudeamus Igitur, Brno.jpg',
    'Poutine.JPG': '2016-10 Montreal - poutine 33.jpg',
    'Budz.jpg': 'Brynza.jpg',
    'Wine grapes03.jpg': '"Black Grapes of Salem District".jpg',
    'Raspberries05.jpg': 'Raspberries (Rubus idaeus).jpg',
    'Nectarines early morning.jpg': 'Nectarine on white.jpg',
    'Broccoli bunches.jpg': 'Broccoli plant.jpg',
    'Red capsicum and cross section.jpg': 'RedBellPepper.jpg',
    '17-05-06-Miniaturen RR79033.jpg': '2016-01-22 Schnaps anagoria.JPG',
    'TempleGrandin (cropped).jpg': 'Temple-Grandin-2013.jpg',
    'E l doctorow 2751.JPG': 'E.L. Doctorow 2008 (cropped).jpg',
    'Hanzi.svg': 'Evo-shān.svg',
    'Roman sculpture.jpg': 'Tiberinus verschijnt aan Aeneas, RP-P-1939-1530.jpg',
    'Water skiing on the yarra02.jpg': 'Kirk Lake Slalom Water Skiing.jpg',
    'Motorbike rider mono.jpg': 'Stefan Everts WM2005.jpg',
    '100 m hurdles Memorial Van Damme 2010.jpg': 'Hurdling.jpg',
    'PZL Bielsko Glider, Air Show Bielsko-Biała (2009).JPG': 'Stau - panoramio.jpg',
    'Tyson Gay Berlin 2009-2.JPG': 'Tyson Gay - 2012 Summer Olympics.jpg',
    'Liu Xiang Doha 2010 cropped.jpg': 'Osaka07 D7A Xiang Liu celebrating.jpg',
    'Anita Włodarczyk Berlin 2009.JPG': 'Anita Włodarczyk (Ministerstwo Sportu i Turystyki MG 0733).jpg',
    'Maryna Bekh-Romanchuk 2023 (cropped).jpg': 'Maryna Bekh (UKR) 2013 WCh.jpg',
    'Noah Lyles Oregon 2022.jpg': 'Noah Lyles (cropped).jpg',
    'David Rudisha Daegu 2011.jpg': 'David Rudisha London 2011.jpg',
    'Faith Kipyegon London 2017 (cropped2).jpg': 'Gagnant 1500m Paris2024.jpg',
    'Veronica Campbell Daegu 2011 cropped.jpg': 'Veronica Campbell-Brown 2012.jpg',
    'Maria Mutola Valence 2008 cropped.jpg': 'Womens 800m Sydney.jpg',
    'Jessica Ennis Daegu 2011.jpg': 'Ennis - 150m race.jpg',
    'Joshua Cheptegei at Oregon 2022 (cropped).jpg': 'Joshua Cheptegei at center.jpg',
    'Julien Alfred Glasgow 2024.jpg': 'Julien Alfred (LCA) 2023.jpg',
    'Sydney McLaughlin-Levrone Oregon 2022 4x400m final.jpg': '2018 NCAA Division I Outdoor Track and Field Championships (42721829132).jpg',
    'Dafne Schippers2 London 2017 (cropped).jpg': 'Dafne Schippers - Sportgala 2015 (cropped).jpg',
    'Renaud Lavillenie2 Barcelona 2010.jpg': 'Brussels, Memorial Van Damme, Renaud Lavillenie (14720392133).jpg',
    'Almaz Ayana Beijing 2015.jpg': 'Almaz Ayana, Beijing 2015 cropped.jpg',
    'Pavel Maslák Ostrava 2011.jpg': 'Athletissima 2012 - Pavel Maslák.jpg',
    'Letzigrund 2014 European Athletics Championships.jpg': '5000m men final European Athletics Championships Zürich 2014.JPG',
    'Monopoly board on white bg.jpg': 'Monopoly-board.jpg',
    'Emacs Tetris vector based detail.svg': 'All 5 free tetrominoes.svg',
    'KMines.png': 'Minesweeper generic.svg',
    'KSokoban-screenshot.png': 'Sokoban ani.gif',
    '2019 07 26 Trampe Windkraftanlagen DJI 0041.jpg': 'Wind Turbine Enercon E-82 at Wind Park Mausdorf 01.jpg',
    'Speed1c.png': '6-Speed Lego Technic Gearbox (35630158716).png',
    'Lux Products TX9600TS Thermostat.jpg': 'Room Thermostat Vaillant.jpg',
    'Container Ship.jpg': 'Container ships President Truman (IMO 8616283) and President Kennedy (IMO 8616295) at San Francisco.jpg',
    '12-10-25-autostadt-wolfsburg-by-RalfR-31.jpg': 'Lamborghini Diablo jm.jpg',
    'Mazda RX-8 on freeway.jpg': '2005 red Mazda RX-8 pace car side.JPG',
    'Italien Grugliasco Gebäude von De Tomaso.jpg': 'De Tomaso Pantera (Sp 2014-06-15b).JPG',
    'Thurbo GTW 28 ueber dem Rheinfall.jpg': 'Graz Hauptbahnhof Bahnsteig 9 Graz Köflacher Bahn Stadler GTW-4538.jpg',
    'RAF Eurofighter EF-2000 Typhoon F2 Lofting-1.jpg': 'Balloon Cup 2025 - Eurofighter Typhoon (51-43) (2).jpg',
    'Czechoslovak Air Force Mikoyan-Gurevich MiG-21R Lofting-4.jpg': 'Mikoyan-Gurevich MiG-21 -.jpg',
    'Sukhoi Su-30MK of the Russian Air Force.jpg': 'Sukhoi Su-30MK on the MAKS-2009 (03).jpg',
    'MiG-31 Pichugin-1.jpg': 'Mikoyan MiG-31BM Foxhound RF-92379 93 blue (8580351795).jpg',
    'MiG-25RBS Pichugin-1.jpg': 'Тверь. Сверхзвуковой разведчик-бомбардировщик МиГ-25РБ.jpg',
    'Ecuatoriana Boeing 707-321C Hoppe.jpg': 'Boeing 707-330B D-ABUL (Lufthansa) at FRA.jpg',
    'Me 262 flight show at ILA 2006 (cropped).jpg': 'Messerschmitt Me 262 at the Deutsches Museum.jpg',
    "Mikoyan-Gurevich MiG-35 MAKS'2007 Pichugin.jpg": 'MiG-35 prot maks2019 3.jpg',
    'ATR ATR-72-202, LOT - Polish Airlines - Polskie Linie Lotnicze (EuroLOT) AN2020929.jpg': 'ATR ATR-72-500 (ATR-72-212A), UTair Ukraine AN2241463.jpg',
    'Airbus A300B4-603, Lufthansa AN0520385.jpg': 'Leipzig Halle Airport ASL Airlines Ireland DHL Airbus A300B4-622R(F) EI-EXR (DSC07491).jpg',
    'Mordovia Airlines Antonov An-24.jpg': 'An-24RV (8257323429).jpg',
    'Air Transat A310 (C-GTSF) @ LHR, Aug 2009.jpg': 'Leipzig Halle Airport Pakistan International Airlines Airbus A310-308 AP-BEQ (DSC07738).jpg',
    'Tupolev Tu-22LL at MAKS-1993 airshow.jpg': 'Tupolev Tu-22 Blinder.jpg',
    'Antonov An-12B, Antonov Design Bureau AN0373725.jpg': 'Antonov An-12..., Aviaobshemash AN1146382.jpg',
    'Iberia - Douglas DC-8-63.jpg': 'Dc-8 landing thule.jpg',
    'Sukhoi Su-33 in 2010 (5).jpg': 'Sukhoi Su-33 launching from the Admiral Kuznetsov.jpg',
    'Blue1 Boeing 717-200 OH-BLJ ARN 2012-6-30.png': 'Delta Boeing 717-200 departing ATL runway 26L.jpg',
    'Sukhoi Su-37 at Farnborough 1996 airshow.jpg': 'SukhoiSu37.jpg',
    'Dassault Mirage IIIC, France - Air Force AN0695826.jpg': 'RAAF Mirage.jpg',
    'Tulpar Air Yakovlev Yak-40.jpg': 'Yakovlev Yak-40 RA-88306 of Jet Air Group, Surgut (8157037611).jpg',
    'BEA de Havilland DH-106 Comet 4B Berlin.jpg': 'De Havilland DH-106 Comet 4, Private JP170188.jpg',
    'Aeroflot RA Ilyushin Il-86 von Wedelstaedt.jpg': 'Air Van Ilyushin Il-86 Osokin.jpg',
    'Russian Air Force Kamov Ka-50.jpg': 'Kamov Ka-50 in Moscow.jpg',
    'Pilatus PC-12-45, Royal Flying Doctor Service AN0636290.jpg': 'Pilatus PC-12s. Buochs Airport. 10-5-2022 (52645169746).jpg',
    'Antonov An-32 9Q-CAC.jpg': 'Indian Air Force Antonov An-32.jpg',
    'Morane D-3801 J-143.jpg': 'Morane-Saulnier, MS.406, D-3801.jpg',
    'LAF Spartan 07.jpg': 'C-27J Spartan take-off.jpg',
    'Armed Forces of Malta Air Wing Aerospatiale SA-316B Alouette III Zammit-2.jpg': 'Irish Air Corps Aérospatiale Alouette III helicopter - geograph.org.uk - 5901399.jpg',
    'Debian 12 Bookworm GNOME Desktop English.png': 'Debian 11 with GNOME desktop.png',
    'R Terminal.png': 'R en windows.PNG',
    'Signal Android 7.28.4 blue.png': 'Chat signal.png',
    'WordPress PostEdit.png': 'WordPress Twenty Twelve Theme.png',
    'Fedora 44 Workstation.png': 'Fedora Linux 42 (Workstation Edition).png',
    'London - Heathrow (LHR - EGLL) AN1572653.jpg': 'Heathrow Airport Terminal 2, London, England - Diliff.jpg',
    'London City Airport Zwart.jpg': 'London City Airport (December 2025).jpg',
    'ПУАЕС.jpg': 'Южноукраинская АЭС - panoramio.jpg',
    'Indus near Skardu.jpg': 'Indus River Dera Ismail Khan.jpg',
    'Golf von Mexiko NASA World Wind Globe.jpg': '20251601846 GOES19-ABI-ga-GEOCOLOR-4000x4000.jpg',
    'Rodeo Drive & Via Rodeo, Beverly Hills, LA, CA, jjron 21.03.2012.jpg': 'Downtown Beverly Hills At Night.jpg',
    '19-01-18-Prednistrowien-RalfR-18.jpg': 'L132, Moldova - panoramio (12).jpg',
    '16-03-30-Klagemauer Jerusalem RalfR-DSCF7673.jpg': 'Jerusalem 07-2012 (7551633014).jpg',
    '13-09-23-Fotoflug-Nordsee-RalfR-N3S 0008.jpg': 'Aerial photograph 8264 DxO.jpg',
    'Mt hotham alpine range scenery.jpg': 'Mt. Feathertop444 edit.jpg',
    'Kongur south.jpg': '7,719m Kongur Tagh Karakoram Highway Kashgar Xinjiang China 新疆 喀什 喀喇昆仑公路 公格尔峰 - panoramio (1).jpg',
    'Nevado del Huila (5321495400).jpg': 'Vocan Nevado del Huila.JPG',
    'Masherbrum.jpg': 'Masherbrum 240629.jpg',
    'Gombe Stream NP Mutter und Kind.jpg': 'Chimps in Gombe.jpg',
    'Lovcen-008-p1010045.jpg': 'Lovćen National Park - panoramio.jpg',
    '13-10-05-praha-RalfR-15.jpg': 'Praha - náměstí Republiky, Obecní dům.jpg',
    'Bassin minier du Nord-Pas-de-Calais - Vues générales du patrimoine.jpg': 'Loos-en-Gohelle terrils 11-19.jpg',
    'Times New Roman-sample.svg': 'Times New Roman.png',
    // Bez vhodné náhrady (jen jiné věci, nápis s odpovědí, cizí osoby na fotce): obrázek se odebere
    'Centre-Pompidou-metz-esplanade.png': '',
    'Albert Speer jr DSC 9881.jpg': '',
    'Areale Capreolus capreolus.jpg': '',
    'RangemapofAbramis sapa.jpg': '',
    'Roger Tsien-press conference Dec 07th, 2008-2.jpg': '',
    'Peter Mansfield Leipzig.jpg': '',
    'TucholskyParis1928.jpg': '',
    'Happy Birthday.svg': '',
    'Éowyn de Rohan.jpg': '',
    'Beatrice Chebet 5000m women final 2 Oregon 2022 (cropped).jpg': '',
    'DroidFish.jpg': '',
    'Cardhill Transport, 2000-06-25.png': '',
    'Ubuntu 26.04 LTS desktop.png': '',
    'KDE Plasma 5.23 on FreeBSD 13.0 screenshot.png': '',
    'GNU Make 4.3 screenshot.png': '',
    'FreeDOS-1.0-LiveCD-Boot.png': '',
    'Mtr 0.95 screenshot.png': '',
    'Flag of Hiroshima Prefecture.svg': '',
    'Uj forintok.png': '',
    'Currency South Korea.jpg': '',
    'השטרות החדשים של ישראל.jpg': '',
    // Bankovky a mince, které podle Commons:Currency nesmí na Commons zůstat (autorské právo státu nebo banky): Spojené království, Švédsko,
    // Slovensko, Kanada. Euro zůstává (výjimka v scripts/build-licenses.mjs LICENSE_EXCEPTIONS)
    'One Pound 1983 obverse.jpg': '',
    'Femkronan 1976 fram high.jpg': '',
    '2Sk 1995 revers.jpg': '',
    'CAD 4 dollar bill.jpg': '',
    // --- Rizikové obrázky před vydáním v obchodě (docs/sovicka/155-rizikove-obrazky.md, hlídá tests/rizikove-obrazky.test.js) ---
    // Chráněné postavy: komiks, anime a filmové postavy (kostýmy, sochy, figurky, záběry)
    'Madame Tussauds London - Spider-Man statue.jpg': '',
    'Batman in Justice League TV series.png': '',
    'Kirk Alyn as Superman in a publicity still from 1948.jpg': '',
    'Lynda Carter Wonder Woman.JPG': '',
    'Hulk (2540708438).jpg': '',
    'Iron Man transparent background.png': '',
    'Pikachu Parade (14905092432).jpg': '',
    'Samsun 76.JPG': '',
    'SDCC13 - The original X-Men (9348050080).jpg': '',
    'Joker DC MultiVersus.png': '',
    'SDCC - Avengers (7561329924).jpg': '',
    'Deadpool, Georgia Viaduct, Vancouver, April 6 2015 - 3.jpg': '',
    'THANOS-Cosplay.jpg': '',
    'Cosplay of the Flash at Cosplay Battleground and Toys 2021.jpg': '',
    'King of the seven seas (15345830087).jpg': '',
    'Harley Quinn MultiVersus.png': '',
    'San Diego Comic-Con 2014 - Black Panther (14768387231).jpg': '',
    'Asterix&Obelix Brussels.jpg': '',
    'Venom cosplay madrid.jpg': '',
    'Tintin et Milou billboard 1.jpg': '',
    'Burt Ward Robin.jpg': '',
    'Cosplay - AWA15 - Naruto Uzumaki derivate.png': '',
    'Fantastic Four Cosplays.jpg': '',
    'Daredevil Cosplayer at the 2022 Comic-Con International.jpg': '',
    'Sasuke Uchiha cosplayer at 2010 NCCBF 2010-04-18 1.JPG': '',
    'Dragon Con 2013 - Injustice Green Lantern (9694254229).jpg': '',
    'Igromir 2016 (29967018111).jpg': '',
    'NYCC 2013 - Justice League (10286140175).jpg': '',
    'Costaku 2011 - Ash Cosplayer.jpg': '',
    'Figura Monkey D Luffy A74007320250206.jpg': '',
    'Haruno Sakura cosplay01.jpg': '',
    'MCM London 2014 - Green Arrow (14083505900).jpg': '',
    'C2E2 2013 - Two Face (8683586201).jpg': '',
    'WonderCon 2019 - The Punisher Cosplay.jpg': '',
    'Cosplay de Kakashi Hatake.JPG': '',
    'Phoenix Comicon 2011 Hawkeye from the Avengers.jpg': '',
    'Charlie Brown at 45 Cosplay at Dragon Con 2014.jpg': '',
    'Doctor Doom.jpg': '',
    'Wintercon 2016 - Green Goblin Cosplay.jpg': '',
    'Cosplayer of Ichigo Kurosaki, Bleach at 2015FFTC 20150801.jpg': '',
    'DSC 0133 (6273113406).jpg': '',
    'Supergirl in Alabama Phoenix Festival (2013).jpg': '',
    'Comic mural of Captain Haddock (cropped).jpg': '',
    'Anime Expo 2011 - Nick Fury from the Ultimates-Avengers.jpg': '',
    'NYCC 2019 Cosplay of Doctor Octopus - 02.jpg': '',
    'Kingping.jpg': '',
    'Ant-Man cosplay.jpg': '',
    'WW Chicago 2012 - Blade (7792012908).jpg': '',
    'Cosplayer of Light Yagami, Death Note at Animethon 20080808a.jpg': '',
    'San Diego Comic-Con 2013-8754 (9342513254).jpg': '',
    '2023 NYCC Cosplay of Star-Lord.jpg': '',
    'SDCC 2012 cosplay (7574223270).jpg': '',
    'Scarlet Witch and the Vision.jpg': '',
    'Hellboy - Flickr - ViNull.jpg': '',
    'WonderCon 2019 - Captain Marvel.jpg': '',
    'NTF 2014 - Ghost Rider (15614249517).jpg': '',
    'Electro and the Shocker (cropped).jpg': '',
    'Dragon Con 2013 - Dredd (9659524071).jpg': '',
    'Wondercon 2016 - Carnage Cosplay (25988398772).jpg': '',
    'Harikalar Diyari Smurfs gargamel 06050 nevit (cropped).jpg': '',
    'C2E2 2013 - Black Canary (8689130188).jpg': '',
    'New York Comic Con 2016 - Teen Titans (30069434132).jpg': '',
    'Swamp Thing and Len Wein.jpg': '',
    'SDCC13 - Hobgoblin (9345240081).jpg': '',
    'Schtroumphette.jpg': '',
    'Idéfix.JPG': '',
    'Cosplay of Scorpion from Spider-Man at the 2021 New York Comic Con.jpg': '',
    'ComicsStationAntwerp GroteSmurf.jpg': '',
    'Harikalar Diyari DulDul 05990 nevit.jpg': '',
    // Chráněné postavy z knih. Medvídek Pú: původní hračky z roku 1921 místo kresby E. H. Sheparda (zemřel 1976)
    'Pooh Shepard1928.jpg': 'The original Winnie the Pooh toys.jpg',
    'Daniel Radcliffe as Harry Potter.jpg': '',
    'Albus-DII 1.1.jpg': '',
    'Hermione Granger.jpg': '',
    'Ron Weasley.jpg': '',
    'Lord Voldemort\'s Figure.jpg': '',
    'Potions Lessons (7679079538).jpg': '',
    'The Making of Harry Potter 29-05-2012 (Rubeus Hagrid).jpg': '',
    'Draco Malfoy fanart - Cor-Sa.jpg': '',
    'The Making of Harry Potter 29-05-2012 (7172838439).jpg': '',
    'Sirius Black fanart - Cor-Sa.jpg': '',
    'Remus Lupin portrait.jpg': '',
    'The Making of Harry Potter 29-05-2012 (7358049050).jpg': '',
    'Bellatrix Lestrange by Candra.jpg': '',
    'Dolores Ombrage.jpg': '',
    'The Making of Harry Potter 29-05-2012 (7172827883).jpg': '',
    'The Making of Harry Potter 29-05-2012 (Lucius Malfoy).jpg': '',
    'HarryPotterExhibition CiteDuCinema ParisSaintDenis (39).JPG': '',
    'Viktor Krum.jpg': '',
    'Quirinus Quirrell.jpg': '',
    'The Making of Harry Potter 29-05-2012 (7358054268).jpg': '',
    'The Making of Harry Potter 29-05-2012 (7358043910).jpg': '',
    'Petunia Dursley in Harry Potter and the Order of the Phoenix.jpg': '',
    'Vernon Dursley in Harry Potter and the Order of the Phoenix.jpg': '',
    'Madam Hooch.jpg': '',
    'GANDALF.jpg': '',
    'Over Hill - Bilbo and Gandalf by Joel Lee (Colors).jpg': '',
    'Sauron replica.jpg': '',
    'Frodo by Mark Ferrari.jpg': '',
    'Aragorn.png': '',
    'Gollum s journey commences by Frederic Bennett (detail).jpg': '',
    'Legolas Greenleaf by Benjamin Drake.png': '',
    'Smaug par David Demaret.jpg': '',
    'Lothlorien by Tessa Boronski.jpg': '',
    'Curunír.jpg': '',
    'Arwen by Anna Kulisz.jpg': '',
    'Gimli son of Gloin by Perrie Nicholas Smith.jpg': '',
    'Morgoth by SpentaMainyu.jpg': '',
    'Boromir.png': '',
    'Thorin in blue mountains.jpg': '',
    'Faramir-tj01.JPG': '',
    'Radagast the Brown, Weta Exhibit, Seoul, South Korea (15153582065).jpg': '',
    'Tom Bombadil frees the Hobbits from Old Man Willow.jpg': '',
    'TREEBEARD.jpg': '',
    'Beorn by JMKilpatrick.jpg': '',
    'Snap from Wax Museum at Innovative Film city Bangalore 144323.jpg': '',
    'Peter Ustinov in Appointment with Death (1988).jpg': '',
    'Hagbourne Hannibal Scarecrow.jpg': '',
    'Marlon Brando as Vito Corleone.png': '',
    'Tom Hanks as Robert Langdon.JPG': '',
    'Daenerys.jpg': '',
    'John Rambo.jpg': '',
    'HAL9000 Case.svg': '',
    'Quay Conti, Left Bank, Paris 2014.jpg': '',
    'Hilden, Richrather 186 Astrid Lindgren Schule-1.JPG': '',
    'Inger Nilsson as Pippi Långstrump.jpg': '',
    'Muumipeikko.jpg': '',
    'Rincewind.jpg': '',
    'Death 01 provia 17.jpg': '',
    'Матінка Вітровоск.jpg': '',
    'Adam Pope Zaphod Beeblebrox.JPG': '',
    'Marvin the robot is disappointed.gif': '',
    'RR5111-0439R 3 рубля серебро 2020 Российская мультипликация Крокодил Гена реверс.png': '',
    'Russia stamp 1992 No 17.jpg': '',
    '"Paddington", Paddington Bear, Paddington Station - geograph.org.uk - 4268824.jpg': '',
    'SimenonMaigret-StudioHarcourt-1952.png': '',
    'Winnie-the-Pooh 166-3.png': '',
    'Arsene Lupin art Pierre La Fit.png': '',
    'Metamorfosis.jpg': '',
    'Cimrman autobusta.jpg': '',
    'Ted Geisel NYWTS.jpg': '',
    // Chráněné postavy u děl, her a záhad
    'Flying Dutchman Prop at Castaway Cay.jpg': 'Albert Pinkham Ryder - Flying Dutchman - Smithsonian.jpg',
    'Wallace&GromitModels2019-(cropped-and-retouched-byRundvald).jpg': '',
    'Astrid Lindgrens Värld - Bröderna Lejonhjärta.jpg': '',
    'Keno City Yukon library (349214197).jpg': '',
    'Delalio Elementary School celebrates "Cat in the Hat" day 140306-M-GB433-002.jpg': '',
    'Sand Sculpture at Weston super Mare of Charlie and the Chocolate Factory by Anique Kuizenga.jpg': '',
    'G20 V mask.jpg': '',
    'V for Vendetta film.jpg': '',
    'Karlsson-on-the-Roof 1992 stamp of Russia.jpg': '',
    'Russia stamp 1992 No 16.jpg': '',
    'Snow white 1937 trailer screenshot.jpg': '',
    '1950 is the Cinderella year.jpg': '',
    'Skyview Drive-in Ad - 23 June 1959, Santa Cruz, CA.jpg': '',
    'Pokemon collection.jpg': '',
    'Rage guy cosplay.jpg': '',
    'Celeste Steam page top.png': '',
    // Grafická loga nad hranicí prostého nápisu: místo klubu jeho hala, místo značky její auto
    'FloridaPanthersWordmark.gif': 'BB&TCenterAerial.jpg',
    'ColoradoAvalancheWordmark.gif': 'Ball Arena exterior 2022.jpg',
    'IFA Trabant Logo.svg': 'Trabant 601 in Zwickau, 16.06.2019.jpg',
    'Kia buildings New Logo.png': '2018 Kia Sportage (QL II MY19) Si 2WD wagon (2018-11-26) 02.jpg',
    'Harlej-logo.png': '',
    'Office 365 app logos.svg': '',
    'BitTorrent logo.svg': '',
    'Ethereum.png': '',
    // Díla odjinud než z USA, volná jen podle práva USA (autor nezemřel před rokem 1957): záběry z filmů
    'La strada film.jpg': '',
    'Rashomon (1950) Press Photo of Toshiro Mifune and Machiko Kyō.jpg': '',
    'The Bridge on the River Kwai (trailer screenshot).jpg': '',
    'Peter OToole in Lawrence of Arabia.jpg': '',
    'Monty Python and the Holy Grail - 1974 U.S. Silver Gelatin Single-Weight Photo.jpg': '',
    'The African Queen, title2.jpg': '',
    'Доктор Ноу фильм 1962 скрин заставки 5.jpg': '',
    'Photo A scene from 2001. A Space Odyssey, a 1968 film directed by Stanley Kubrick 1968 - Touring Club Italiano 04 0826.jpg': '',
    'Photo An iconic scene from Ben-Hur, a 1959 film directed by William Wyler 1959 - Touring Club Italiano 04 0849.jpg': '',
    'Photo Audrey Hepburn and Henry Fonda in a scene from War and Peace, a 1956 film directed by King Vidor 1956 - Touring Club Italiano 04 1037.jpg': '',
    'Photo Gino Saltamerenda, Lamberto Maggiorani and other actors in a scene fromLadri di biciclette, a 1948 film directed by Vittorio De Sica. 1948 - Touring Club Italiano 04 1379.jpg': '',
    // Obálky knih, ilustrace a divadelní program
    'The Bell Jar - Sylvia Plath - cover by Shirley Tucker (1966).jpg': '',
    'Guenter Grass, Die Blechtrommel 1959.jpg': '',
    'Heinrich Boell, Die verlorene Ehre der Katharina Blum 1974.jpg': '',
    'Thomas Mann Lotte in Weimar 1939.JPG': '',
    '1954 (3) Felix Krull Commons.jpg': '',
    'Thomas Mann Der Erwählte 1951.jpg': '',
    'Karin Boye - Kallocain.jpg': '',
    '\'Me Before You\'.jpg': '',
    'Le Meurtre de Roger Ackroyd.jpg': '',
    'Twilight Saga.jpg': '',
    'Schwejk dt Erstausgabe.jpg': '',
    'Semyon Chuikov — The Living Water (1966).jpg': '',
    'Midland Theatre Co programme Streetcar Named Desire.jpg': '',
    // Obaly alb
    'The Wall Cover.svg': '',
    'TheBeatles-YellowSubmarinealbumcover.jpg': '',
    'The Beatles - Let It Be.png': '',
    'The Beatles Abbey Road album cover.jpg': '',
    'Sgt. Pepper\'s Lonely Hearts Club Band album art.jpg': '',
    'Dark Side of the Moon.png': '',
    'Money 1973.jpg': '',
    'Sex Pistols - Never Mind the Bollocks, Heres the Sex Pistols (1977).jpg': '',
    // Fotky a obrazy osob a událostí
    'Hitchcock, Alfred 02.jpg': 'Alfred Hitchcock NYWTS.jpg',
    'Belmondo 1960.jpg': 'Cartouche 1962 Zürich (16) (cropped).jpg',
    'Claudia Cardinale (1960 hq).jpg': 'Claudia Cardinale 1995.jpg',
    'Friedrich Wilhelm Murnau.jpg': 'Friedrich Wilhelm Murnau 1922.jpg',
    'Teresa-de-Lisieux.jpg': 'Thérèse de Lisieux in 1885.jpg',
    'Remy de Gourmont by Albert Harlingue.png': 'Rémy de Gourmont.jpg',
    'Boris Pasternak 1958 photo.jpg': 'Boris Pasternak in youth.jpg',
    'Raymond Radiguet.jpg': 'Raymond Radiguet2.jpg',
    'Yuri Andropov.jpg': 'RIAN archive 101740 Yury Andropov, Chairman of KGB.jpg',
    'WRA D008 Grand Duke Nikolai Nikolaievich.png': 'Николай Николаевич Младший, до 1914.jpg',
    'Portrait of Xun Zi.jpg': '至聖先賢半身像 冊-088-荀況.jpg',
    'Cabeza de Vaca Portrait.jpg': 'Monumento Cabeza de Vaca muralla Jerez.jpg',
    'Cocteau Twins, The Moon and the Melodies 1986 (cropped) (cropped).jpg': 'Elizabeth Frazer.jpg',
    'U-2 wreckage, 1960.jpg': 'Francis Gary Powers U2 at Moscow.jpg',
    'Selection on the ramp at Auschwitz-Birkenau, 1944 (Auschwitz Album) 1b.jpg': 'Gate of Auschwitz II, 28 November 2007.jpg',
    'Alvin Langdon Coburn.jpg': 'Alvin Langdon Coburn MET DP116897.jpg',
    'Juan de la Cierva, aeródromo de Lasarte, 1930.jpg': 'Juan de la Cierva in C.30.jpg',
    'James Joyce by Alex Ehrenzweig, 1915 cropped.jpg': 'Revolutionary Joyce Better Contrast.jpg',
    'Juan Gabriel in 1985 (cropped).jpg': 'Juan Gabriel in 2012.jpg',
    'International-founding-1864.jpg': 'Premier congrès de l\'Alliance Internationale à Genève en 1866.tif',
    'German advance through Belgium, August 1914.jpg': 'The German Invasion of Belgium, August 1914 Q53218.jpg',
    'Hess.jpg': 'Hessballon.jpg',
    '1975 Italian GP race start - Niki Lauda & Clay Regazzoni (Ferrari 312T).jpg': 'Start of the 1931 Italian Grand Prix.jpg',
    'St Paul destroyed.jpg': 'London Blitz 9 September 1940.jpg',
    'Nathalie Sarraute - portrait de Fernand Michaud - btv1b103295272.jpg': 'Nathalie Sarraute.jpg',
    'Magnús Óláfsson, Battle of Downpatrick.jpg': 'Magnús Óláfsson in Ireland.jpg',
    'Braun cathode ray tube.jpg': 'Braun\'s tube.jpg',
    'Kate Bush Hounds of Love (1985 EMI publicity photo) 02 (cropped).jpg': 'Kate Bush Before The Dawn 2014 (cropped).jpg',
    'Yves Saint-Laurent at his old studio of the same name, 1961 (cropped).jpg': 'YSL-octobre-1996-0168-MR.jpg',
    'Dino Buzzati.jpg': 'Buzzati-Missiroli-Afeltra.jpg',
    'Pele con brasil (cropped).jpg': 'Pelé Schiphol 1962 (cropped).jpg',
    'Chinua Achebe, 1966 (cropped).jpg': 'Chinua Achebe, 2008 (cropped).jpg',
    'Photograph of Frantz Fanon from Black Skin White Masks (1967) dust jacket.webp': '02 Frantz-Fanon-lors-dune-conférence-de-presse-du-Congrès-des-écrivains-à-Tunis-1959.jpg',
    'Andrei Platonov 1973.png': 'Andrei Platonov 1934.jpg',
    'Autorretrato, Juan O\'Gorman.jpg': '',
    'Teresa Teng US.jpg': '',
    'Erik Erikson.jpg': '',
    'Yves Klein in front of one of his canvases (1962) (cropped).jpg': '',
    'Jacques Lacan during an interview 1969.jpg': '',
    'Dyatlov Pass incident 02.jpg': '',
    // Umělecká díla mimo veřejné prostranství (Magritte, Miró, Aaltonen, Van Hoeydonck, Černý), voskové figuríny,
    // moderní busty a vystavené fotky v muzeích, snímek z výstavy s nedoloženou licencí (Herbert Bayer)
    'Paavo Nurmi and Wäinö Aaltonen.jpg': 'Paavo Nurmi Statue.jpg',
    'Magritte treachery.jpg': '',
    '1 visitor scaning QRPedia codes at Fundació Joan Miró (8).JPG': '',
    'Plzeň TechMania Entropa 4.jpg': '',
    'Fallen Astronaut.jpg': '',
    'Bust of Ibn Battuta at Ibn Battuta museum.jpg': 'Handmade oil painting reproduction of Ibn Battuta in Egypt, a painting by Hippolyte Leon Benett..jpg',
    'Mortimer Wheeler bust.jpg': 'Mortimer Wheeler in 1939.jpg',
    'Leslie Cheung at Madame Tussaud\'s Hong Kong - Flickr - skinnylawyer.jpg': '',
    'Yılmaz Büyükerşen wax Museum (Yaşar Kemal).jpg': '',
    'Garry Winogrand exhibition, San Francisco Museum of Modern Art, 2013.jpg': '',
    'Mediální olympiáda 2024 v Ostravě 13, Galerie výtvarného umění v Ostravě, výstava Ruth Orkin.jpg': '',
    'Herbert Bayer at the exhibition Bauhaus.jpg': ''
};

// Fotka položky: název souboru a hash pro náhled (jen skutečné fotky řeší až aplikace)
export const imageFields = (commonsUrl) => {
    if (!commonsUrl) return {};
    const found = fileName(commonsUrl);
    const image = Object.hasOwn(PHOTO_REPLACEMENTS, found) ? PHOTO_REPLACEMENTS[found] : found;
    return image ? { im: image, ih: thumbHash(image) } : {};
};

// Rok z data Wikidat (i před naším letopočtem: „-0753-01-01T00:00:00Z“)
export const yearOf = (dateValue) => {
    const match = /^(-?)(\d+)-/.exec(dateValue || '');
    return match ? Number(match[1] + match[2]) : undefined;
};

export const compact = (object) => Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined && v !== '' && v !== null
    && !(typeof v === 'number' && Number.isNaN(v)) && !(Array.isArray(v) && v.length === 0)));

// Mezivýsledek do souboru, aby šlo pravidla ladit bez opakovaného stahování (proměnná BUILD_CACHE=složka)
export const cached = async (name, compute) => {
    const dir = process.env.BUILD_CACHE;
    const file = dir && `${dir}/${name}.json`;
    if (file && existsSync(file)) {
        console.log(`  (z mezipaměti ${file})`);
        return JSON.parse(readFileSync(file, 'utf8'));
    }
    const result = await compute();
    if (file) {
        mkdirSync(dir, { recursive: true });
        writeFileSync(file, JSON.stringify(result));
    }
    return result;
};

// Po dávkách: dotaz s VALUES pro každou dávku ID, řádky předá funkci onRow
export const inBatches = async (qids, size, buildQuery, onRow, run = sparql) => {
    for (let i = 0; i < qids.length; i += size) {
        const rows = await run(buildQuery(qids.slice(i, i + size)));
        rows.forEach(onRow);
        process.stdout.write(`  ${Math.min(i + size, qids.length)}/${qids.length}\r`);
        await sleep(500);
    }
};

export const readCountries = () => JSON.parse(readFileSync(new URL('../../data/countries.json', import.meta.url), 'utf8')).countries;

// Popis z Wikidat s rozbitou závorkou („[od 1939 v muzeu)“, „(50 let]]“) – zlomek v nesprávné závorce se vypustí
export const cleanDescription = (text) => typeof text !== 'string' ? text : text
    .replace(/\s*\[[^\[\]()]*\)+/g, '')
    .replace(/\s*\([^\[\]()]*\]+/g, '')
    .replace(/\s*[\[\]]+/g, '')
    .replace(/\s*\([^)]*$/, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/[\s,;]+$/, '')
    // Tečka na konci: hra za krátký popis tečku přidává sama („Americký herec..“, „př. n. l..“)
    .replace(/\.+$/, '')
    // Drobná typografie z Wikidat: mezera před čárkou („obraz , autor“), chybějící mezera za ní mezi slovy („architekt,spoluzakladatel“;
    // vzorec (Mg,Fe) zůstane), rozsah století spojovníkem („19.-20. století“), rovné uvozovky („"Grand Tour"“ → „Grand Tour“)
    .replace(/\s+,/g, ',')
    .replace(/(\p{Ll}),(?=\p{Ll}{2})/gu, '$1, ')
    .replace(/(\d)\.\s*-\s*(\d)/g, '$1.–$2')
    .replace(/"([^"]+)"/g, '„$1“')
    // Letopočet bez „roku“ („od 1904“, „kolem 1920“) – ne délka či počet („kolem 1500 km“)
    .replace(/(?<![\p{L}])(od|kolem) ([12]\d{3})(?![\d\s]*(?:km|m|kg|t|mil|tis|let|lidí|obyvatel|°|%))(?!\d)/gu, '$1 roku $2')
    .trim();

// Druh stavby podle jejího jména: Wikidata mají u zámků „hrad“ (castle), u kostela „katedrála“, u rotundy „kaple“ –
// štítek otázky by pak odporoval názvu (Zámek Kroměříž – hrad). Když název začíná druhem stavby a štítek je jiný druh,
// platí druh z názvu; když název druh štítku obsahuje (Mešita-katedrála, Zámek … – muzeum), štítek zůstane
const BUILDING_TYPES = ['kostel', 'katedrála', 'bazilika', 'chrám', 'kaple', 'rotunda', 'klášter', 'mešita', 'synagoga', 'hrad', 'zámek', 'palác', 'pevnost',
    'věž', 'most', 'muzeum', 'divadlo', 'radnice', 'nádraží', 'stadion', 'pagoda'];
const COMPATIBLE = new Set(['bazilika:katedrála', 'katedrála:bazilika', 'kostel:bazilika', 'kaple:kostel']);
const typeWordOf = (text) => BUILDING_TYPES.find(word => new RegExp(`(?<![\\p{L}])${word}(?![\\p{L}])`, 'iu').test(text || ''));
export const buildingTypeFromName = (name, ty) => {
    if (!name || !ty) return ty;
    const leading = BUILDING_TYPES.find(word => new RegExp(`^${word}(?![\\p{L}])`, 'iu').test(name));
    const typed = typeWordOf(ty);
    // „Chrám“ je obecné slovo (kostel, katedrála i mešita); bazilika může být i katedrálou a kostel bazilikou
    if (!leading || !typed || leading === typed || leading === 'chrám' || COMPATIBLE.has(`${leading}:${typed}`)) return ty;
    return new RegExp(`(?<![\\p{L}])${typed}(?![\\p{L}])`, 'iu').test(name) ? ty : leading;
};

// Krátké popisy z Wikidat, které jsou chybné (Paříž–Roubaix „v Itálii“), prozradí odpověď (Kanó-ha: „zakl. Masanobu Kanó“,
// Mladé Polsko: „Młoda Polska je…“) nebo nejsou česky dobře – oprava podle QID pro všechna témata
export const DESCRIPTION_FIXES = {
    Q33992: 'jednodenní cyklistický závod ve Francii, jeden z tzv. „Monumentů“',
    Q458653: 'italský architekt',
    Q252801: 'japonská malířská škola založená v 15. století',
    Q1133329: 'polské umělecké hnutí z přelomu 19. a 20. století',
    Q62506: 'barokní malíři, následovníci Caravaggia',
    Q1086353: 'umělecké sdružení',
    Q584084: 'umělecký styl let 1530–1610',
    Q186030: 'umění současnosti navazující na pop-art a konceptuální umění',
    Q153739: 'německo-francouzský sochař, malíř a básník',
    Q891532: 'umělecký spolek a hnutí',
    Q131221: 'umělecké a sociální hnutí',
    Q203209: 'umělecké hnutí'
};

// Zapíše data tématu; okruhy s méně než 5 položkami vynechá (i z položek), aby v učení nebyly skoro prázdné
export const writeTopic = (topicId, { collections: allCollections, items }) => {
    const sizes = new Map(allCollections.map(collection => [collection.id, items.filter(item => (item.g || []).includes(collection.id)).length]));
    const collections = allCollections.filter(collection => sizes.get(collection.id) >= 5);
    const kept = new Set(collections.map(collection => collection.id));
    for (const item of items) {
        if (!item.g) continue;
        item.g = item.g.filter(group => kept.has(group));
        if (!item.g.length) delete item.g;
    }
    for (const item of items) {
        if (item.d && Object.hasOwn(DESCRIPTION_FIXES, item.q)) item.d = DESCRIPTION_FIXES[item.q];
        if (item.d) item.d = cleanDescription(item.d);
        if (item.ty) item.ty = cleanDescription(item.ty);
    }
    mkdirSync(new URL('../../data/', import.meta.url), { recursive: true });
    writeFileSync(new URL(`../../data/${topicId}.json`, import.meta.url), JSON.stringify({
        generated: new Date().toISOString().slice(0, 10),
        collections,
        items
    }));
    console.log(`Hotovo: data/${topicId}.json, ${items.length} položek, ${collections.length} okruhů`);
};
