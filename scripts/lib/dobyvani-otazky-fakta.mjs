// Ručně psané údaje pro otázky Dobývání (scripts/build-dobyvani-otazky.mjs → data/dobyvani-otazky.json).
// Věci (VECI) jsou výběr z dat aplikace (Jídlo, Hudba, Film, Sport, Technika); „~“ = méně známé, [stát] = pochází i odtud,
// takže u toho státu nikdy není nesprávnou možností. Údaje mimo data aplikace mají zdroje: u faktů v posledním sloupci, u tabulek
// v komentáři. Nový fakt se přidává jen se dvěma zdroji. Zdroje ověřené 29. 12. 2026.

export const VECI = {
    jidlo: `Itálie: Pizza, Lasagne, Pesto, Rizoto, Polenta, Bruschetta, Carpaccio, Tortellini, Calzone, Caprese, Arancini~, Ossobuco~, Saltimbocca~
Francie: Ratatouille, Quiche, Bouillabaisse~, Croque monsieur~
Španělsko: Paella, Gazpacho, Tortilla de patatas~
Maďarsko: Langoš, Kuře na paprice, Gulášová polévka, Lečo, Paprikáš~
Řecko: Musaka, Tzatziki, Gyros, Suvlaki~[Kypr]
Japonsko: Suši, Sašimi~, Onigiri~, Okonomijaki~
Mexiko: Taco, Guacamole, Burrito, Nachos, Quesadilla, Enchilada~
Indie: Kuře tandúrí~, Vindaloo~
Indonésie: Rendang~[Malajsie], Gado-gado~, Nasi goreng~[Malajsie]
Jižní Korea: Kimčchi[Severní Korea], Pibimbap~[Severní Korea], Kimbap~[Severní Korea]
Čína: Jarní závitky[Vietnam], Wonton~
Vietnam: Phở
Peru: Ceviche~[Ekvádor, Chile, Mexiko, Kolumbie]
Polsko: Bigos[Litva, Bělorusko]
Slovensko: Brynzové halušky, Kapustnica~
Švýcarsko: Fondue, Raclette[Francie], Rösti~
Gruzie: Chačapuri
Ukrajina: Boršč[Rusko, Polsko, Bělorusko, Litva]
Česko: Svíčková na smetaně, Kulajda, Smažený sýr, Utopenec
Spojené království: Fish and chips, Haggis~
Maroko: Tažín~[Alžírsko, Tunisko, Libye]
Srbsko: Pljeskavica~[Bosna a Hercegovina, Chorvatsko, Černá Hora]
Bosna a Hercegovina: Čevabčiči[Srbsko, Chorvatsko, Černá Hora, Slovinsko, Severní Makedonie]
Spojené státy americké: Hamburger[Německo], Hot dog[Německo], Kuřecí nugeta
Libanon: Tabouleh~[Sýrie]
Rusko: Šči~, Okroška~
Brazílie: Feijoada~[Portugalsko]
Etiopie: Indžera~[Eritrea]`,
    sladkost: `Francie: Croissant[Rakousko], Bageta, Éclair, Crème brûlée, Makronky
Itálie: Tiramisu, Panna cotta, Panettone, Focaccia, Cannolo, Ciabatta
Rakousko: Sacherův dort, Císařský trhanec, Kremrole, Punčový řez
Maďarsko: Dobošův dort
Německo: Preclík, Schwarzwaldský dort, Štóla
Spojené státy americké: Brownie, Cupcake, Marshmallow, Banánový split~
Portugalsko: Pastel de nata~
Španělsko: Churro[Portugalsko]
Turecko: Baklava[Řecko, Sýrie, Libanon, Írán, Irák, Ázerbájdžán, Arménie, Albánie, Bosna a Hercegovina, Srbsko, Severní Makedonie, Bulharsko], Lokum[Řecko, Sýrie, Libanon, Írán, Irák, Kypr, Bosna a Hercegovina, Bulharsko]
Švédsko: Skořicový šnek[Dánsko, Norsko, Finsko]
Česko: Karlovarské oplatky, Frgál~, Vánočka[Slovensko], Žemlovka[Slovensko]
Nizozemsko: Karamelová vafle~
Japonsko: Mochi~`,
    syr: `Francie: Camembert, Brie, Roquefort, Comté~, Reblochon~, Mimolette~, Morbier~
Itálie: Mozzarella, Parmezán, Ricotta, Gorgonzola, Mascarpone, Pecorino, Burrata
Švýcarsko: Ementál, Gruyère, Appenzeller~
Nizozemsko: Gouda, Eidam, Maasdam
Řecko: Feta[Bulharsko, Severní Makedonie, Albánie, Turecko, Kypr]
Kypr: Halloumi
Spojené království: Čedar
Slovensko: Parenica, Korbáčik, Oštiepok[Polsko, Česko]
Česko: Olomoucké tvarůžky, Niva[Slovensko]
Dánsko: Esrom~
Norsko: Brunost~[Švédsko]
Gruzie: Sulguni~
Indie: Panýr[Pákistán, Bangladéš, Nepál, Írán, Afghánistán]
Bosna a Hercegovina: Livaňský sýr~
Finsko: Leipäjuusto~[Švédsko]`,
    napoj: `Itálie: Cappuccino, Espresso, Prosecco, Grappa[Švýcarsko], Limoncello, Amaretto, Negroni~
Francie: Šampaňské, Koňak, Calvados, Armaňak~, Pastis~
Portugalsko: Portské víno, Madeira~
Řecko: Ouzo[Kypr], Frappé, Tsipouro~
Kuba: Mojito, Daiquiri
Mexiko: Tequila, Mezcal~
Brazílie: Caipirinha~, Cachaça~
Japonsko: Sake, Senča~
Turecko: Raki~[Řecko, Albánie, Severní Makedonie], Boza~[Bulharsko, Albánie, Severní Makedonie, Bosna a Hercegovina, Rumunsko]
Peru: Pisco~[Chile]
Česko: Becherovka
Slovensko: Borovička[Česko]
Spojené království: Earl Grey
Spojené státy americké: Bourbon, Cosmopolitan, Kola
Uruguay: Maté[Argentina, Paraguay, Brazílie, Chile, Bolívie]
Paraguay: Maté[Argentina, Uruguay, Brazílie, Chile, Bolívie]
Argentina: Maté[Uruguay, Paraguay, Brazílie, Chile, Bolívie]
Indie: Lasí[Pákistán, Bangladéš, Nepál], Masala chai[Pákistán, Bangladéš, Nepál], Darjeeling~
Tchaj-wan: Boba čaj
Indonésie: Kopi Luwak~
Jihoafrická republika: Rooibos, Pinotage~
Čína: Pchu-er~, Paj-ťiou~
Jižní Korea: Sodžu~[Severní Korea]
Belgie: Lambik~
Maďarsko: Pálenka~`,
    tanec: `Argentina: Tango[Uruguay]
Brazílie: Samba, Lambada, Capoeira
Kuba: Cha-cha, Mambo~, Rumba
Maďarsko: Čardáš[Slovensko]
Česko: Polka, Česká beseda, Slovácký verbuňk
Polsko: Mazurka, Polonéza
Rakousko: Valčík[Německo]
Francie: Kankán, Menuet
Itálie: Tarantela
Španělsko: Flamenco, Paso doble[Francie]
Řecko: Sirtaki
Spojené státy americké: Step[Spojené království, Irsko], Twist, Charleston, Foxtrot
Spojené království: Quickstep[Spojené státy americké], Slowfox[Spojené státy americké]
Ukrajina: Hopak~
Srí Lanka: Kandyjský tanec~
Angola: Kizomba~
Dominikánská republika: Merengue~[Haiti], Bachata~`,
    serial: `Spojené království: Teletubbies, Sherlock, Mr. Bean, Prasátko Peppa, Černé zrcadlo, Ovečka Shaun, Panství Downton, Gangy z Birminghamu
Spojené státy americké: Simpsonovi, Přátelé, Hra o trůny[Spojené království], Perníkový táta, Stranger Things, Teorie velkého třesku
Jižní Korea: Hra na oliheň
Španělsko: Papírový dům
Rusko: Máša a medvěd
Kanada: Tlapková patrola
Francie: Kouzelná Beruška a Černý kocour, Oggy a švábi
Česko: Comeback, Ulice, Arabela, Chalupáři, Nemocnice na kraji města
Itálie: Winx Club[Spojené státy americké]`,
    hra: `Japonsko: Pac-Man, Super Mario Bros., Sonic the Hedgehog, Elden Ring, Space Invaders, Final Fantasy VII~
Polsko: Zaklínač 3: Divoký hon, Cyberpunk 2077
Švédsko: Minecraft, It Takes Two~, Stellaris~, Europa Universalis IV~
Česko: Kingdom Come: Deliverance, Machinarium, Beat Saber, Euro Truck Simulator 2, Factorio, Samorost~
Finsko: Clash Royale, Brawl Stars, Clash of Clans~, Alan Wake~
Spojené království: Grand Theft Auto V, No Man's Sky~, RuneScape~, Lemmings~
Spojené státy americké: The Sims, Fortnite[Polsko], World of Warcraft, Half-Life, Doom, Roblox, League of Legends
Rusko: Tetris, Escape from Tarkov~
Ukrajina: Metro 2033~
Francie: Life Is Strange~
Kanada: Far Cry 3~, Assassin's Creed~, Mass Effect~, Cuphead~
Jižní Korea: PUBG: Battlegrounds, Metin2~
Čína: Genshin Impact~
Bělorusko: World of Tanks
Německo: Travian, Gothic~, Crysis~
Dánsko: Subway Surfers~
Nizozemsko: Horizon Zero Dawn~
Belgie: Baldur's Gate 3~`,
    auto: `Itálie: Ferrari, Lamborghini, Fiat, Alfa Romeo, Maserati, Lancia~
Německo: BMW, Mercedes-Benz, Audi, Porsche, Volkswagen, Opel
Francie: Renault, Peugeot, Citroën, Alpine~
Japonsko: Toyota, Nissan, Mazda, Honda, Subaru, Suzuki
Jižní Korea: Hyundai, Kia
Spojené království: Jaguar, Bentley, Aston Martin, Land Rover, Lotus~
Švédsko: Volvo, Saab~, Koenigsegg~
Rumunsko: Dacia
Rusko: Lada, GAZ~, UAZ~
Spojené státy americké: Ford, Tesla, Jeep, Cadillac, Chevrolet, Dodge~
Česko: Škoda, Tatra
Srbsko: Zastava~
Chorvatsko: Rimac~
Čína: BYD~, NIO~
Španělsko: SEAT`,
    firma: `Finsko: Nokia
Jižní Korea: Samsung, LG~
Japonsko: Sony, Nintendo, Canon~, Toshiba~, Panasonic~, Casio~
Nizozemsko: Philips
Čína: Lenovo, Xiaomi, Huawei~
Německo: Bosch, Miele~, Stihl~
Švédsko: Ericsson~, Electrolux~, Husqvarna~
Tchaj-wan: ASUS~, Acer~
Švýcarsko: ABB~[Švédsko], Logitech~
Brazílie: Embraer~
Kanada: Bombardier~
Česko: Zetor, Jablotron~
Slovensko: ESET~
Spojené státy americké: Apple, Google, Microsoft, Intel, IBM, Kodak
Itálie: Iveco, Olivetti~
Francie: Alstom~
Rusko: Yandex~`,
    zavod: `Francie: 24 hodin Le Mans
Itálie: Mille Miglia~
Spojené království: Wimbledon, FA Cup, Velká národní~, The Boat Race~
Švýcarsko: Spenglerův pohár
Belgie: Lutych-Bastogne-Lutych~, Kolem Flander~
Švédsko: Vasův běh~
Spojené státy americké: 500 mil Indianapolis, Super Bowl, NASCAR, X Games~
Česko: Velká pardubická, Zlatá přilba~, Jizerská padesátka~`
};

