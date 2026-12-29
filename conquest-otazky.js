// Dobývání: druhy otázek navíc (skupina „kviz“) a tvary názvů států. Čistá logika bez DOMu a sítě, volá ji conquest.js
// (create(helpers) → formy pro FORMS). Každá otázka má čtyři možnosti textem, jednu správnou, a vznikne na zařízení bez načítání.
// - Zeměpis: platí o státu (tvrzeni), počet sousedů (sousede), moře (more), symbol na vlajce (vlajka), kam ústí řeka (usti), hlavní
//   město regionu (centrum), nejdelší, nejvyšší a největší (nej), světové strany (sever), co neleží v území (cizi).
// - Život: měna (mena), úřední jazyk (jazyk), jídlo, sladkosti, sýry, nápoje, tance, značky, seriály, videohry, závody a památky
//   UNESCO (veci), zajímavosti (fakta).
// - Historie, kultura, věda, sport: dřívější název (byvaly), kdo zemi ovládal (nadvlada), čím byla osobnost (kdo), sport sportovce
//   (disciplina), kdo dílo vytvořil a co vytvořil autor (autor, dilo), ve kterém městě (mesto), co bylo dřív (poradi), věk (dozil).
// Data: témata, která Dobývání načítá, a data/dobyvani-otazky.json (topics.dobyvani; scripts/build-dobyvani-otazky.mjs: výběr z témat
// Jídlo, Technika a Hádej, kde jsem, rodáci krajů a ručně ověřené údaje se zdroji). Bez souboru jen ubude druhů.
// Popis: docs/sovicka/168-dobyvani-otazky.md. Testy: tests/conquest-otazky.test.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantConquestOtazky = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';

    // --- Tvary názvů států ---
    // 7. pád s předložkou („s Francií“); státy, které nejsou v chain.js COUNTRY_WORDS, mají i 2. a 6. pád (FROM_IN)
    const WITH = {
        'Spojené království': 'se Spojeným královstvím', Irsko: 's Irskem', Island: 's Islandem', Norsko: 's Norskem', 'Švédsko': 'se Švédskem', Finsko: 's Finskem', 'Dánsko': 's Dánskem',
        Estonsko: 's Estonskem', 'Lotyšsko': 's Lotyšskem', Litva: 's Litvou', 'Španělsko': 'se Španělskem', Portugalsko: 's Portugalskem', Francie: 's Francií', Belgie: 's Belgií',
        Nizozemsko: 's Nizozemskem', Lucembursko: 's Lucemburskem', 'Švýcarsko': 'se Švýcarskem', 'Německo': 's Německem', Polsko: 's Polskem', 'Česko': 's Českem', Slovensko: 'se Slovenskem',
        Rakousko: 's Rakouskem', 'Maďarsko': 's Maďarskem', Slovinsko: 'se Slovinskem', Chorvatsko: 's Chorvatskem', 'Bosna a Hercegovina': 's Bosnou a Hercegovinou', Srbsko: 'se Srbskem',
        'Černá Hora': 's Černou Horou', Kosovo: 's Kosovem', 'Albánie': 's Albánií', 'Severní Makedonie': 'se Severní Makedonií', Rusko: 's Ruskem', 'Bělorusko': 's Běloruskem',
        Ukrajina: 's Ukrajinou', Moldavsko: 's Moldavskem', Rumunsko: 's Rumunskem', Bulharsko: 's Bulharskem', 'Itálie': 's Itálií', 'Řecko': 's Řeckem', Kypr: 's Kyprem', Turecko: 's Tureckem',
        Maroko: 's Marokem', 'Alžírsko': 's Alžírskem', Tunisko: 's Tuniskem', Libye: 's Libyí', Egypt: 's Egyptem', 'Mauritánie': 's Mauritánií', Mali: 's Mali', 'Burkina Faso': 's Burkinou Faso',
        Niger: 's Nigerem', 'Čad': 's Čadem', 'Súdán': 'se Súdánem', Senegal: 'se Senegalem', Gambie: 's Gambií', 'Guinea-Bissau': 's Guineou-Bissau', Guinea: 's Guineou',
        'Sierra Leone': 'se Sierrou Leone', 'Libérie': 's Libérií', 'Pobřeží slonoviny': 's Pobřežím slonoviny', Ghana: 's Ghanou', Togo: 's Togem', Benin: 's Beninem', 'Nigérie': 's Nigérií',
        Kamerun: 's Kamerunem', 'Rovníková Guinea': 's Rovníkovou Guineou', Gabon: 's Gabonem', 'Konžská republika': 's Konžskou republikou',
        'Konžská demokratická republika': 's Konžskou demokratickou republikou', 'Středoafrická republika': 'se Středoafrickou republikou', Etiopie: 's Etiopií', Eritrea: 's Eritreou',
        'Džibutsko': 's Džibutskem', 'Somálsko': 'se Somálskem', 'Jižní Súdán': 's Jižním Súdánem', 'Keňa': 's Keňou', Uganda: 's Ugandou', Rwanda: 's Rwandou', Burundi: 's Burundi',
        Tanzanie: 's Tanzanií', 'Jihoafrická republika': 's Jihoafrickou republikou', Lesotho: 's Lesothem', Svazijsko: 'se Svazijskem', Namibie: 's Namibií', Botswana: 's Botswanou',
        Zimbabwe: 'se Zimbabwe', Angola: 's Angolou', Zambie: 'se Zambií', Malawi: 's Malawi', Mosambik: 's Mosambikem', Madagaskar: 's Madagaskarem',
        'Sýrie': 'se Sýrií', Libanon: 's Libanonem', Izrael: 's Izraelem', 'Jordánsko': 's Jordánskem', 'Irák': 's Irákem', 'Saúdská Arábie': 'se Saúdskou Arábií', Jemen: 's Jemenem',
        'Omán': 's Ománem', 'Spojené arabské emiráty': 'se Spojenými arabskými emiráty', Katar: 's Katarem', Kuvajt: 's Kuvajtem', Gruzie: 's Gruzií', 'Arménie': 's Arménií',
        'Ázerbájdžán': 's Ázerbájdžánem', 'Írán': 's Íránem', 'Kazachstán': 's Kazachstánem', Mongolsko: 's Mongolskem', 'Uzbekistán': 's Uzbekistánem', 'Turkmenistán': 's Turkmenistánem',
        'Tádžikistán': 's Tádžikistánem', 'Kyrgyzstán': 's Kyrgyzstánem', 'Afghánistán': 's Afghánistánem', 'Pákistán': 's Pákistánem', Indie: 's Indií', 'Nepál': 's Nepálem', 'Bhútán': 's Bhútánem',
        'Bangladéš': 's Bangladéšem', 'Srí Lanka': 'se Srí Lankou', 'Čína': 's Čínou', 'Severní Korea': 'se Severní Koreou', 'Jižní Korea': 's Jižní Koreou', Japonsko: 's Japonskem',
        'Tchaj-wan': 's Tchaj-wanem', Myanmar: 's Myanmarem', Thajsko: 's Thajskem', Laos: 's Laosem', 'Kambodža': 's Kambodžou', Vietnam: 's Vietnamem', Malajsie: 's Malajsií', Brunej: 's Brunejem',
        'Indonésie': 's Indonésií', 'Východní Timor': 's Východním Timorem', 'Filipíny': 's Filipínami',
        Kanada: 's Kanadou', 'Spojené státy americké': 'se Spojenými státy americkými', Mexiko: 's Mexikem', 'Grónsko': 's Grónskem', Guatemala: 's Guatemalou', Belize: 's Belize',
        Honduras: 's Hondurasem', Salvador: 'se Salvadorem', Nikaragua: 's Nikaraguou', Kostarika: 's Kostarikou', Panama: 's Panamou', Kuba: 's Kubou', Bahamy: 's Bahamami', Jamajka: 's Jamajkou',
        Haiti: 's Haiti', 'Dominikánská republika': 's Dominikánskou republikou', 'Trinidad a Tobago': 's Trinidadem a Tobagem', Portoriko: 's Portorikem', Kolumbie: 's Kolumbií',
        Venezuela: 's Venezuelou', Guyana: 's Guyanou', Surinam: 'se Surinamem', 'Francouzská Guyana': 's Francouzskou Guyanou', 'Ekvádor': 's Ekvádorem', Peru: 's Peru', 'Bolívie': 's Bolívií',
        Chile: 's Chile', 'Brazílie': 's Brazílií', Argentina: 's Argentinou', Uruguay: 's Uruguayí', Paraguay: 's Paraguayí'
    };
    const FROM_IN = {
        Kosovo: ['z Kosova', 'v Kosovu'], 'Mauritánie': ['z Mauritánie', 'v Mauritánii'], Mali: ['z Mali', 'v Mali'], 'Burkina Faso': ['z Burkiny Faso', 'v Burkině Faso'], Niger: ['z Nigeru', 'v Nigeru'],
        'Čad': ['z Čadu', 'v Čadu'], Gambie: ['z Gambie', 'v Gambii'], 'Guinea-Bissau': ['z Guineje-Bissau', 'v Guineji-Bissau'], Guinea: ['z Guineje', 'v Guineji'],
        'Sierra Leone': ['ze Sierry Leone', 'v Sieře Leone'], 'Libérie': ['z Libérie', 'v Libérii'], 'Pobřeží slonoviny': ['z Pobřeží slonoviny', 'na Pobřeží slonoviny'], Togo: ['z Toga', 'v Togu'],
        Benin: ['z Beninu', 'v Beninu'], 'Rovníková Guinea': ['z Rovníkové Guineje', 'v Rovníkové Guineji'], Gabon: ['z Gabonu', 'v Gabonu'], 'Konžská republika': ['z Konžské republiky', 'v Konžské republice'],
        'Konžská demokratická republika': ['z Konžské demokratické republiky', 'v Konžské demokratické republice'], 'Středoafrická republika': ['ze Středoafrické republiky', 've Středoafrické republice'],
        Eritrea: ['z Eritreje', 'v Eritreji'], 'Džibutsko': ['z Džibutska', 'v Džibutsku'], 'Somálsko': ['ze Somálska', 'v Somálsku'], 'Jižní Súdán': ['z Jižního Súdánu', 'v Jižním Súdánu'],
        Rwanda: ['z Rwandy', 've Rwandě'], Burundi: ['z Burundi', 'v Burundi'], Lesotho: ['z Lesotha', 'v Lesothu'], Svazijsko: ['ze Svazijska', 've Svazijsku'], Malawi: ['z Malawi', 'v Malawi'],
        Kuvajt: ['z Kuvajtu', 'v Kuvajtu'], 'Bhútán': ['z Bhútánu', 'v Bhútánu'], 'Tchaj-wan': ['z Tchaj-wanu', 'na Tchaj-wanu'], Laos: ['z Laosu', 'v Laosu'], Brunej: ['z Bruneje', 'v Bruneji'],
        'Východní Timor': ['z Východního Timoru', 've Východním Timoru'], 'Grónsko': ['z Grónska', 'v Grónsku'], Belize: ['z Belize', 'v Belize'], Honduras: ['z Hondurasu', 'v Hondurasu'],
        Salvador: ['ze Salvadoru', 'v Salvadoru'], Bahamy: ['z Baham', 'na Bahamách'], Haiti: ['z Haiti', 'na Haiti'], 'Trinidad a Tobago': ['z Trinidadu a Tobaga', 'na Trinidadu a Tobagu'],
        Portoriko: ['z Portorika', 'v Portoriku'], Guyana: ['z Guyany', 'v Guyaně'], Surinam: ['ze Surinamu', 'v Surinamu'], 'Francouzská Guyana': ['z Francouzské Guyany', 've Francouzské Guyaně']
    };
    const LANDLOCKED = new Set(['Lucembursko', 'Švýcarsko', 'Česko', 'Slovensko', 'Rakousko', 'Maďarsko', 'Srbsko', 'Kosovo', 'Severní Makedonie', 'Bělorusko', 'Moldavsko', 'Mali', 'Burkina Faso', 'Niger', 'Čad',
        'Středoafrická republika', 'Jižní Súdán', 'Etiopie', 'Uganda', 'Rwanda', 'Burundi', 'Malawi', 'Zambie', 'Zimbabwe', 'Botswana', 'Lesotho', 'Svazijsko', 'Arménie', 'Uzbekistán', 'Tádžikistán', 'Kyrgyzstán',
        'Mongolsko', 'Afghánistán', 'Nepál', 'Bhútán', 'Laos', 'Bolívie', 'Paraguay']);
    // Jen Kaspické moře (jezero, nebo moře? do otázek o přístupu k moři nepatří)
    const CASPIAN = new Set(['Kazachstán', 'Ázerbájdžán', 'Turkmenistán']);

    // Počet sousedů závisí na zámořských územích, exklávách nebo sporných hranicích: na číslo se neptá
    const DISPUTED = new Set(['Francie', 'Španělsko', 'Maroko', 'Alžírsko', 'Mauritánie', 'Dánsko', 'Nizozemsko', 'Srbsko', 'Kosovo', 'Izrael', 'Egypt', 'Jordánsko', 'Malajsie', 'Thajsko', 'Brunej', 'Sýrie', 'Libanon',
        'Spojené království', 'Itálie', 'Kypr', 'Zambie', 'Botswana', 'Namibie', 'Zimbabwe', 'Srí Lanka', 'Indie', 'Pákistán', 'Čína', 'Afghánistán', 'Kanada', 'Somálsko', 'Etiopie', 'Džibutsko', 'Omán', 'Albánie',
        'Severní Makedonie', 'Černá Hora', 'Ázerbájdžán', 'Turecko', 'Rusko', 'Brazílie', 'Surinam']);

    // --- Kraj podle okresu v popisu („hrad v okrese Brno-venkov“): přesnější než bod u zjednodušené hranice ---
    const OKRESY = {
        'Středočeský kraj': 'Benešov Beroun Kladno Kolín Kutná Hora Mělník Mladá Boleslav Nymburk Praha-východ Praha-západ Příbram Rakovník', 'Jihočeský kraj': 'České Budějovice Český Krumlov Jindřichův Hradec Písek Prachatice Strakonice Tábor',
        'Plzeňský kraj': 'Domažlice Klatovy Plzeň-město Plzeň-jih Plzeň-sever Rokycany Tachov', 'Karlovarský kraj': 'Cheb Karlovy Vary Sokolov', 'Ústecký kraj': 'Děčín Chomutov Litoměřice Louny Most Teplice Ústí nad Labem',
        'Liberecký kraj': 'Česká Lípa Jablonec nad Nisou Liberec Semily', 'Královéhradecký kraj': 'Hradec Králové Jičín Náchod Rychnov nad Kněžnou Trutnov', 'Pardubický kraj': 'Chrudim Pardubice Svitavy Ústí nad Orlicí',
        'Kraj Vysočina': 'Havlíčkův Brod Jihlava Pelhřimov Třebíč Žďár nad Sázavou', 'Jihomoravský kraj': 'Blansko Brno-město Brno-venkov Břeclav Hodonín Vyškov Znojmo', 'Olomoucký kraj': 'Jeseník Olomouc Prostějov Přerov Šumperk',
        'Zlínský kraj': 'Kroměříž Uherské Hradiště Vsetín Zlín', 'Moravskoslezský kraj': 'Bruntál Frýdek-Místek Karviná Nový Jičín Opava Ostrava-město'
    };
    const krajFromText = (text) => {
        const found = /okres(?:e|u)? ([A-ZÁ-Ž][^,.;()]*)/.exec(String(text || ''));
        if (!found) return null;
        const words = found[1].split(' ');
        for (let n = Math.min(3, words.length); n > 0; n--) {
            const name = words.slice(0, n).join(' ');
            const kraj = Object.keys(OKRESY).find(id => ` ${OKRESY[id]} `.includes(` ${name} `));
            if (kraj) return kraj;
        }
        return null;
    };

    // --- Měna: jednotka bez přídavného jména („Keňský šilink“ → šilink); název s přídavným jménem by odpověď prozradil ---
    const UNIT = { 'Libra šterlinků': 'libra', 'Dirham Spojených arabských emirátů': 'dirham', 'Dolar Trinidadu a Tobaga': 'dolar', 'Nový izraelský šekel': 'šekel', 'Koruna česká': 'koruna', 'CFP frank': '' };
    const unitOf = (name) => {
        if (UNIT[name] !== undefined) return UNIT[name];
        const words = String(name).split(' ');
        const unit = words.length > 1 && /[ýáíé]$/.test(words[0]) ? words.slice(1).join(' ') : words.join(' ');
        return unit.charAt(0).toLocaleLowerCase('cs') + unit.slice(1);
    };
    // Měny, které se od českých dat liší, nebo platí spolu s jinou: u státu se neptá
    const NO_CURRENCY = new Set(['Zimbabwe', 'Venezuela', 'Panama', 'Salvador', 'Kosovo', 'Grónsko', 'Portoriko', 'Francouzská Guyana', 'Lesotho', 'Namibie', 'Svazijsko']);

    // --- Úřední jazyky: jen jména běžných jazyků; u států, kde je stav nejasný nebo se nedávno měnil, se neptá ---
    const LANGUAGE = { 'novořečtina': 'řečtina', Dzongkä: 'dzongkä', 'britská angličtina': 'angličtina', Tetum: 'tetum' };
    const LANGUAGE_SKIP = /jazyk|nynorsk|bokmål|Krio|djula|ština$^|Putonghua|patois|Tumbukština|Luvendština|čičevšina|karolín|havaj|čamor|Yukaté|nahuatl|šuar|dogon|songhaj/;
    const NO_LANGUAGE = new Set(['Mali', 'Burkina Faso', 'Niger', 'Čína', 'Tchaj-wan', 'Spojené státy americké', 'Afghánistán', 'Zimbabwe', 'Jihoafrická republika', 'Eritrea', 'Severní Korea', 'Uruguay', 'Grónsko', 'Portoriko',
        'Francouzská Guyana', 'Kosovo', 'Indonésie', 'Libye', 'Mauritánie']);
    // Jazyky, které ve státě mají úřední postavení jen v části území nebo dřív (nesprávnou možností nejsou)
    const LANGUAGE_ALSO = { Indie: ['bengálština', 'urdština', 'tamilština', 'nepálština'], Izrael: ['arabština'], Rakousko: ['maďarština', 'slovinština', 'chorvatština'], 'Itálie': ['němčina', 'francouzština', 'slovinština'],
        Moldavsko: ['ruština', 'ukrajinština'], Rwanda: ['kirundi'], Burundi: ['svahilština', 'rwandština'], 'Alžírsko': ['francouzština'], Maroko: ['francouzština'], Tunisko: ['francouzština'], Libanon: ['francouzština'],
        Kypr: ['angličtina'], Uganda: ['rwandština'], 'Srí Lanka': ['angličtina'], Malajsie: ['angličtina'], 'Kyrgyzstán': ['ruština'], 'Tádžikistán': ['ruština'], 'Pákistán': ['balúčština'], Brunej: ['čínština'] };
    // V Jižní a Střední Americe jen jazyky, které jsou úřední v celých státech (indiánské jazyky mají postavení v částech států)
    const COLONIAL = new Set(['španělština', 'portugalština', 'nizozemština', 'angličtina', 'francouzština']);

    // --- Moře: která moře a oceány omývají stát (první = správná odpověď, ostatní jako nesprávná možnost ne) ---
    // Moře patří k oceánu: oceán a jeho okrajové moře v jedné otázce spolu nejsou
    const SEA_GROUP = {
        'Atlantský oceán': ['Severní moře', 'Baltské moře', 'Karibské moře', 'Mexický záliv', 'Guinejský záliv', 'Biskajský záliv', 'Lamanšský průliv', 'Irské moře', 'Keltské moře', 'Labradorské moře', 'Norské moře', 'Grónské moře', 'Río de la Plata'],
        'Středozemní moře': ['Jaderské moře', 'Egejské moře', 'Jónské moře', 'Tyrhénské moře', 'Ligurské moře', 'Levantské moře', 'Krétské moře', 'Baleárské moře'],
        'Černé moře': ['Azovské moře'],
        'Indický oceán': ['Arabské moře', 'Bengálský záliv', 'Rudé moře', 'Perský záliv', 'Andamanské moře', 'Adenský záliv', 'Ománský záliv', 'Mosambický průliv'],
        'Tichý oceán': ['Jihočínské moře', 'Východočínské moře', 'Japonské moře', 'Ochotské moře', 'Beringovo moře', 'Žluté moře', 'Thajský záliv', 'Kalifornský záliv', 'Pochajské moře', 'Filipínské moře', 'Tonkinský záliv'],
        'Severní ledový oceán': ['Karské moře', 'moře Laptěvů', 'Beaufortovo moře', 'Východosibiřské moře', 'Bílé moře', 'Barentsovo moře', 'Pečorské moře'],
        'Kaspické moře': []
    };
    const seaHead = (sea) => Object.keys(SEA_GROUP).find(head => head === sea || SEA_GROUP[head].includes(sea)) || sea;
    // Dvě moře, která se překrývají: totéž, nebo oceán a jeho okrajové moře
    const seaClash = (a, b) => a === b || (seaHead(a) === seaHead(b) && (a === seaHead(a) || b === seaHead(b)));

    // Ústí řek: data Zeměpisu končí zátokou nebo limanem, hráč zná moře
    const MOUTH = { 'Helgolandský záliv': 'Severní moře', 'Gdaňský záliv': 'Baltské moře', 'Dněperský liman': 'Černé moře', 'Dněsterský liman': 'Černé moře', 'Gironde': 'Atlantský oceán', 'Cádizský záliv': 'Atlantský oceán',
        'Dvinský záliv': 'Bílé moře', 'Jenisejský záliv': 'Karské moře', 'Rižský záliv': 'Baltské moře', 'Bristolský záliv': 'Atlantský oceán', 'Biskajský záliv': 'Atlantský oceán', 'Západokorejský záliv': 'Žluté moře',
        'Thrácké moře': 'Egejské moře', 'Orfanský záliv': 'Egejské moře', 'Chesapeakská zátoka': 'Atlantský oceán', 'Humber (estuár)': 'Severní moře', 'Khambhátský záliv': 'Arabské moře', 'Janský záliv': 'moře Laptěvů',
        'Skagerrak': 'Severní moře', 'záliv svatého Vavřince': 'Atlantský oceán', 'Río de la Plata': 'Atlantský oceán', 'Něvská zátoka': 'Baltské moře', 'Pečorské moře': 'Severní ledový oceán', 'Narvský záliv': 'Baltské moře',
        'Pochajské moře': 'Žluté moře', 'Guinejský záliv': 'Atlantský oceán', 'Tyrhénské moře': 'Středozemní moře', 'Lamanšský průliv': 'Lamanšský průliv' };
    const MOUTH_SKIP = new Set(['Šatt al-Arab', 'Jižní Aralské jezero', 'Malý Aral', 'delta Okavanga', 'Pandžnad', 'Karakum', 'Tarimská pánev', 'Strait of Georgia', 'Delaware', 'Solimões', 'Chung-ce-chu', 'Karimatský průliv', 'Firth of Clyde', 'Abbé']);
    // Moře, která mohou být nesprávnou možností (Mezeňský nebo Oleňocký záliv nikdo nezná)
    const KNOWN_SEAS = new Set(['Severní moře', 'Baltské moře', 'Karibské moře', 'Mexický záliv', 'Jaderské moře', 'Egejské moře', 'Azovské moře', 'Bílé moře', 'Barentsovo moře', 'Arabské moře', 'Bengálský záliv', 'Perský záliv',
        'Rudé moře', 'Jihočínské moře', 'Východočínské moře', 'Japonské moře', 'Žluté moře', 'Ochotské moře', 'Beringovo moře', 'Hudsonův záliv']);
    const RIVER_SKIP = new Set(['Vezera', 'Murray', 'Colorado']);

    // --- Osobnosti: čím byly ---
    // Druh v datech → [mužský tvar, ženský tvar, oblast]; oblasti osobnosti (i z popisu a z jiných témat) nejsou nesprávnou možností
    const JOBS = [
        [/^(?:spisovatel|prozaik|romanopisec)/, 'spisovatel', 'spisovatelka', 'literatura'], [/^básn/, 'básník', 'básnířka', 'literatura'], [/^dramatik|^dramatič/, 'dramatik', 'dramatička', 'literatura'],
        [/^skladatel/, 'skladatel', 'skladatelka', 'hudba'], [/^(?:zpěv|písničk)/, 'zpěvák', 'zpěvačka', 'hudba'], [/^rapper/, 'rapper', 'rapperka', 'hudba'], [/^operní pěv/, 'operní pěvec', 'operní pěvkyně', 'hudba'],
        [/^(?:malíř|malířka)/, 'malíř', 'malířka', 'umeni'], [/^sochař/, 'sochař', 'sochařka', 'umeni'], [/^fotograf/, 'fotograf', 'fotografka', 'umeni'], [/^módní návrhář/, 'módní návrhář', 'módní návrhářka', 'moda'],
        [/^architekt/, 'architekt', 'architektka', 'architektura'], [/^režis/, 'režisér', 'režisérka', 'film'], [/^here[cč]/, 'herec', 'herečka', 'film'],
        [/^fyzi/, 'fyzik', 'fyzička', 'veda'], [/^chemi/, 'chemik', 'chemička', 'veda'], [/^astronom/, 'astronom', 'astronomka', 'veda'], [/^(?:kosmonaut|astronaut)/, 'kosmonaut', 'kosmonautka', 'vesmir'],
        [/^vynález/, 'vynálezce', 'vynálezkyně', 'veda'], [/^lékař/, 'lékař', 'lékařka', 'veda'], [/^filo[zs]of/, 'filozof', 'filozofka', 'mysleni'],
        [/^(?:objevitel|cestovatel|mořeplavec|polárník)/, 'objevitel', 'objevitelka', 'objevy'],
        [/^(?:politik|politič|státník|prezident|premiér|spolkov|revolucion)/, 'politik', 'politička', 'politika'], [/král|císař|car(?:$|\s|e)|sultán|šáh/, 'panovník', 'panovnice', 'politika'], [/^papež/, 'papež', 'papežka', 'vira']
    ];
    // Slova v popisu osobnosti, která ji řadí i do další oblasti
    const AREA_WORDS = {
        literatura: /spisovat|básn|prozai|dramati|romanop|novinář|esej|překladat|publicist|kronik|literár/i, hudba: /sklada|zpěv|hudeb|klavír|housl|dirigent|rapper|kytar|písnič|muzik|pěv/i,
        umeni: /malíř|sochař|grafi|výtvar|kresl|ilustr|fotograf|rytec|karikatur|uměl/i, film: /hereč|herec|režis|scenár|filmov|producent|moderát|komik|kaskad/i, architektura: /architekt|urbanist|stavitel/i,
        veda: /fyzi|chemi|astronom|matemati|vynález|lékař|biolog|inžen|věd|polyhist|konstrukt|psycholog|geolog|botanik|zoolog|archeolog|antropolog/i, vesmir: /kosmonaut|astronaut/i,
        politika: /politi|prezident|premiér|král|císař|státní|revoluc|panovn|kancléř|ministr|diplomat|vojev|generál|admirál|šáh|sultán|kníže|vévod|carevna/i,
        mysleni: /filo[zs]of|teolog|sociolog/i, vira: /papež|kněz|mnich|světec|kazatel|misionář|biskup|teolog/i, objevy: /objevitel|cestovatel|mořeplav|polárn|dobyvatel|horolez/i,
        moda: /módní|návrhář|designér|model/i, sport: /sport|fotbal|tenis|hokej|atlet|boxer|cyklist|závodn|lyžař|plavec|plavkyn|trenér|šach/i
    };
    const AREA_OF_TOPIC = { literatura: 'literatura', hudba: 'hudba', umeni: 'umeni', film: 'film', architektura: 'architektura', fyzika: 'veda', chemie: 'veda', biologie: 'veda', sport: 'sport' };
    // Nesprávné možnosti podle oblasti: běžná povolání; od = rok narození, od kterého povolání dává smysl
    const JOB_WRONG = {
        literatura: [['spisovatel', 'spisovatelka'], ['básník', 'básnířka']], hudba: [['skladatel', 'skladatelka'], ['zpěvák', 'zpěvačka']], umeni: [['malíř', 'malířka'], ['sochař', 'sochařka']],
        architektura: [['architekt', 'architektka']], film: [['režisér', 'režisérka'], ['herec', 'herečka']], veda: [['fyzik', 'fyzička'], ['chemik', 'chemička'], ['lékař', 'lékařka'], ['astronom', 'astronomka']],
        politika: [['politik', 'politička']], sport: [['tenista', 'tenistka'], ['atlet', 'atletka']], mysleni: [['filozof', 'filozofka']], vesmir: [['kosmonaut', 'kosmonautka']]
    };
    // Popis v datech neříká, čím osobnost opravdu byla (Alma Mahlerová hlavně skládala)
    const NO_JOB = new Set(['Q156898']);
    const AREA_FROM = { film: 1870, sport: 1880, vesmir: 1920 };
    // Sporty, které se pletou nebo se překrývají
    const SPORT_NEAR = [['alpské lyžování', 'běh na lyžích', 'biatlon', 'akrobatické lyžování', 'skoky na lyžích', 'snowboarding'], ['box', 'smíšená bojová umění', 'zápas', 'judo'], ['automobilové závody', 'motocyklové závody'],
        ['plavání', 'skoky do vody', 'triatlon'], ['krasobruslení', 'rychlobruslení'], ['tenis', 'stolní tenis', 'badminton']];
    const SPORT_COMMON = ['fotbal', 'lední hokej', 'atletika', 'tenis', 'plavání', 'cyklistika', 'box', 'basketbal', 'gymnastika', 'golf', 'šerm', 'veslování', 'judo', 'krasobruslení', 'alpské lyžování', 'biatlon', 'volejbal'];

    // --- Věci z území (data/dobyvani-otazky.json, veci): otázka „Který z těchto … pochází z …?“ a její opak ---
    const THINGS = {
        jidlo: { domain: 'life', topic: 'jidlo', ask: (f) => `Které z těchto jídel pochází ${f.from}?`, not: (f) => `Které z těchto jídel nepochází ${f.from}?` },
        sladkost: { domain: 'life', topic: 'jidlo', ask: (f) => `Která z těchto dobrot pochází ${f.from}?`, not: (f) => `Která z těchto dobrot nepochází ${f.from}?` },
        syr: { domain: 'life', topic: 'jidlo', ask: (f) => `Který z těchto sýrů pochází ${f.from}?`, not: (f) => `Který z těchto sýrů nepochází ${f.from}?` },
        napoj: { domain: 'life', topic: 'jidlo', ask: (f) => `Který z těchto nápojů pochází ${f.from}?`, not: (f) => `Který z těchto nápojů nepochází ${f.from}?` },
        tanec: { domain: 'culture', topic: 'hudba', ask: (f) => `Který z těchto tanců pochází ${f.from}?`, not: (f) => `Který z těchto tanců nepochází ${f.from}?` },
        serial: { domain: 'culture', topic: 'film', ask: (f) => `Který z těchto seriálů pochází ${f.from}?`, not: (f) => `Který z těchto seriálů nepochází ${f.from}?` },
        hra: { domain: 'life', topic: 'sport', ask: (f) => `Která z těchto videoher vznikla ${f.in}?`, not: (f) => `Která z těchto videoher nevznikla ${f.in}?` },
        auto: { domain: 'science', topic: 'technika', ask: (f) => `Která z těchto značek aut pochází ${f.from}?`, not: (f) => `Která z těchto značek aut nepochází ${f.from}?` },
        firma: { domain: 'science', topic: 'technika', ask: (f) => `Která z těchto značek pochází ${f.from}?`, not: (f) => `Která z těchto značek nepochází ${f.from}?` },
        zavod: { domain: 'sport', topic: 'sport', ask: (f) => `Která z těchto soutěží se koná ${f.in}?`, not: (f) => `Která z těchto soutěží se nekoná ${f.in}?` },
        unesco: { domain: 'history', topic: 'zemepis', ask: (f) => `Která z těchto památek UNESCO leží ${f.in}?`, not: (f) => `Která z těchto památek UNESCO neleží ${f.in}?` }
    };

    // Druhy otázek: obor, váha podle úrovně 0–3
    const FORM_LIST = [
        ['mena', 'life', [1.1, 1, 0.8, 0.7]], ['jazyk', 'life', [1, 1, 1, 1]], ['veci', 'life', [1.6, 1.6, 1.6, 1.6]], ['cizivec', 'life', [0.7, 0.7, 0.8, 0.8]], ['fakta', 'life', [1.8, 1.8, 1.8, 1.8]],
        ['tvrzeni', 'geo', [1, 1, 1, 1]], ['sousede', 'geo', [0.3, 0.5, 0.7, 0.8]], ['more', 'geo', [0.8, 0.8, 0.7, 0.5]], ['symbol', 'geo', [0.9, 0.9, 0.9, 0.8]], ['usti', 'geo', [0.7, 0.8, 0.8, 0.8]],
        ['centrum', 'geo', [0.5, 0.6, 0.8, 0.8]], ['nej', 'geo', [0.7, 0.8, 0.8, 0.8]], ['sever', 'geo', [0.7, 0.8, 0.8, 0.8]], ['cizi', 'geo', [0.9, 0.9, 0.9, 0.9]],
        ['byvaly', 'history', [1, 1.1, 1.1, 1.1]], ['nadvlada', 'history', [0.7, 0.7, 0.7, 0.7]], ['poradi', 'history', [1, 1, 1, 1]],
        ['kdo', 'culture', [1.1, 1.1, 1, 0.9]], ['disciplina', 'sport', [1, 1, 1, 1]], ['autor', 'culture', [1.4, 1.4, 1.4, 1.4]], ['dilo', 'culture', [1.2, 1.2, 1.3, 1.3]],
        ['mesto', 'geo', [1, 1.1, 1.2, 1.2]], ['dozil', 'history', [0.4, 0.4, 0.5, 0.5]]
    ];
    const FORM_IDS = FORM_LIST.map(([id]) => id);

    // helpers (conquest.js): core, namePlain, shuffle, options, clash, levelWindow, revealsTerritory, revealsName, hitsAny, territoryNames,
    // stemHit, indexMap, nearbyTerritories, accusativeOf, ownEntries, choiceEntries, strangers, usable, numberText, landsByName
    const create = (h) => {
        const { namePlain, shuffle, options } = h;
        const low = (text) => String(text).toLocaleLowerCase('cs');
        const cap = (text) => String(text).charAt(0).toLocaleUpperCase('cs') + String(text).slice(1);
        const quoted = (label) => `„${label}“`;
        const quotable = (label) => !/[?!.…„“]/.test(label);
        const near = (level, gaps) => gaps[Math.max(0, Math.min(3, level))];
        const caches = new WeakMap();
        // Údaje pro mapu a témata: měny, jazyky, osobnosti (jednou pro sadu zásob poolsOf)
        const factsOf = (ctx) => {
            if (!caches.has(ctx.pools)) caches.set(ctx.pools, buildFacts(ctx));
            return caches.get(ctx.pools);
        };
        const listOf = (topics, id) => (topics && Array.isArray(topics[id]) ? topics[id] : []);
        const buildFacts = ({ data, topics, kraje }) => {
            const extra = (topics && topics.dobyvani && !Array.isArray(topics.dobyvani) ? topics.dobyvani : null) || {};
            const currency = new Map();
            const old = new Map();
            const units = new Map();
            const states = new Map();
            for (const item of listOf(topics, 'zemepis')) if (item.c === 'stat' && item.q) states.set(item.q, item);
            if (!kraje) {
                for (const item of listOf(topics, 'vlajky')) {
                    if (item.c !== 'meny' || !item.n) continue;
                    const unit = unitOf(item.n);
                    if (!unit) continue;
                    if (item.ty === 'měna') {
                        (item.co || []).forEach(q => { if (!currency.has(q)) currency.set(q, []); currency.get(q).push({ unit, name: item.n, home: (item.co || []).length === 1 }); });
                        if (!units.has(unit)) units.set(unit, item.k === 1);
                    } else if ((item.g || []).includes('meny-pred-eurem') && item.n !== 'Kyperská libra') {
                        const q = (item.co || []).length === 1 ? item.co[0] : (extra.predEurem || {})[item.n];
                        if (q) old.set(q, { unit, known: item.k === 1 });
                    }
                }
                for (const [q, unit] of Object.entries(extra.meny || {})) if (!currency.has(q)) currency.set(q, [{ unit, name: unit, home: true }]);
            }
            const languages = new Map();
            for (const [q, item] of states) {
                const all = String((item.f || {}).lang || '').split(/,\s*/).map(name => LANGUAGE[name] || name).filter(Boolean);
                languages.set(q, { all, plain: all.filter(name => !LANGUAGE_SKIP.test(name) && /^[a-záčďéěíňóřšťúůýž]+$/.test(name)) });
            }
            return { extra, currency, old, units, states, languages, people: null, ready: new Map() };
        };
        // Osobnosti podle Q: oblasti ze všech témat a popisů, údaje pro otázky; tvůrci podle Q a jména
        const peopleOf = (ctx) => {
            const facts = factsOf(ctx);
            if (facts.people) return facts.people;
            const people = new Map();
            for (const topic of ['literatura', 'hudba', 'umeni', 'film', 'sport', 'fyzika', 'chemie', 'historie', 'architektura', 'biologie']) {
                for (const item of listOf(ctx.topics, topic)) {
                    if (!item.q || !Number.isInteger((item.f || {}).born)) continue;
                    if (!people.has(item.q)) people.set(item.q, { areas: new Set(), sx: 'm', born: item.f.born, died: 0, rows: [] });
                    const person = people.get(item.q);
                    if (item.sx === 'f') person.sx = 'f';
                    if (Number.isInteger(item.f.died)) person.died = item.f.died;
                    person.rows.push(item);
                    if (AREA_OF_TOPIC[topic]) person.areas.add(AREA_OF_TOPIC[topic]);
                    const text = `${item.ty || ''} ${item.d || ''}`;
                    for (const [area, words] of Object.entries(AREA_WORDS)) if (words.test(text)) person.areas.add(area);
                }
            }
            facts.people = people;
            return people;
        };
        // Seznam tvarů pro otázku o státu: „o Ghaně“ z „v Ghaně“
        const about = (forms) => `o ${forms.in.replace(/^(?:ve?|na) /, '')}`;
        const landOf = (ctx) => ({ ...ctx.forms, accusative: h.accusativeOf(ctx.item) });
        const make = (form, domain, prompt, correct, wrong, ctx, more = {}) => {
            const choices = options({ label: correct }, wrong.map(label => ({ label })), ctx.rng);
            return choices && { kind: 'kviz', form, family: more.family || form, domain, prompt, choices, topic: more.topic || 'zemepis', answerItem: more.answerItem || correct, ...(more.kind ? { kind: more.kind } : {}) };
        };
        const own = (ctx, id) => h.ownEntries(ctx, id);
        const wide = (ctx, id) => h.choiceEntries(ctx, id);
        const src = (entry) => entry.srcs[entry.topic];
        const pickOne = (list, rng) => list[Math.floor(rng() * list.length)];
        const isPart = (item) => Boolean(item.of);

        // --- Měna a jazyk ---
        const currencyQuestion = (ctx) => {
            const { item, rng, level, data } = ctx;
            const facts = factsOf(ctx);
            const old = facts.old.get(item.id);
            const now = facts.currency.get(item.id) || [];
            if (old && (rng() < 0.6 || !now.length)) {
                const wrong = [...new Set([...facts.old].filter(([q]) => q !== item.id).map(([, row]) => row.unit))].filter(unit => unit !== old.unit);
                return make('mena', 'life', `Jaká měna platila ${ctx.forms.in} před eurem?`, old.unit, shuffle(wrong, rng), ctx, { family: 'mena-stara', topic: 'vlajky', answerItem: `${old.unit} ${item.n} před eurem` });
            }
            if (NO_CURRENCY.has(item.n) || !now.length) return null;
            const main = now.find(row => row.home) || now[0];
            const label = (row, q) => (row.unit === 'dolar' && !row.home && q !== 'Q30' ? 'americký dolar' : row.unit);
            const correct = label(main, item.id);
            if (h.stemHit(correct, item.n)) return null;
            const taken = new Set(now.map(row => row.unit));
            const pool = [];
            const seen = new Set([correct]);
            const addUnit = (unit) => { if (!seen.has(unit) && !taken.has(unit) && !pool.some(other => other.slice(0, 3) === unit.slice(0, 3)) && unit.slice(0, 3) !== correct.slice(0, 3)) { seen.add(unit); pool.push(unit); } };
            const nearUnits = h.nearbyTerritories(data, item.id).flatMap(other => (facts.currency.get(other.id) || []).map(row => row.unit));
            const known = [...facts.units].filter(([, k]) => k).map(([unit]) => unit);
            (level <= 0 ? [...shuffle(known, rng), ...nearUnits] : [...shuffle(nearUnits.slice(0, 12), rng), ...shuffle(known, rng)]).forEach(addUnit);
            return make('mena', 'life', (rng() < 0.5 ? `Jaká měna platí ${ctx.forms.in}?` : `Kterou měnou se platí ${ctx.forms.in}?`), correct, pool, ctx, { topic: 'vlajky', answerItem: `měna ${correct}` });
        };
        const languageQuestion = (ctx) => {
            const { item, rng, data } = ctx;
            const facts = factsOf(ctx);
            const mine = facts.languages.get(item.id);
            if (!mine || NO_LANGUAGE.has(item.n) || !mine.plain.length) return null;
            const nameStart = namePlain(item.n).split(' ').map(word => word.slice(0, 3));
            const fine = mine.plain.filter(name => !nameStart.includes(namePlain(name).slice(0, 3)));
            if (!fine.length) return null;
            // Na lehkém území první (nejrozšířenější) úřední jazyk
            const correct = ctx.level <= 1 && ctx.item.n === 'Rovníková Guinea' ? 'španělština' : pickOne(fine, rng);
            const blocked = new Set([...mine.all, ...(LANGUAGE_ALSO[item.n] || [])]);
            const america = ctx.data.id === 'amerika';
            const pool = [];
            const near = h.nearbyTerritories(data, item.id).filter(other => !NO_LANGUAGE.has(other.n)).flatMap(other => (facts.languages.get(other.id) || { plain: [] }).plain);
            const list = america ? shuffle([...COLONIAL], rng) : [...shuffle(near.slice(0, 14), rng), ...near.slice(14)];
            for (const name of list) if (!blocked.has(name) && !pool.includes(name) && !nameStart.includes(namePlain(name).slice(0, 3))) pool.push(name);
            return make('jazyk', 'life', `Který jazyk je ${ctx.forms.in} úřední?`, correct, pool, ctx, { answerItem: `jazyk ${correct}` });
        };

        // --- Platí o státu ---
        const neighbourCount = (ctx, q) => { if (DISPUTED.has((ctx.item.id === q && ctx.item.n) || '')) return null; const nb = (factsOf(ctx).extra.sousede || {})[q]; return Array.isArray(nb) ? nb.length : null; };
        const statements = (ctx, item) => {
            const facts = factsOf(ctx);
            const stats = ctx.pools.stats.get(item.id);
            const czech = { pop: 10.9e6, area: 78871 };
            const list = [];
            const add = (topic, text, ok) => { if (ok === true || ok === false) list.push({ topic, text, ok }); };
            const limit = (value, border, up) => (value > border * 1.3 ? up : value < border / 1.3 ? !up : null);
            if (!CASPIAN.has(item.n)) add('more', 'Nemá přístup k moři', LANDLOCKED.has(item.n));
            // Rovník a jižní polokoule: v Evropě by šlo o zjevný nesmysl
            const lat = (facts.extra.sirky || {})[item.id];
            if (lat && ctx.data.id !== 'evropa') {
                add('rovnik', 'Prochází tudy rovník', lat[0] < -0.3 && lat[1] > 0.3 ? true : lat[0] > 1 || lat[1] < -1 ? false : null);
                add('jih', 'Celé území leží na jižní polokouli', lat[1] < -1 ? true : lat[0] > 1 || lat[1] > 1 ? false : null);
            }
            if (stats) {
                add('rozloha', 'Je větší než Česko', limit(stats.area, czech.area, true));
                add('rozloha', 'Je menší než Česko', limit(stats.area, czech.area, false));
                add('lide', 'Žije tu víc lidí než v Česku', limit(stats.pop, czech.pop, true));
                add('lide', 'Žije tu méně lidí než v Česku', limit(stats.pop, czech.pop, false));
            }
            const units = facts.currency.get(item.id);
            if (units && (ctx.data.id === 'evropa')) add('mena', 'Platí se tu eurem', units.some(row => row.unit === 'euro'));
            const count = neighbourCount(ctx, item.id);
            if (count !== null && !isPart(item)) {
                add('sousede', 'Sousedí jen s jedním státem', count === 1);
                add('sousede', 'Nesousedí po souši s žádným státem', count === 0);
                if (count > 0) add('sousede', 'Sousedí aspoň s pěti státy', count >= 5);
            }
            const languages = facts.languages.get(item.id);
            if (languages && languages.plain.length && !NO_LANGUAGE.has(item.n)) {
                const blocked = new Set([...languages.all, ...(LANGUAGE_ALSO[item.n] || [])]);
                for (const name of ['francouzština', 'angličtina', 'španělština', 'portugalština', 'arabština']) {
                    if (item.n === 'Rovníková Guinea' && name !== 'španělština') continue;
                    if (blocked.has(name) ? !languages.plain.includes(name) : false) continue;
                    add('jazyk', `Úředním jazykem je ${name}`, languages.plain.includes(name));
                }
            }
            return list;
        };
        const statementQuestion = (ctx, used) => {
            const { item, rng } = ctx;
            if (ctx.kraje || isPart(item)) return null;
            const list = statements(ctx, item);
            const keyOf = (row) => namePlain(`${item.n} ${row.text}`);
            // Rozloha a počet obyvatel až po zajímavějších tvrzeních (jinak je to pořád „Je větší než Česko“)
            const plain = (row) => (row.topic === 'rozloha' || row.topic === 'lide' ? 1 : 0);
            const yes = shuffle(list.filter(row => row.ok && !used.has(keyOf(row))), rng).sort((a, b) => plain(a) - plain(b));
            for (const correct of yes) {
                const wrong = [];
                for (const row of shuffle(list.filter(other => !other.ok && other.topic !== correct.topic), rng)) if (!wrong.some(other => other.topic === row.topic)) wrong.push(row);
                if (wrong.length < 3) continue;
                return make('tvrzeni', 'geo', (rng() < 0.5 ? `Co z toho platí ${about(ctx.forms)}?` : `Která věta ${about(ctx.forms)} je pravdivá?`), correct.text, wrong.map(row => row.text), ctx, { answerItem: `${item.n} ${correct.text}` });
            }
            return null;
        };
        const neighbourCountQuestion = (ctx) => {
            const { item, rng, level } = ctx;
            const count = ctx.kraje || isPart(item) ? null : neighbourCount(ctx, item.id);
            if (!count) return null;
            const step = level <= 1 ? 2 : 1;
            const lowest = Math.max(0, 3 - Math.floor((count - 1) / step));
            const at = 3 - lowest === 0 ? 0 : Math.floor(rng() * (4 - lowest));
            const from = count - step * at;
            const choices = [0, 1, 2, 3].map(i => ({ label: String(from + step * i), correct: i === at }));
            return { kind: 'number', form: 'sousede', family: 'sousede', domain: 'geo', prompt: `S kolika státy sousedí ${item.n}?`, choices, topic: 'zemepis', answerItem: `${item.n} počet sousedů` };
        };

        // --- Moře, symbol na vlajce, dřívější název, nadvláda (tabulky z data/dobyvani-otazky.json) ---
        const seaQuestion = (ctx) => {
            const { item, rng } = ctx;
            const seas = (factsOf(ctx).extra.more || {})[item.id];
            if (!Array.isArray(seas) || !seas.length) return null;
            const [correct] = seas;
            const pool = [];
            const rows = Object.entries(factsOf(ctx).extra.more || {}).filter(([q]) => h.indexMap(ctx.data).byId.has(q)).map(([, list]) => list[0]);
            const common = ['Atlantský oceán', 'Indický oceán', 'Tichý oceán', 'Středozemní moře', 'Černé moře', 'Baltské moře', 'Rudé moře', 'Severní ledový oceán'];
            for (const sea of [...shuffle([...new Set(rows)], rng), ...shuffle(common, rng)]) if (!seas.some(other => seaClash(other, sea)) && !pool.some(other => seaClash(other, sea))) pool.push(sea);
            return make('more', 'geo', `Které moře nebo oceán omývá ${landOf(ctx).accusative}?`, correct, pool, ctx, { answerItem: `moře ${correct}` });
        };
        // Tabulka údajů: jeden údaj na území, nesprávné možnosti údaje jiných území (napřed ze stejné mapy)
        const tableQuestion = (ctx, table, form, domain, ask, more = {}) => {
            const { item, rng, data } = ctx;
            const rows = factsOf(ctx).extra[table] || {};
            const mine = rows[item.id];
            if (!mine) return null;
            const [correct, ...also] = Array.isArray(mine) ? mine : [mine];
            const around = h.nearbyTerritories(data, item.id).map(other => rows[other.id]).filter(Boolean).map(row => (Array.isArray(row) ? row[0] : row));
            const rest = Object.values(rows).map(row => (Array.isArray(row) ? row[0] : row));
            const pool = [];
            const blocked = new Set([correct, ...also].map(namePlain));
            for (const label of [...shuffle(around.slice(0, 16), rng), ...shuffle(rest, rng)]) {
                if (blocked.has(namePlain(label)) || pool.includes(label) || h.stemHit(label, correct) || h.hitsAny(label, h.territoryNames(item))) continue;
                pool.push(label);
            }
            return make(form, domain, ask, correct, pool, ctx, { ...more, answerItem: `${form} ${item.n}` });
        };
        const symbolQuestion = (ctx) => tableQuestion(ctx, 'symbol', 'symbol', 'geo', `Co je na vlajce ${ctx.forms.of}?`, { topic: 'vlajky' });
        const formerQuestion = (ctx) => tableQuestion(ctx, 'byvaly', 'byvaly', 'history', `Jak se dřív ${ctx.item.g === 'p' ? 'jmenovaly' : ctx.item.g === 'f' ? 'jmenovala' : ctx.item.g === 'm' ? 'jmenoval' : 'jmenovalo'} ${ctx.item.n}?`, { topic: 'historie' });
        const rulerQuestion = (ctx) => {
            const { item, rng } = ctx;
            const mine = (factsOf(ctx).extra.nadvlada || {})[item.id];
            if (!mine) return null;
            const [correct, ...also] = mine;
            const pool = shuffle(['Francie', 'Spojené království', 'Portugalsko', 'Španělsko', 'Nizozemsko', 'Belgie', 'Itálie', 'Německo', 'Rusko'], rng).filter(name => name !== correct && !also.includes(name));
            return make('nadvlada', 'history', (rng() < 0.5 ? `Která země ovládala ${landOf(ctx).accusative} před vyhlášením nezávislosti?` : `Která země vládla ${ctx.forms.in} před vyhlášením nezávislosti?`), correct, pool, ctx, { topic: 'historie', answerItem: `nadvláda ${item.n}` });
        };
        const factsQuestion = (ctx, used) => {
            const rows = (factsOf(ctx).extra.fakta || {})[ctx.item.id] || [];
            for (const row of shuffle(rows.filter(entry => (entry.u || 0) <= ctx.level + 1), ctx.rng)) {
                if (used.has(namePlain(row.q))) continue;
                return make('fakta', row.o || 'life', row.q, row.a, shuffle(row.w, ctx.rng), ctx, { family: 'fakta', topic: row.t || 'zemepis', answerItem: row.q });
            }
            return null;
        };

        // --- Věci z území: jídlo, tance, značky, seriály, závody, památky ---
        const thingsOf = (ctx, kind) => { const list = (factsOf(ctx).extra.veci || {})[kind]; return Array.isArray(list) ? list : []; };
        const thingOk = (ctx, row) => (ctx.level <= 1 ? row[2] === 1 : true);
        const nameFine = (ctx, label) => !h.revealsTerritory(label, ctx.item, ctx.pools);
        const thingQuestion = (ctx, used) => {
            const { item, rng, level } = ctx;
            for (const kind of shuffle(Object.keys(THINGS), rng)) {
                const all = thingsOf(ctx, kind);
                const mine = all.filter(row => row[1] === item.id && !used.has(namePlain(row[0])) && nameFine(ctx, row[0]));
                if (!mine.length) continue;
                const known = mine.filter(row => row[2] === 1);
                const row = pickOne(level <= 1 && known.length ? known : mine, rng);
                const wrong = [];
                const taken = new Set([item.id]);
                // Památky napřed z okolí, jinak je Asie mezi Evropou poznat podle jména
                const around = kind === 'unesco' ? h.nearbyTerritories(ctx.data, item.id).map(at => at.id) : null;
                const from = (ids) => shuffle(all.filter(entry => ids.includes(entry[1])), rng);
                const close = around ? [...from(around.slice(0, 10)), ...from(around.slice(10))] : [];
                for (const other of [...close, ...shuffle(all.filter(entry => entry[2] === 1), rng), ...shuffle(all.filter(entry => entry[2] !== 1), rng)]) {
                    if (taken.has(other[1]) || (other[3] || []).includes(item.id) || !nameFine(ctx, other[0]) || h.clash(other[0], row[0])) continue;
                    taken.add(other[1]);
                    wrong.push(other[0]);
                    if (wrong.length === 3) break;
                }
                if (wrong.length < 3) continue;
                return make('veci', THINGS[kind].domain, THINGS[kind].ask(landOf(ctx)), row[0], wrong, ctx, { family: `vec-${kind}`, topic: THINGS[kind].topic });
            }
            return null;
        };
        const strangerThingQuestion = (ctx, used) => {
            const { item, rng } = ctx;
            for (const kind of shuffle(Object.keys(THINGS).filter(id => THINGS[id].not), rng)) {
                const all = thingsOf(ctx, kind);
                const mine = shuffle(all.filter(row => row[1] === item.id && thingOk(ctx, row) && nameFine(ctx, row[0])), rng).slice(0, 3);
                if (mine.length < 3) continue;
                const other = shuffle(all.filter(row => row[1] !== item.id && !(row[3] || []).includes(item.id) && row[2] === 1 && nameFine(ctx, row[0]) && !used.has(namePlain(row[0])) && !mine.some(own => h.clash(own[0], row[0]))), rng)[0];
                if (!other) continue;
                return make('cizivec', THINGS[kind].domain, THINGS[kind].not(landOf(ctx)), other[0], mine.map(row => row[0]), ctx, { family: `cizi-${kind}`, topic: THINGS[kind].topic });
            }
            return null;
        };

        // --- Zeměpis území ---
        const mouthOf = (entry) => {
            const raw = ((src(entry) || {}).f || {}).mouth;
            if (!raw || MOUTH_SKIP.has(raw) || RIVER_SKIP.has(entry.label) || /[()]/.test(MOUTH[raw] || raw)) return null;
            return MOUTH[raw] || raw;
        };
        const isSea = (name) => /moře|oceán|záliv|průliv|Baltské/i.test(name);
        const mouthQuestion = (ctx, used) => {
            if (ctx.kraje) return null;
            const { rng } = ctx;
            const rivers = (ctx.pools.families.get('river') || { entries: [] }).entries;
            for (const entry of shuffle(h.levelWindow(wide(ctx, 'river').filter(row => mouthOf(row) && !used.has(row.key)), ctx.level), rng)) {
                const mouth = mouthOf(entry);
                const sea = isSea(mouth);
                const pool = [];
                if (sea) {
                    for (const other of shuffle([...new Set(rivers.map(mouthOf).filter(name => name && isSea(name) && (SEA_GROUP[name] || KNOWN_SEAS.has(name))))], rng)) if (!seaClash(other, mouth) && !pool.some(name => seaClash(name, other))) pool.push(cap(other));
                    for (const other of shuffle(['Středozemní moře', 'Černé moře', 'Atlantský oceán', 'Indický oceán', 'Tichý oceán', 'Severní ledový oceán'], rng)) if (!seaClash(other, mouth) && !pool.some(name => seaClash(name, other))) pool.push(other);
                } else {
                    // Řeky ze stejného území nebo z okolí, ne ta sama ani řeka, do které se vlévá až dál
                    const chain = new Set([namePlain(entry.label), namePlain(mouth)]);
                    const next = rivers.find(row => row.key === namePlain(mouth));
                    if (next && mouthOf(next)) chain.add(namePlain(mouthOf(next)));
                    if (!next) continue;
                    for (const other of [...shuffle(wide(ctx, 'river'), rng), ...shuffle(rivers.filter(row => row.known), rng)]) if (!chain.has(other.key) && !pool.includes(other.label)) pool.push(other.label);
                }
                if (h.clash(mouth, entry.label) || h.stemHit(mouth, entry.label)) continue;
                const question = make('usti', 'geo', sea ? `Kam ústí řeka ${entry.label}?` : `Do které řeky se vlévá ${entry.label}?`, cap(mouth), pool, ctx, { family: sea ? 'usti-more' : 'usti-reka', answerItem: entry.label });
                if (question) return question;
            }
            return null;
        };
        // Regiony: jak se části státu říká (2. pád před názvem)
        const REGION_WORD = { Q30: 'státu', Q183: 'spolkové země', Q40: 'spolkové země', Q16: 'provincie', Q38: 'regionu', Q142: 'regionu', Q29: 'autonomního společenství', Q17: 'prefektury', Q36: 'vojvodství', Q39: 'kantonu', Q96: 'státu',
            Q155: 'státu', Q55: 'provincie', Q414: 'provincie', Q28: 'župy', Q218: 'župy', Q224: 'župy', Q33: 'provincie', Q34: 'kraje' };
        const regionCapitalQuestion = (ctx, used) => {
            const word = REGION_WORD[ctx.item.id];
            if (!word) return null;
            const { rng } = ctx;
            const capOf = (entry) => ((src(entry) || {}).f || {}).cap;
            const all = wide(ctx, 'region').filter(entry => capOf(entry) && !/^(?:Severo|Teritori|Yukon|Nunavut)/.test(entry.label));
            const fine = all.filter(entry => !used.has(entry.key) && (ctx.level > 1 || entry.known) && !h.revealsName(entry.label, capOf(entry)) && !h.stemHit(capOf(entry), entry.label) && !h.stemHit(entry.label, capOf(entry)));
            const entry = pickOne(fine, rng);
            if (!entry) return null;
            const wrong = shuffle([...new Set(all.map(capOf))].filter(name => name !== capOf(entry) && !h.stemHit(name, entry.label)), rng);
            return make('centrum', 'geo', `Které město je hlavním městem ${word} ${entry.label}?`, capOf(entry), wrong, ctx, { topic: 'vlajky', answerItem: `hlavní město ${entry.label}` });
        };
        const TOP = [
            ['river', 'len', 'Která z těchto řek je nejdelší?', null], ['mountain', 'elev', 'Která z těchto hor je nejvyšší?', /^(?:hora|sopka|stratovulkán|kopec)$/], ['lake', 'area', 'Které z těchto jezer je největší?', /^jezero$/],
            ['island', 'area', 'Který z těchto ostrovů je největší?', /^ostrov$/], ['venue', 'capacity', 'Na který z těchto stadionů se vejde nejvíc diváků?', /^stadion$/]
        ];
        const topQuestion = (ctx, used) => {
            const { rng, level } = ctx;
            const gap = near(level, [1.35, 1.25, 1.15, 1.1]);
            for (const [family, field, prompt, type] of shuffle(TOP, rng)) {
                if (family === 'river' && ctx.kraje) continue;
                const rows = wide(ctx, family).map(entry => ({ entry, value: ((src(entry) || {}).f || {})[field] })).filter(row => row.value > 0 && (!type || type.test(row.entry.sub || (src(row.entry) || {}).ty || '')));
                if (rows.length < 4) continue;
                const top = level <= 1 ? rows.slice(0, 10) : rows;
                for (let attempt = 0; attempt < 6; attempt++) {
                    const picked = shuffle(top, rng).slice(0, 4).sort((a, b) => b.value - a.value);
                    if (picked[0].value < picked[1].value * (family === 'mountain' ? 1 + (gap - 1) / 3 : gap) || used.has(picked[0].entry.key)) continue;
                    if (picked.some((row, i) => picked.some((other, j) => i < j && h.clash(row.entry.label, other.entry.label)))) continue;
                    return make('nej', family === 'venue' ? 'sport' : 'geo', prompt, picked[0].entry.label, picked.slice(1).map(row => row.entry.label), ctx, { family: `nej-${family}`, topic: picked[0].entry.topic });
                }
            }
            return null;
        };
        const COMPASS = [['nejseverněji', 'la', 1], ['nejjižněji', 'la', -1], ['nejvýchodněji', 'lo', 1], ['nejzápadněji', 'lo', -1]];
        const compassQuestion = (ctx, used) => {
            const { rng, level, item } = ctx;
            const cities = wide(ctx, 'city').map(entry => ({ entry, la: (src(entry) || {}).la, lo: (src(entry) || {}).lo })).filter(row => Number.isFinite(row.la) && Number.isFinite(row.lo) && namePlain(row.entry.label) !== namePlain(item.n));
            const top = level <= 1 ? cities.slice(0, 10) : cities.slice(0, 20);
            if (top.length < 4) return null;
            const spread = Math.max(...top.map(row => row.la)) - Math.min(...top.map(row => row.la));
            const min = Math.max(ctx.kraje ? 0.07 : 0.4, spread * near(level, [0.14, 0.1, 0.07, 0.05]));
            for (let attempt = 0; attempt < 10; attempt++) {
                const [word, axis, sign] = pickOne(COMPASS, rng);
                // Sever a jih u Ruska a USA (Aljaška, Čukotka) jen podle šířky, východ přes datovou hranici ne
                if (axis === 'lo' && (item.id === 'Q159' || item.id === 'Q30')) continue;
                const picked = shuffle(top, rng).slice(0, 4).sort((a, b) => sign * (b[axis] - a[axis]));
                if (Math.abs(picked[0][axis] - picked[1][axis]) < min * (axis === 'lo' ? 1.4 : 1) || used.has(picked[0].entry.key)) continue;
                return make('sever', 'geo', `Které z těchto měst leží ${word}?`, picked[0].entry.label, picked.slice(1).map(row => row.entry.label), ctx, { topic: picked[0].entry.topic });
            }
            return null;
        };
        // Co do území nepatří: tři položky území a jedna z jiného
        const STRANGERS = {
            city: ['geo', (f) => `Které z těchto měst neleží ${f.in}?`], building: ['geo', (f) => `Která z těchto staveb nestojí ${f.in}?`], castle: ['geo', (f) => `Který z těchto hradů a zámků nestojí ${f.in}?`],
            river: ['geo', (f) => `Která z těchto řek neteče ${f.in}?`], mountain: ['geo', (f) => `Která z těchto hor neleží ${f.in}?`], writer: ['culture', (f) => `Kdo z literárního světa nepochází ${f.from}?`],
            musician: ['culture', (f) => `Kdo z hudebního světa nepochází ${f.from}?`], artist: ['culture', (f) => `Kdo z výtvarného umění nepochází ${f.from}?`], actor: ['culture', (f) => `Kdo z filmového světa nepochází ${f.from}?`],
            athlete: ['sport', (f) => `Kdo ze sportovního světa nepochází ${f.from}?`], club: ['sport', (f) => `Který z těchto klubů nesídlí ${f.in}?`], band: ['culture', (f) => `Která z těchto kapel nepochází ${f.from}?`]
        };
        const strangerQuestion = (ctx, used) => {
            const { rng, level, forms } = ctx;
            for (const id of shuffle(Object.keys(STRANGERS), rng)) {
                const type = (entry) => (id === 'mountain' ? /^(?:hora|sopka|stratovulkán|kopec)$/.test(entry.sub || '') : true);
                const pool = own(ctx, id).filter(entry => type(entry) && nameFine(ctx, entry.label));
                if (pool.length < 3) continue;
                const mine = shuffle(level <= 1 ? pool.slice(0, 12) : pool, rng).slice(0, 3);
                if (mine.some((a, i) => mine.some((b, j) => i < j && h.clash(a.label, b.label)))) continue;
                const strangers = h.strangers(ctx, id).filter(entry => type(entry) && !used.has(entry.key) && !mine.some(other => h.clash(other.label, entry.label)));
                const pick = shuffle(strangers.filter(entry => entry.fame < 1), rng).find(entry => h.neutral(ctx, entry));
                if (!pick) continue;
                const [domain, ask] = STRANGERS[id];
                // V krajích rozhoduje rodiště (rodáci), ne původ
                const prompt = ctx.kraje ? ask(forms).replace(/nepochází (?:ze?|z) .*\?$/, `se nenarodil${id === 'band' ? 'a' : ''} ${forms.in}?`) : ask(forms);
                return make('cizi', domain, prompt, pick.label, mine.map(entry => entry.label), ctx, { family: `cizi-${id}`, topic: pick.topic });
            }
            return null;
        };

        // --- Osobnosti ---
        const PEOPLE = ['writer', 'musician', 'artist', 'architect', 'filmmaker', 'actor', 'ruler', 'politician', 'historic', 'physicist', 'astronomer', 'chemist'];
        const AREA_DOMAIN = { politika: 'history', objevy: 'history', veda: 'science', vesmir: 'science', mysleni: 'history', vira: 'history' };
        const jobOf = (text, sx) => { const row = JOBS.find(([words]) => words.test(low(text || ''))); return row ? { label: sx === 'f' ? row[2] : row[1], area: row[3] } : null; };
        // Osobnosti území v pořadí známosti (jen použitelné na úrovni), bez opakování osoby ve víc tématech
        const personsOf = (ctx, families = PEOPLE) => {
            const seen = new Set();
            return families.flatMap(id => own(ctx, id).map(entry => ({ id, entry }))).filter(row => row.entry.q && !seen.has(row.entry.q) && seen.add(row.entry.q)).sort((a, b) => a.entry.fame - b.entry.fame);
        };
        const jobQuestion = (ctx, used) => {
            const { rng } = ctx;
            const people = peopleOf(ctx);
            const rows = personsOf(ctx).filter(row => !used.has(row.entry.key));
            for (const { entry } of shuffle(rows, rng).slice(0, 8)) {
                const person = people.get(entry.q);
                const item = src(entry);
                const job = person && jobOf(item.ty, person.sx);
                if (!job || NO_JOB.has(entry.q)) continue;
                // Básník, který psal hlavně hry nebo prózu (J. K. Tyl), je spisovatel
                if (/^básn/.test(job.label) && /spisovatel|dramatik|dramatič|prozai/i.test(item.d || '')) job.label = person.sx === 'f' ? 'spisovatelka' : 'spisovatel';
                const i = person.sx === 'f' ? 1 : 0;
                const areas = shuffle(Object.keys(JOB_WRONG), rng).filter(area => area !== job.area && !person.areas.has(area) && !(AREA_FROM[area] > person.born));
                if (areas.length < 3) continue;
                const wrong = areas.slice(0, 3).map(area => pickOne(JOB_WRONG[area], rng)[i]);
                const past = person.died > 0 || person.born < 1915;
                return make('kdo', AREA_DOMAIN[job.area] || 'culture', `Kdo ${past ? (i ? 'byla' : 'byl') : 'je'} ${entry.label}?`, job.label, wrong, ctx, { family: `kdo-${job.area}`, topic: entry.topic, answerItem: entry.label });
            }
            return null;
        };
        const disciplineQuestion = (ctx, used) => {
            const { rng } = ctx;
            const rows = own(ctx, 'athlete').filter(entry => !used.has(entry.key) && (src(entry).f || {}).one === 1 && typeof src(entry).f.sport === 'string');
            const entry = pickOne(rows.slice(0, ctx.level <= 1 ? 25 : 80), rng);
            if (!entry) return null;
            const item = src(entry);
            const sport = item.f.sport;
            const close = SPORT_NEAR.find(group => group.includes(sport)) || [];
            const wrong = shuffle(SPORT_COMMON.filter(name => name !== sport && !close.includes(name)), rng);
            const picked = [];
            for (const name of wrong) if (!SPORT_NEAR.some(group => group.includes(name) && picked.some(other => group.includes(other)))) picked.push(name);
            return make('disciplina', 'sport', `Ve kterém sportu se ${item.sx === 'f' ? 'proslavila' : 'proslavil'} ${entry.label}?`, sport, picked, ctx, { topic: 'sport', answerItem: entry.label });
        };
        const ageQuestion = (ctx, used) => {
            const { rng, level } = ctx;
            const people = peopleOf(ctx);
            const rows = personsOf(ctx).map(row => ({ ...row, person: people.get(row.entry.q) })).filter(row => row.person && row.person.died > 0 && row.person.born >= 1200 && !used.has(row.entry.key));
            const row = pickOne(rows.slice(0, level <= 1 ? 30 : 120), rng);
            if (!row) return null;
            const age = row.person.died - row.person.born;
            if (age < 20 || age > 104) return null;
            const step = near(level, [16, 14, 12, 10]);
            const lowest = Math.max(0, 3 - Math.floor((104 - age) / step));
            const highest = Math.min(3, Math.max(0, Math.floor((age - 30) / step)));
            if (lowest > highest) return null;
            const at = lowest + Math.floor(rng() * (highest - lowest + 1));
            const choices = [0, 1, 2, 3].map(i => ({ label: String(age + step * (i - at)), correct: i === at }));
            return { kind: 'number', form: 'dozil', family: `dozil-${row.id}`, domain: h.domainOf(row.id), prompt: `Kolika let se přibližně ${row.person.sx === 'f' ? 'dožila' : 'dožil'} ${row.entry.label}?`, choices, topic: row.entry.topic, answerItem: row.entry.label };
        };

        // --- Díla a jejich autoři ---
        // by = autor v datech, ask = kdo dílo vytvořil, back = co autor vytvořil (podle rodu)
        const single = (name) => typeof name === 'string' && name.length > 2 && !/,|\sa\s|\s&\s/.test(name);
        const WORKS = {
            book: { by: (f) => f.by, q: (f) => f.byq, ask: (n) => `Kdo napsal dílo ${quoted(n)}?`, back: (n, f) => `Které z těchto děl napsal${f ? 'a' : ''} ${n}?` },
            painting: { by: (f) => f.by, q: (f) => f.bq, ask: (n) => `Kdo namaloval obraz ${quoted(n)}?`, back: (n, f) => `Který z těchto obrazů namaloval${f ? 'a' : ''} ${n}?` },
            sculpture: { by: (f) => f.by, q: (f) => f.bq, ask: (n) => `Kdo vytvořil sochu ${quoted(n)}?`, back: (n, f) => `Kterou z těchto soch vytvořil${f ? 'a' : ''} ${n}?` },
            opera: { by: (f) => f.by, q: (f) => f.byq, ask: (n) => `Kdo složil operu ${quoted(n)}?`, back: (n, f) => `Kterou z těchto oper složil${f ? 'a' : ''} ${n}?`, when: (item) => item.ty === 'opera' },
            film: { by: (f) => (Array.isArray(f.dir) && f.dir.length === 1 ? f.dir[0] : null), q: (f) => f.dirq, ask: (n) => `Kdo režíroval film ${quoted(n)}?`, back: (n, f) => `Který z těchto filmů režíroval${f ? 'a' : ''} ${n}?` },
            'music-work': { by: (f) => f.by, q: (f) => f.byq, ask: (n, item) => (item.f.kind === 'album' ? `Kdo vydal album ${quoted(n)}?` : item.f.kind === 'pisen' ? `Kdo stojí za písní ${quoted(n)}?` : `Kdo složil skladbu ${quoted(n)}?`),
                back: (n, f, item) => (item.f.kind === 'album' ? `Které z těchto alb vydal${f ? 'a' : ''} ${n}?` : null), same: (a, b) => a.f.kind === b.f.kind },
            invention: { by: (f) => f.by, q: () => null, ask: (n) => `Čí vynález je ${low(n.charAt(0)) + n.slice(1)}?`, back: null }
        };
        const worksOf = (ctx, id) => {
            const spec = WORKS[id];
            return own(ctx, id).map(entry => { const item = src(entry); return { entry, item, by: spec.by(item.f || {}), byq: spec.q(item.f || {}) }; })
                .filter(row => single(row.by) && (!spec.when || spec.when(row.item)) && quotable(row.entry.label) && !h.revealsName(row.entry.label, row.by) && !h.revealsName(row.by, row.entry.label));
        };
        const workPick = (ctx, used, keyOf) => {
            for (const id of shuffle(Object.keys(WORKS), ctx.rng)) {
                const rows = worksOf(ctx, id);
                if (new Set(rows.map(row => row.by)).size < 4) continue;
                const fresh = rows.filter(row => !used.has(keyOf(row)));
                const window = new Set(h.levelWindow(fresh.map(row => row.entry), ctx.level));
                const picks = shuffle(fresh.filter(row => window.has(row.entry)), ctx.rng).slice(0, 4);
                if (picks.length) return { id, rows, picks };
            }
            return null;
        };
        const authorQuestion = (ctx, used) => {
            const found = workPick(ctx, used, row => row.entry.key);
            if (!found) return null;
            const spec = WORKS[found.id];
            for (const row of found.picks) {
                const pool = [];
                const ranked = found.rows.filter(other => other.by !== row.by && (!spec.same || spec.same(other.item, row.item)));
                for (const other of [...shuffle(ranked.slice(0, ctx.level <= 1 ? 30 : 80), ctx.rng), ...ranked]) if (!pool.includes(other.by) && !h.clash(other.by, row.by)) pool.push(other.by);
                const question = make('autor', found.id === 'invention' ? 'science' : 'culture', spec.ask(row.entry.label, row.item), row.by, pool, ctx, { family: `autor-${found.id}`, topic: row.entry.topic, answerItem: row.entry.label });
                if (question) return question;
            }
            return null;
        };
        const workQuestion = (ctx, used) => {
            const people = peopleOf(ctx);
            const found = workPick(ctx, used, row => row.entry.key);
            if (!found || !WORKS[found.id].back) return null;
            const spec = WORKS[found.id];
            for (const row of found.picks) {
                const author = row.byq && people.get(row.byq);
                if (!author) continue;
                const prompt = spec.back(row.by, author.sx === 'f', row.item);
                if (!prompt) continue;
                const pool = [];
                const others = found.rows.filter(other => other.by !== row.by && (!spec.same || spec.same(other.item, row.item)));
                for (const other of shuffle(others.slice(0, ctx.level <= 1 ? 30 : 80), ctx.rng)) if (!h.clash(other.entry.label, row.entry.label) && !pool.some(name => h.clash(name, other.entry.label))) pool.push(other.entry.label);
                const question = make('dilo', 'culture', prompt, row.entry.label, pool, ctx, { family: `dilo-${found.id}`, topic: row.entry.topic });
                if (question) return question;
            }
            return null;
        };

        // --- Ve kterém městě ---
        const cityNames = (ctx) => {
            const list = (ctx.pools.cities.get(ctx.item.id) || []).map(city => city.label);
            const capital = ctx.item.loc ? null : ctx.pools.capitals.get(ctx.item.id);
            return capital && !list.includes(capital) ? [capital, ...list] : list;
        };
        const PLACED = {
            building: ['geo', (n) => `Ve kterém městě stojí ${n}?`, (f) => f.city],
            club: ['sport', (n) => `Ve kterém městě sídlí klub ${n}?`, (f) => f.city], band: ['culture', (n) => `Ve kterém městě vznikla kapela ${n}?`, (f) => f.city]
        };
        const placeQuestion = (ctx, used) => {
            const { rng, item } = ctx;
            const cities = cityNames(ctx).filter(name => namePlain(name) !== namePlain(item.n));
            if (cities.length < 4) return null;
            const known = new Map(cities.map(name => [namePlain(name), name]));
            const firms = ctx.kraje ? [] : ((factsOf(ctx).extra.sidla || {})[item.id] || []).map(([label, city]) => ({ label, city, key: namePlain(label), firm: true }));
            const kinds = shuffle([...Object.keys(PLACED), ...(firms.length ? ['firma'] : [])], rng);
            for (const id of kinds) {
                // Město stavby je v datech nejbližší město (Karlštejn → Řevnice): stačí jen, když ho potvrdí i popis
                const sure = (entry) => { const { f = {}, d = '' } = src(entry) || {}; const city = PLACED[id][2](f); return Boolean(city) && (id !== 'building' || h.stemHit(d, city)); };
                const rows = id === 'firma' ? firms : h.levelWindow(own(ctx, id).filter(sure), Math.max(1, ctx.level)).map(entry => ({ label: entry.label, key: entry.key, topic: entry.topic, city: PLACED[id][2](src(entry).f) }));
                for (const row of shuffle(rows, rng).slice(0, 10)) {
                    const city = known.get(namePlain(row.city));
                    if (!city || used.has(row.key) || h.hitsAny(row.label, [city]) || h.revealsCapital(row.label, city)) continue;
                    // Jiné město území v názvu mate (Letiště Paříž-Beauvais)
                    const wrong = shuffle(cities.slice(0, ctx.level <= 1 ? 8 : 16), rng).filter(name => name !== city && !h.hitsAny(row.label, [name]));
                    const prompt = id === 'firma' ? `Ve kterém městě sídlí ${row.label}?` : PLACED[id][1](row.label);
                    const question = make('mesto', id === 'firma' ? 'science' : PLACED[id][0], prompt, city, wrong, ctx, { family: `mesto-${id}`, topic: row.topic || 'technika', answerItem: row.label });
                    if (question) return question;
                }
            }
            return null;
        };

        // --- Co bylo dřív ---
        const ORDER = {
            udalost: { domain: 'history', families: ['event', 'battle'], field: 'year', ask: 'Co z toho se stalo jako první?' },
            film: { domain: 'culture', families: ['film'], field: 'year', ask: 'Který z těchto filmů je nejstarší?' },
            kniha: { domain: 'culture', families: ['book'], field: 'year', ask: 'Které z těchto děl vzniklo nejdřív?' },
            osoba: { domain: 'history', families: ['writer', 'musician', 'artist', 'ruler', 'politician', 'historic', 'physicist', 'architect'], field: 'born', ask: 'Kdo z nich se narodil nejdřív?' },
            kapela: { domain: 'culture', families: ['band'], field: 'from', ask: 'Která z těchto kapel vznikla jako první?' }
        };
        const orderQuestion = (ctx, used) => {
            const { rng, level } = ctx;
            for (const kind of shuffle(Object.keys(ORDER), rng)) {
                const spec = ORDER[kind];
                const rows = spec.families.flatMap(id => own(ctx, id)).map(entry => ({ entry, year: ((src(entry) || {}).f || {})[spec.field] })).filter(row => Number.isInteger(row.year) && !/\d{3}/.test(row.entry.label));
                const unique = [...new Map(rows.map(row => [row.entry.key, row])).values()];
                if (unique.length < 4) continue;
                const top = level <= 1 ? unique.sort((a, b) => a.entry.fame - b.entry.fame).slice(0, 24) : unique;
                const gap = near(level, kind === 'osoba' || kind === 'udalost' ? [60, 40, 25, 12] : [15, 10, 6, 4]);
                for (let attempt = 0; attempt < 8; attempt++) {
                    const picked = shuffle(top, rng).slice(0, 4).sort((a, b) => a.year - b.year);
                    if (picked[1].year - picked[0].year < gap || used.has(picked[0].entry.key)) continue;
                    return make('poradi', spec.domain, spec.ask, picked[0].entry.label, picked.slice(1).map(row => row.entry.label), ctx, { family: `poradi-${kind}`, topic: picked[0].entry.topic });
                }
            }
            return null;
        };

        const BUILD = {
            mena: currencyQuestion, jazyk: languageQuestion, veci: thingQuestion, cizivec: strangerThingQuestion, fakta: factsQuestion, tvrzeni: statementQuestion, sousede: neighbourCountQuestion, more: seaQuestion,
            symbol: symbolQuestion, usti: mouthQuestion, centrum: regionCapitalQuestion, nej: topQuestion, sever: compassQuestion, cizi: strangerQuestion, byvaly: formerQuestion, nadvlada: rulerQuestion, poradi: orderQuestion,
            kdo: jobQuestion, disciplina: disciplineQuestion, autor: authorQuestion, dilo: workQuestion, mesto: placeQuestion, dozil: ageQuestion
        };
        // Jen státy: měna, jazyk a tabulky států v krajích nejsou (fakta a rodáci ano)
        const STATES_ONLY = new Set(['mena', 'jazyk', 'veci', 'cizivec', 'tvrzeni', 'sousede', 'more', 'symbol', 'usti', 'centrum', 'byvaly', 'nadvlada']);
        const nothing = new Set();
        return FORM_LIST.map(([id, domain, w]) => ({
            id, domain, w, group: 'kviz', build: (ctx, used) => BUILD[id](ctx, used || nothing),
            // Druh jde pro území, když ho aspoň na jeden ze tří pokusů složí (zkouška s vlastní náhodou, ať nemění pořadí losování;
            // pamatuje se pro mapu, území a úroveň)
            ready: (ctx) => {
                if (ctx.kraje && STATES_ONLY.has(id)) return false;
                const { ready } = factsOf(ctx);
                const key = `${id}|${ctx.item.id}|${ctx.level}`;
                if (!ready.has(key)) { const probe = { ...ctx, rng: h.seeded(key) }; ready.set(key, [0, 1, 2].some(() => Boolean(BUILD[id](probe, nothing)))); }
                return ready.get(key);
            }
        }));
    };

    return { WITH, FROM_IN, LANDLOCKED, FORM_IDS, FORM_LIST, THINGS, SEA_GROUP, krajFromText, seaClash, unitOf, create };
});