// Hlavní moře státu (první), další moře a oceány (nikdy nesprávná možnost). Mapa.
export const MORE = `Island: Atlantský oceán, Severní ledový oceán, Norské moře, Grónské moře
Norsko: Norské moře, Severní moře, Barentsovo moře, Severní ledový oceán, Atlantský oceán
Švédsko: Baltské moře, Severní moře
Finsko: Baltské moře
Estonsko: Baltské moře
Lotyšsko: Baltské moře
Litva: Baltské moře
Polsko: Baltské moře
Německo: Baltské moře, Severní moře
Dánsko: Severní moře, Baltské moře
Nizozemsko: Severní moře
Belgie: Severní moře
Irsko: Atlantský oceán, Irské moře, Keltské moře
Portugalsko: Atlantský oceán
Itálie: Středozemní moře, Jaderské moře, Jónské moře, Tyrhénské moře, Ligurské moře
Slovinsko: Jaderské moře, Středozemní moře
Chorvatsko: Jaderské moře, Středozemní moře
Bosna a Hercegovina: Jaderské moře, Středozemní moře
Černá Hora: Jaderské moře, Středozemní moře
Albánie: Jaderské moře, Jónské moře, Středozemní moře
Řecko: Egejské moře, Jónské moře, Středozemní moře
Kypr: Středozemní moře
Bulharsko: Černé moře
Rumunsko: Černé moře
Ukrajina: Černé moře, Azovské moře
Gruzie: Černé moře
Libanon: Středozemní moře
Sýrie: Středozemní moře
Izrael: Středozemní moře, Rudé moře
Jordánsko: Rudé moře, Indický oceán
Alžírsko: Středozemní moře
Tunisko: Středozemní moře
Libye: Středozemní moře
Mauritánie: Atlantský oceán
Senegal: Atlantský oceán
Gambie: Atlantský oceán
Guinea-Bissau: Atlantský oceán
Guinea: Atlantský oceán
Sierra Leone: Atlantský oceán
Libérie: Atlantský oceán
Pobřeží slonoviny: Guinejský záliv, Atlantský oceán
Ghana: Guinejský záliv, Atlantský oceán
Togo: Guinejský záliv, Atlantský oceán
Benin: Guinejský záliv, Atlantský oceán
Nigérie: Guinejský záliv, Atlantský oceán
Kamerun: Guinejský záliv, Atlantský oceán
Gabon: Atlantský oceán, Guinejský záliv
Konžská republika: Atlantský oceán
Konžská demokratická republika: Atlantský oceán
Angola: Atlantský oceán
Namibie: Atlantský oceán
Mosambik: Indický oceán
Madagaskar: Indický oceán
Tanzanie: Indický oceán
Keňa: Indický oceán
Somálsko: Indický oceán, Adenský záliv
Eritrea: Rudé moře, Indický oceán
Súdán: Rudé moře, Indický oceán
Kuvajt: Perský záliv, Indický oceán
Irák: Perský záliv, Indický oceán
Katar: Perský záliv, Indický oceán
Spojené arabské emiráty: Perský záliv, Ománský záliv, Indický oceán
Pákistán: Arabské moře, Indický oceán, Ománský záliv
Bangladéš: Bengálský záliv, Indický oceán
Srí Lanka: Indický oceán, Bengálský záliv
Myanmar: Andamanské moře, Bengálský záliv, Indický oceán
Kambodža: Thajský záliv, Jihočínské moře, Tichý oceán
Vietnam: Jihočínské moře, Tichý oceán, Thajský záliv, Tonkinský záliv
Brunej: Jihočínské moře, Tichý oceán
Filipíny: Tichý oceán, Jihočínské moře, Filipínské moře
Kuba: Karibské moře, Mexický záliv, Atlantský oceán
Jamajka: Karibské moře, Atlantský oceán
Haiti: Karibské moře, Atlantský oceán
Dominikánská republika: Karibské moře, Atlantský oceán
Portoriko: Karibské moře, Atlantský oceán
Bahamy: Atlantský oceán, Karibské moře
Belize: Karibské moře, Atlantský oceán
Salvador: Tichý oceán
Venezuela: Karibské moře, Atlantský oceán
Guyana: Atlantský oceán
Surinam: Atlantský oceán
Francouzská Guyana: Atlantský oceán
Brazílie: Atlantský oceán
Uruguay: Atlantský oceán
Ekvádor: Tichý oceán
Peru: Tichý oceán
Chile: Tichý oceán`;

// Co je na vlajce. Zdroje: popisy vlajek CIA World Factbook a obrázky vlajek v aplikaci (data/vlajky.json).
export const SYMBOL = `Libanon: Cedr
Kanada: Javorový list
Kypr: Obrys země a olivové ratolesti
Albánie: Dvouhlavý orel
Mexiko: Orel s hadem na kaktusu
Uganda: Jeřáb
Keňa: Štít a oštěpy
Mosambik: Samopal a motyka
Lesotho: Slaměný klobouk
Bhútán: Drak
Srí Lanka: Lev s mečem
Kambodža: Chrám
Zimbabwe: Kamenný pták a hvězda
Kazachstán: Slunce a letící orel
Mongolsko: Znak sojombo
Jižní Korea: Jin a jang
Izrael: Davidova hvězda
Angola: Ozubené kolo a mačeta
Brazílie: Hvězdná obloha
Guatemala: Kvesal
Belize: Dva muži pod stromem
Haiti: Palma a děla
Indie: Kolo s 24 paprsky
Omán: Dýka a dva meče
Saúdská Arábie: Nápis a meč
Slovinsko: Hora se třemi vrcholy
Slovensko: Dvojitý kříž
Chorvatsko: Šachovnice
Severní Makedonie: Slunce
Turkmenistán: Vzory koberců
Tádžikistán: Koruna a hvězdy
Malawi: Vycházející slunce
Eritrea: Olivová ratolest
Ghana: Černá hvězda
Argentina: Slunce s tváří
Uruguay: Slunce s tváří
Rovníková Guinea: Strom a hvězdy
Kyrgyzstán: Slunce a střecha jurty
Svazijsko: Štít a kopí`;

// Dřívější název. Zdroje: CIA World Factbook (former names), gktoday.in, jetpunk.com (Country name changes), gov.uk (HMG name changes).
export const BYVALY = `Burkina Faso: Horní Volta
Benin: Dahome
Ghana: Zlaté pobřeží
Botswana: Bečuánsko
Lesotho: Basutsko
Malawi: Ňasko
Zambie: Severní Rhodesie
Zimbabwe: Rhodesie, Jižní Rhodesie
Konžská demokratická republika: Zair, Belgické Kongo
Etiopie: Habeš
Srí Lanka: Cejlon
Myanmar: Barma
Thajsko: Siam
Írán: Persie
Mali: Francouzský Súdán
Namibie: Jihozápadní Afrika
Středoafrická republika: Ubangi-Šari
Bangladéš: Východní Pákistán
Kambodža: Kampučia
Tchaj-wan: Formosa
Belize: Britský Honduras
Indonésie: Nizozemská východní Indie`;

// Která evropská země ovládala stát těsně před nezávislostí (první), další mocnosti v dějinách (nikdy nesprávná možnost).
// Zdroje: CIA World Factbook (independence), worldatlas.com (former British colonies), cvce.eu, ebsco.com (Africa's year of independence).
export const NADVLADA = `Mali: Francie
Niger: Francie
Benin: Francie, Portugalsko
Čad: Francie
Senegal: Francie, Portugalsko, Spojené království, Nizozemsko
Gabon: Francie, Portugalsko
Konžská republika: Francie, Portugalsko
Středoafrická republika: Francie
Burkina Faso: Francie
Pobřeží slonoviny: Francie, Portugalsko
Guinea: Francie, Portugalsko
Mauritánie: Francie, Španělsko, Portugalsko, Nizozemsko
Madagaskar: Francie, Spojené království
Džibutsko: Francie
Alžírsko: Francie, Španělsko
Angola: Portugalsko, Nizozemsko
Mosambik: Portugalsko
Guinea-Bissau: Portugalsko
Rovníková Guinea: Španělsko, Portugalsko
Konžská demokratická republika: Belgie, Portugalsko
Rwanda: Belgie, Německo
Burundi: Belgie, Německo
Libye: Itálie, Francie, Spojené království, Španělsko
Ghana: Spojené království, Portugalsko, Nizozemsko, Německo
Nigérie: Spojené království, Portugalsko
Gambie: Spojené království, Portugalsko, Francie
Sierra Leone: Spojené království, Portugalsko
Keňa: Spojené království, Portugalsko
Uganda: Spojené království
Malawi: Spojené království, Portugalsko
Zambie: Spojené království, Portugalsko
Zimbabwe: Spojené království, Portugalsko
Botswana: Spojené království
Lesotho: Spojené království, Francie
Svazijsko: Spojené království
Indie: Spojené království, Portugalsko, Francie, Nizozemsko
Pákistán: Spojené království, Portugalsko
Srí Lanka: Spojené království, Portugalsko, Nizozemsko
Myanmar: Spojené království
Kuvajt: Spojené království
Katar: Spojené království, Portugalsko
Brunej: Spojené království, Španělsko, Portugalsko
Laos: Francie
Kambodža: Francie
Vietnam: Francie
Indonésie: Nizozemsko, Portugalsko, Spojené království
Východní Timor: Portugalsko, Nizozemsko
Kypr: Spojené království
Belize: Spojené království, Španělsko
Jamajka: Spojené království, Španělsko
Bahamy: Spojené království, Španělsko
Guyana: Spojené království, Nizozemsko, Francie, Španělsko
Trinidad a Tobago: Spojené království, Španělsko, Francie, Nizozemsko
Haiti: Francie, Španělsko
Surinam: Nizozemsko, Spojené království
Brazílie: Portugalsko, Nizozemsko, Francie
Mexiko: Španělsko, Francie
Guatemala: Španělsko
Honduras: Španělsko, Spojené království
Salvador: Španělsko
Kostarika: Španělsko
Argentina: Španělsko, Spojené království
Chile: Španělsko, Nizozemsko
Peru: Španělsko
Bolívie: Španělsko
Paraguay: Španělsko
Venezuela: Španělsko, Německo`;

// Měny, které v tématu Vlajky a měny stát nemají (západoafrický a středoafrický frank), a měny před eurem s více státy
// Grónsko, Portoriko, Francouzská Guyana: norden.org, topuertorico.org, countryreports.org, britannica.com
export const MENY = `Mali: frank
Burkina Faso: frank
Niger: frank
Senegal: frank
Guinea-Bissau: frank
Pobřeží slonoviny: frank
Togo: frank
Benin: frank
Grónsko: koruna
Portoriko: dolar
Francouzská Guyana: euro`;

// Území | otázka | správně | tři nesprávné | obor | téma | od úrovně (0 = vždy) | zdroje
export const FAKTA = `Lucembursko | Který soud sídlí v Lucembursku? | Soudní dvůr Evropské unie | Mezinárodní soudní dvůr; Mezinárodní trestní soud; Evropský soud pro lidská práva | history | historie | 0 | luxembourg.public.lu, curia.europa.eu
Kypr | Která bohyně se podle báje narodila u břehů Kypru? | Afrodita | Athéna; Artemis; Héra | culture | mytologie | 0 | visitcyprus.com, nationalgeographic.com
Kosovo | Od kterého státu se Kosovo odtrhlo v roce 2008? | Srbsko | Albánie; Černá Hora; Severní Makedonie | history | historie | 0 | crisisgroup.org, bpb.de
Moldavsko | Co se skladuje v podzemních chodbách Mileștii Mici u Kišiněva? | Víno | Zlato; Obilí; Sýr | life | jidlo | 0 | guinnessworldrecords.com, nationalgeographic.com
Černá Hora | Od kterého státu se Černá Hora oddělila v roce 2006? | Srbsko | Chorvatsko; Albánie; Slovinsko | history | historie | 0 | osce.org, bpb.de
Estonsko | Který program na internetové hovory vznikl v Estonsku? | Skype | WhatsApp; Zoom; FaceTime | science | technika | 0 | imf.org, news.err.ee
Lotyšsko | Ve kterém slohu je postavená asi třetina domů v centru Rigy? | Secese | Baroko; Gotika; Renesance | culture | architektura | 0 | latvia.travel, inyourpocket.com
Litva | Co lidé nosí na slavný pahorek u litevského města Šiauliai? | Kříže | Kameny; Zvony; Podkovy | culture | historie | 0 | nationalgeographic.com, lonelyplanet.com
Albánie | Čeho nechal Enver Hodža v Albánii postavit přes sto tisíc? | Bunkrů | Mostů; Škol; Kostelů | history | historie | 0 | nationalgeographic.com, atlasobscura.com
Katar | Kdo vyhrál fotbalové mistrovství světa v Kataru v roce 2022? | Argentina | Francie; Chorvatsko; Brazílie | sport | sport | 0 | olympics.com, espn.com
Brunej | Na kterém ostrově leží Brunej? | Borneo | Sumatra; Jáva; Nová Guinea | geo | zemepis | 0 | cove.army.gov.au, globalsecurity.org
Brunej | Kdo stojí v čele Bruneje? | Sultán | Prezident; Císař; Dalajlama | history | historie | 0 | globalsecurity.org, encyclopedia.com
Východní Timor | Která země obsadila Východní Timor v roce 1975? | Indonésie | Japonsko; Austrálie; Malajsie | history | historie | 0 | awm.gov.au, ebsco.com
Bhútán | Jaký je národní sport Bhútánu? | Lukostřelba | Kriket; Pólo; Stolní tenis | sport | sport | 0 | worldarchery.org, theculturetrip.com
Bhútán | Co je podle bhútánského krále důležitější než hrubý domácí produkt? | Štěstí obyvatel | Síla armády; Zásoby zlata; Počet turistů | life | zemepis | 0 | straight.com, olympics.com
Gruzie | Který nápoj se v Gruzii vyráběl podle nálezů už před 8 000 lety? | Víno | Pivo; Káva; Rum | life | jidlo | 0 | smithsonianmag.com, nationalgeographic.com
Arménie | Které náboženství přijala Arménie za státní jako první na světě? | Křesťanství | Islám; Buddhismus; Judaismus | history | historie | 0 | worldhistory.org, rferl.org
Turkmenistán | Jak se přezdívá hořícímu kráteru Darvaza v Turkmenistánu? | Brána do pekla | Dračí tlama; Oko pouště; Sluneční jáma | nature | geologie | 0 | smithsonianmag.com, livescience.com
Kuvajt | Která země napadla Kuvajt v srpnu 1990? | Irák | Írán; Sýrie; Jemen | history | historie | 0 | history.state.gov, history.com
Mongolsko | Jak se říká obydlí mongolských kočovníků? | Jurta | Iglú; Típí; Vigvam | life | architektura | 0 | nationalgeographic.org, ich.unesco.org
Guinea-Bissau | Které ořechy vyváží Guinea-Bissau nejvíc? | Kešu | Pistácie; Mandle; Lískové ořechy | life | jidlo | 0 | cia.gov, worldbank.org
Gambie | Který stát obklopuje Gambii ze tří stran? | Senegal | Mali; Guinea; Mauritánie | geo | zemepis | 0 | cia.gov, encyclopedia.com
Rovníková Guinea | Na kterém ostrově leží město Malabo? | Bioko | Zanzibar; Gorée; Madagaskar | geo | zemepis | 0 | dfat.gov.au, inclusion.gob.es
Džibutsko | Který průliv leží u Džibutska? | Báb al-Mandab | Hormuzský průliv; Gibraltarský průliv; Malacký průliv | geo | zemepis | 1 | globalsecurity.org, nai.uu.se
Džibutsko | Která země bez moře vyváží zboží hlavně přes Džibutsko? | Etiopie | Uganda; Čad; Rwanda | geo | zemepis | 0 | nai.uu.se, globalsecurity.org
Lesotho | Který stát obklopuje Lesotho ze všech stran? | Jihoafrická republika | Botswana; Mosambik; Zimbabwe | geo | zemepis | 0 | data/hadej-kde.json
Svazijsko | Kdo stojí v čele Svazijska? | Král | Prezident; Císař; Sultán | history | historie | 0 | freedomhouse.org, nationalgeographic.com
Svazijsko | Jak se Svazijsko oficiálně jmenuje od roku 2018? | Eswatini | Zair; Dahome; Azanie | geo | zemepis | 0 | nationalgeographic.com, gktoday.in
Mauritánie | Co vozí pouští mauritánský vlak, jeden z nejdelších na světě? | Železnou rudu | Mořskou sůl; Černé uhlí; Stavební písek | science | technika | 0 | aljazeera.com, ebsco.com
Burkina Faso | Co znamená název Burkina Faso? | Země čestných lidí | Země červené půdy; Země tří řek; Země tisíce lvů | geo | zemepis | 1 | qz.com, cfr.org
Kamerun | Podle kterých živočichů dostal Kamerun jméno? | Podle krevet | Podle velbloudů; Podle krokodýlů; Podle papoušků | geo | zemepis | 0 | qz.com, pulse.ng
Libérie | Který fotbalista se stal prezidentem Libérie? | George Weah | Didier Drogba; Samuel Eto'o; Roger Milla | sport | sport | 0 | voanews.com, blackpast.org
Libérie | Kdo se v 19. století usazoval v nově založené Libérii? | Bývalí otroci z USA | Portugalští mořeplavci; Nizozemští farmáři; Němečtí misionáři | history | historie | 0 | pbs.org, blackpast.org
Pobřeží slonoviny | Čeho vypěstuje Pobřeží slonoviny nejvíc na světě? | Kakaa | Kávy; Čaje; Banánů | life | jidlo | 0 | npr.org, aljazeera.com
Benin | Které náboženství má kořeny v Beninu? | Vúdú | Hinduismus; Judaismus; Šintoismus | culture | historie | 0 | lonelyplanet.com, intrepidtravel.com
Benin | Čím je zvláštní beninská vesnice Ganvié? | Stojí na kůlech ve vodě | Leží v kráteru sopky; Je celá pod zemí; Je postavená ze soli | geo | architektura | 0 | atlasobscura.com, theculturetrip.com
Guinea | Který kov se vyrábí z bauxitu, hlavního bohatství Guineje? | Hliník | Měď; Olovo; Cín | science | chemie | 0 | usgs.gov, trade.gov
Zambie | Který kov vyváží Zambie nejvíc? | Měď | Hliník; Stříbro; Cín | science | chemie | 0 | usgs.gov, trade.gov
Botswana | Kterého velkého zvířete žije v Botswaně nejvíc na světě? | Slona | Tygra; Gorily; Lachtana | nature | biologie | 0 | nationalgeographic.com, nathab.com
Malawi | Která plodina je hlavním vývozem Malawi? | Tabák | Kakao; Vanilka; Pšenice | life | biologie | 0 | fao.org, ers.usda.gov
Niger | Který radioaktivní prvek se těží v Nigeru? | Uran | Radon; Polonium; Plutonium | science | chemie | 0 | world-nuclear.org, usgs.gov
Konžská demokratická republika | Kterého kovu do baterií se těží v Konžské demokratické republice nejvíc na světě? | Kobaltu | Lithia; Olova; Zinku | science | chemie | 0 | usgs.gov, trade.gov
Súdán | Které řeky se stékají v Chartúmu? | Bílý a Modrý Nil | Niger a Benue; Eufrat a Tigris; Kongo a Ubangi | geo | zemepis | 0 | cia.gov, aramcoworld.com
Etiopie | Kolik měsíců má etiopský kalendář? | 13 | 10; 11; 14 | life | historie | 0 | timeanddate.com, blogs.loc.gov
Etiopie | Který nápoj podle pověsti objevil etiopský pastýř koz? | Kávu | Čaj; Kakao; Víno | life | jidlo | 0 | coffeecircle.com, intrepidtravel.com
Eritrea | Ve kterém sportu se proslavil Eritrejec Biniam Girmay? | Cyklistika | Plavání; Box; Tenis | sport | sport | 0 | nbcnews.com, cyclingnews.com
Jižní Súdán | Ve kterém roce získal Jižní Súdán nezávislost? | 2011 | 1960; 1975; 1993 | history | historie | 0 | cia.gov, guinnessworldrecords.com
Rwanda | Která zvířata chránila ve Rwandě Dian Fosseyová? | Gorily | Slony; Nosorožce; Lvy | nature | biologie | 0 | nationalgeographic.com, awf.org
Tanzanie | Který zpěvák se narodil na ostrově Zanzibar? | Freddie Mercury | Elton John; David Bowie; Bob Marley | culture | hudba | 0 | biography.com, sahistory.org.za
Madagaskar | Kteří savci jsou typičtí pro Madagaskar? | Lemuři | Klokani; Lenochodi; Pandy | nature | biologie | 0 | lemur.duke.edu, conservation.org
Madagaskar | Kterého koření vypěstuje Madagaskar nejvíc na světě? | Vanilky | Šafránu; Pepře; Skořice | life | jidlo | 0 | news24.com, thegef.org
Tunisko | Která filmová série se natáčela v tuniské poušti? | Hvězdné války | Pán prstenů; Harry Potter; Rocky | culture | film | 0 | lonelyplanet.com, smithsonianmag.com
Gabon | Co pokrývá většinu Gabonu? | Deštný prales | Písečná poušť; Travnatá step; Slané jezero | nature | zemepis | 0 | esa.int, conservation.org
Somálsko | Jak se říká výběžku pevniny, na kterém leží Somálsko? | Africký roh | Mys Dobré naděje; Zelený mys; Střelkový mys | geo | zemepis | 0 | africa.com, icrc.org
Laos | Která řeka tvoří velkou část hranice Laosu s Thajskem? | Mekong | Ganga; Iravadi; Indus | geo | zemepis | 0 | cove.army.gov.au, countryreports.org
Bahamy | Která zvířata plavou s turisty u Baham? | Prasata | Koně; Tučňáci; Klokani | nature | biologie | 0 | bahamas.com, royalcaribbean.com
Salvador | Kterou kryptoměnu uzákonil Salvador v roce 2021 jako platidlo? | Bitcoin | Ethereum; Dogecoin; Litecoin | life | technika | 0 | weforum.org, wider.unu.edu
Trinidad a Tobago | Který hudební nástroj vznikl na Trinidadu a Tobagu? | Ocelový buben | Ukulele; Banjo; Dudy | culture | hudba | 0 | un.org, blog.oup.com
Kostarika | Co Kostarika zrušila v roce 1948? | Armádu | Daně; Úřad prezidenta; Povinnou školu | history | historie | 0 | unesco.org, americasquarterly.org
Ekvádor | Který klobouk pochází z Ekvádoru? | Panamák | Sombrero; Stetson; Buřinka | life | zemepis | 0 | wanderlustmagazine.com, globalvoices.org
Portoriko | Který rodák z Portorika nazpíval hit Despacito? | Luis Fonsi | Enrique Iglesias; Juanes; Pitbull | culture | hudba | 0 | grammy.com, biography.com
Francouzská Guyana | Co stojí u města Kourou ve Francouzské Guyaně? | Kosmodrom | Obří dalekohled; Olympijský stadion; Jaderná elektrárna | science | technika | 0 | esa.int, science.nasa.gov
Francouzská Guyana | K čemu sloužil Ďábelský ostrov u Francouzské Guyany? | Jako trestanecká kolonie | Jako pirátský přístav; Jako královská obora; Jako velrybářská stanice | history | historie | 0 | smithsonianmag.com, japantimes.co.jp
Uruguay | Co v roce 1930 poprvé na světě hostila Uruguay? | Mistrovství světa ve fotbale | Zimní olympijské hry; Závod formule 1; Mistrovství světa v hokeji | sport | sport | 0 | fifa.com, olympics.com
Surinam | Čím je Surinam mezi státy Jižní Ameriky výjimečný? | Je nejmenší | Je nejlidnatější; Leží nejjižněji; Leží nejvýš | geo | zemepis | 0 | ebsco.com, uwi.edu
Paraguay | Který indiánský jazyk je v Paraguayi úřední? | Guaraní | Kečuánština; Nahuatl; Mayština | life | zemepis | 0 | cia.gov, ebsco.com
Paraguay | Se kterou zemí sdílí Paraguay přehradu Itaipú? | Brazílie | Peru; Chile; Uruguay | geo | architektura | 0 | cia.gov, ebsco.com
Grónsko | Kdo podle ság pojmenoval Grónsko? | Erik Rudý | Kryštof Kolumbus; Roald Amundsen; James Cook | history | historie | 0 | thecanadianencyclopedia.ca, worldhistory.org
Grónsko | Ke kterému království patří Grónsko? | Dánsko | Norsko; Švédsko; Spojené království | history | historie | 0 | norden.org, newworldencyclopedia.org
Grónsko | Jaký primát má Grónsko mezi ostrovy světa? | Je největší | Je nejlidnatější; Je nejjižnější; Je nejmladší | geo | zemepis | 0 | cia.gov, norden.org
Grónsko | Jak velkou část Grónska pokrývá led? | Asi 80 % | Asi 10 %; Asi 30 %; Asi 50 % | nature | zemepis | 0 | cia.gov, norden.org
Portoriko | Který koktejl je národním nápojem Portorika? | Piña colada | Mojito; Caipirinha; Bloody Mary | life | jidlo | 0 | discoverpuertorico.com, stories.hilton.com
Portoriko | Co se v roce 2020 zřítilo v portorickém Arecibu? | Obří radioteleskop | Visutý most; Televizní věž; Fotbalový stadion | science | fyzika | 0 | npr.org, nationalgeographic.com
Portoriko | Která země předala Portoriko v roce 1898 Spojeným státům? | Španělsko | Francie; Portugalsko; Nizozemsko | history | historie | 0 | loc.gov, worldstatesmen.org
Francouzská Guyana | Které rakety startují u města Kourou ve Francouzské Guyaně? | Ariane | Saturn; Apollo; Falcon | science | technika | 1 | britannica.com, esa.int
Francouzská Guyana | Co pokrývá většinu Francouzské Guyany? | Deštný prales | Písečná poušť; Travnatá step; Ledovec | nature | zemepis | 0 | encyclopedia.com, wikipedia.org`;
