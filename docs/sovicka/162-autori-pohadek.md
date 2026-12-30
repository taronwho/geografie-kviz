## 162. Od koho dnes číst: autoři a zdroje pohádek (29. 12. 2026)

Přání uživatele z 28. 12. 2026: „Ať jsou od co nejvíc různých autorů ať jich je opravdu hodně. A vždycky dostane na výběr od jakého autora přečte něco. Taky ať to hlídá ať se pořád neopakují ty stejné.“

### Jak to funguje

- Tvor si přeje pohádku před spaním (Přání dne, oddíl 137). Klepnutí na bublinu otevře okno **Od koho dnes číst?** se šesti knížkami. Na každé je jméno autora a kdo to byl nebo odkud je.
- **Klepnutí na knížku** otevře příběh od toho autora a přání je tím splněné. Do té doby se nic nepočítá, okno jde zavřít a vrátit se později.
- **Všichni autoři** pod knížkami ukážou nejdřív oblasti (`POLICE`, třeba Česko a Slovensko nebo Starověké Řecko a Řím) a po klepnutí na oblast její autory: lidé podle příjmení, lidová vyprávění bez jména autora na konci. Okno s oblastmi se vejde bez posouvání, autoři v oblasti se posouvají. Zpět v telefonu vede z oblasti na oblasti a z nich na dnešní šestici.
- **Nic se neopakuje.** U autora se vždycky čte to, co hráč ještě nečetl, a teprve když je přečteno všechno, začne se od nejdéle nečteného. Autor, od kterého je přečteno všechno, má na knížce „přečteno všechno“ (stejně tak celá oblast) a do dnešní šestice se dostane, až když nečtení autoři dojdou.
- **Dnešní šestice** se za den nemění. Přednost mají autoři, od kterých hráč ještě nečetl nebo nečetl nejdéle. Lidová vyprávění jsou v ní nejvýš dvě, ať je na výběr hlavně z autorů. Aspoň tři jsou autoři, které zná skoro každý (`z: 1`, třeba Karel Čapek nebo Andersen), dokud od nich je co nečteného. Mezi stovkami autorů by jinak zapadli.
- Počty příběhů se nikde neukazují.

### V kódu

- `nest-pohadky.js`: `AUTORI` (`j` jméno na knížce, `k` kdo to byl nebo odkud, `s` police, `p` původ pod příběhem, `l: 1` lidové vyprávění, `z: 1` známý autor), `POLICE`, `POHADKY` (`o` = autor). Další autoři a příběhy jsou v dílech `nest-pohadky-stred.js` (Česko, Slovensko, německy psaní a severští autoři), `nest-pohadky-zapad.js` (západní a jižní Evropa, Británie, Amerika, Austrálie) a `nest-pohadky-vychod.js` (starověk, východní Evropa, Asie, Afrika). `nest-pohadky.js` je skládá do jednoho celku.
- `Nest.autoriPohadek(state, dnes)` → `{ nabidka: [{ id, name, info, read }], police: [{ id, name, read, autori }] }` (`nest-prani-dne.js`). Co hráč četl, je v `state.pdt` (`b-<id>`), nic nového se neukládá.
- `nest-prani-dne-ui.js`: `authorsHtml`, `shelvesHtml` (oblasti), `shelfHtml` (autoři z oblasti), styly `.hn-kniha` a `.hn-police`. Barva desek patří k autorovi a nemění se.
- **Nový autor** = řádek v `AUTORI` toho dílu, kam patří, a aspoň jeden příběh s řádkem v tabulce zdrojů. Musí být volný k použití (úmrtí nejpozději v roce 1955) a příběh skutečný, pravidla vyprávění jsou v oddílu 137.

### Zdroje pohádek

Perry = číslo v Perryho rejstříku Ezopových bajek, KHM = číslo v pohádkách bratří Grimmů. Tabulku hlídá `tests/nest-pohadky.test.js` (id, název a původ musí sedět s `nest-pohadky.js`).

| Id | Název | Původ | Zdroj |
| --- | --- | --- | --- |
| `lev-mys` | Lev a myš | Ezopova bajka | Perry 150 |
| `vrana-dzban` | Vrána a džbán | Ezopova bajka | Perry 390 |
| `liska-hrozny` | Liška a hrozny | Ezopova bajka | Perry 15 |
| `vitr-slunce` | Vítr a Slunce | Ezopova bajka | Perry 46 |
| `zajic-zelva` | Zajíc a želva | Ezopova bajka | Perry 226 |
| `havran-syr` | Havran a liška | Ezopova bajka | Perry 124 |
| `hermes-sekera` | Zlatá sekera | Ezopova bajka | Perry 173 |
| `mravenec-holubice` | Mravenec a holubice | Ezopova bajka | Perry 235 |
| `mys-mesto` | Polní a městská myš | Ezopova bajka | Perry 352 |
| `liska-cap` | Liška a čáp | Ezopova bajka | Perry 426 |
| `krab` | Krab a jeho matka | Ezopova bajka | Perry 322 |
| `kohout-vratny` | Kohout, pes a liška | Ezopova bajka | Perry 252 |
| `pes-odraz` | Pes a jeho odraz | Ezopova bajka | Perry 133 |
| `liska-dutina` | Přejedená liška | Ezopova bajka | Perry 24 |
| `liska-ocas` | Liška bez ocasu | Ezopova bajka | Perry 17 |
| `hvezdar` | Hvězdář | Ezopova bajka | Perry 40 |
| `pruty` | Svazek prutů | Ezopova bajka | Perry 53 |
| `vinice` | Poklad ve vinici | Ezopova bajka | Perry 42 |
| `medved-pratele` | Dva přátelé a medvěd | Ezopova bajka | Perry 65 |
| `sekera-cesta` | Nalezená sekera | Ezopova bajka | Perry 67 |
| `pasacek-vlci` | Pasáček a vlci | Ezopova bajka | Perry 210 |
| `osel-sul` | Osel a sůl | Ezopova bajka | Perry 180 |
| `osel-lvi-kuze` | Osel ve lví kůži | Ezopova bajka | Perry 188 |
| `kavka-peri` | Kavka v cizím peří | Ezopova bajka | Perry 101 |
| `pav-jerab` | Páv a jeřáb | Ezopova bajka | Perry 294 |
| `komar-byk` | Komár a býk | Ezopova bajka | Perry 137 |
| `zaby-studna` | Dvě žáby | Ezopova bajka | Perry 43 |
| `rada-mysi` | Rada myší | Ezopova bajka | Perry 613 |
| `kuzle-strecha` | Kůzle na střeše | Ezopova bajka | Perry 98 |
| `kuzle-pistala` | Kůzle a vlk | Ezopova bajka | Perry 97 |
| `vlk-obojek` | Vlk a pes | Ezopova bajka | Perry 346 |
| `vlk-jerab` | Vlk a jeřáb | Ezopova bajka | Perry 156 |
| `matka-vlk` | Matka a vlk | Ezopova bajka | Perry 158 |
| `stary-lev` | Starý lev a liška | Ezopova bajka | Perry 142 |
| `pastyr-more` | Pastýř a moře | Ezopova bajka | Perry 207 |
| `lakomec` | Lakomec | Ezopova bajka | Perry 225 |
| `herkules-vuz` | Herkules a vozka | Ezopova bajka | Perry 291 |
| `skrivanek` | Skřivánčí hnízdo | Ezopova bajka | Perry 325 |
| `starena-lekar` | Stařena a lékař | Ezopova bajka | Perry 57 |
| `orisky` | Chlapec a oříšky | Ezopova bajka | Townsend |
| `satyr` | Člověk a satyr | Ezopova bajka | Perry 35 |
| `mesic-saty` | Šaty pro Měsíc | Ezopova bajka | Perry 468 |
| `paruka` | Jezdec a paruka | Ezopova bajka | Perry 375 |
| `pes-zvonec` | Pes se zvoncem | Ezopova bajka | Perry 332 |
| `pes-zajic` | Pes a zajíc | Ezopova bajka | Perry 331 |
| `liska-drevorubec` | Liška a dřevorubec | Ezopova bajka | Perry 22 |
| `platan` | Poutníci a platan | Ezopova bajka | Perry 175 |
| `hermes-sochar` | Hermes a sochař | Ezopova bajka | Perry 88 |
| `vestec` | Věštec na trhu | Ezopova bajka | Perry 161 |
| `rhodos` | Skok na Rhodu | Ezopova bajka | Perry 33 |
| `dve-dcery` | Dvě dcery | Ezopova bajka | Perry 94 |
| `kocka-lekar` | Kočka doktorem | Ezopova bajka | Perry 7 |
| `osel-stin` | Oslův stín | Ezopova bajka | Perry 460 |
| `osel-zkouska` | Osel na zkoušku | Ezopova bajka | Perry 237 |
| `ztracene-tele` | Ztracené tele | Ezopova bajka | Perry 49 |
| `lev-slon` | Lev a slon | Ezopova bajka | Perry 259 |
| `clovek-lev` | Člověk a lev | Ezopova bajka | Perry 284 |
| `zlodej-kabat` | Zloděj a hostinský | Ezopova bajka | Perry 419 |
| `splaseny-kun` | Splašený kůň | Ezopova bajka | Perry 457 |
| `androkles` | Androklés a lev | Ezopova bajka | Perry 563 |
| `zelva-dum` | Proč želva nosí dům | Ezopova bajka | Perry 106 |
| `kohout-perla` | Kohout a perla | Phaedrova bajka | Phaedrus III.12, Perry 503 |
| `pav-juno` | Páv a bohyně Juno | Phaedrova bajka | Phaedrus III.18, Perry 509 |
| `hora-mys` | Hora a myš | Phaedrova bajka | Phaedrus IV.24, Perry 520 |
| `sasek-sele` | Šašek a sele | Phaedrova bajka | Phaedrus V.5, Perry 527 |
| `zlodej-pes` | Zloděj a pes | Phaedrova bajka | Phaedrus I.23 |
| `svec-lekar` | Švec lékařem | Phaedrova bajka | Phaedrus I.14, Perry 475 |
| `zalud-dyne` | Žalud a dýně | Podle Jeana de La Fontaina | Fables IX.4 |
| `svec-bohac` | Švec a boháč | Podle Jeana de La Fontaina | Fables VIII.2 |
| `volavka` | Vybíravá volavka | Podle Jeana de La Fontaina | Fables VII.4 |
| `ustrice` | Dva poutníci a ústřice | Podle Jeana de La Fontaina | Fables IX.9 |
| `mysacek` | Myšák poprvé venku | Podle Jeana de La Fontaina | Fables VI.5 |
| `moucha-kocar` | Moucha a kočár | Podle Jeana de La Fontaina | Fables VII.9 |
| `zajic-zaby` | Zajíc a žáby | Podle Jeana de La Fontaina | Fables II.14 |
| `kozy-lavka` | Dvě kozy na lávce | Podle Jeana de La Fontaina | Fables XII.4 |
| `mlekarka` | Mlékařka Perrette | Podle Jeana de La Fontaina | Fables VII.10 |
| `mlynar-osel` | Mlynář, syn a osel | Podle Jeana de La Fontaina | Fables III.1, Perry 721 |
| `labut-rak-stika` | Labuť, rak a štika | Podle I. A. Krylova | Лебедь, Щука и Рак, 1814 |
| `kvarteto` | Zvířecí kvarteto | Podle I. A. Krylova | Квартет, 1811 |
| `slon-mopslik` | Slon a mops | Podle I. A. Krylova | Слон и Моська, 1808 |
| `opice-bryle` | Opice a brýle | Podle I. A. Krylova | Мартышка и Очки, 1815 |
| `truhlicka` | Truhlička | Podle I. A. Krylova | Ларчик, 1808 |
| `demjan` | Demjanova polévka | Podle I. A. Krylova | Демьянова уха, 1813 |
| `triska` | Triškův kabát | Podle I. A. Krylova | Тришкин кафтан, 1815 |
| `zvedavec` | Návštěva v muzeu | Podle I. A. Krylova | Любопытный, 1814 |
| `osel-slavik` | Osel a slavík | Podle I. A. Krylova | Осёл и Соловей, 1811 |
| `kocour-kuchar` | Kocour a kuchař | Podle I. A. Krylova | Кот и Повар, 1812 |
| `prase-dub` | Prase pod dubem | Podle I. A. Krylova | Свинья под Дубом, 1823 |
| `hrnecku-var` | Hrnečku, vař! | Podle K. J. Erbena | K. J. Erben, České pohádky |
| `kohoutek` | O kohoutkovi a slepičce | Podle K. J. Erbena | K. J. Erben, České pohádky |
| `zlatovlaska` | Zlatovláska | Podle K. J. Erbena | K. J. Erben, České pohádky |
| `kdo-hloupejsi` | Kdo je hloupější? | Podle Boženy Němcové | B. Němcová, Národní báchorky a pověsti |
| `cert-kaca` | Čert a Káča | Podle Boženy Němcové | B. Němcová, Národní báchorky a pověsti |
| `horakyne` | Chytrá horákyně | Podle Boženy Němcové | B. Němcová, Národní báchorky a pověsti |
| `dvanact-mesicku` | O dvanácti měsíčkách | Podle Boženy Němcové | B. Němcová, Slovenské pohádky a pověsti |
| `smolicek` | Smolíček | Podle Boženy Němcové | B. Němcová, Národní báchorky a pověsti |
| `lesni-panna` | Lesní panna | Podle Boženy Němcové | B. Němcová, Národní báchorky a pověsti |
| `budulinek` | Budulínek | Česká lidová pohádka | P. Fillmore, The Shoemaker’s Apron (1920) |
| `repa` | O veliké řepě | Ruská lidová pohádka | A. N. Afanasjev, č. 89 |
| `kase-sekera` | Kaše ze sekery | Ruská lidová pohádka | Каша из топора, ruská lidová |
| `koblizek` | O Koblížkovi | Ruská lidová pohádka | Колобок, A. N. Afanasjev, č. 36 |
| `rjaba` | Kropenatá slepička | Ruská lidová pohádka | Курочка Ряба, K. D. Ušinskij 1864 |
| `vrsky-korinky` | Vršky a kořínky | Ruská lidová pohádka | Вершки и корешки, ruská lidová |
| `zajic-chaloupka` | Zajíčkova chaloupka | Ruská lidová pohádka | Заюшкина избушка, ruská lidová |
| `rukavicka` | Rukavička | Ukrajinská lidová pohádka | Рукавичка, ukrajinská lidová |
| `slameny-bycek` | Slaměný býček | Ukrajinská lidová pohádka | Солом’яний бичок, ukrajinská lidová |
| `car-trojan` | Car Trojan má kozí uši | Srbská lidová pohádka | V. S. Karadžić, přel. B. Němcová |
| `mraz-slunce` | Mráz, Slunce a Vítr | Běloruská lidová pohádka | K. J. Erben, Vybrané báje a pověsti |
| `deleni-husy` | Jak sedlák dělil husu | Podle L. N. Tolstého | Как мужик гусей делил |
| `zlata-rybka` | O rybáři a zlaté rybce | Podle A. S. Puškina | Сказка о рыбаке и рыбке, 1833 |
| `muzikanti` | Brémští muzikanti | Podle bratří Grimmů | KHM 27 |
| `svec-skritci` | Švec a skřítci | Podle bratří Grimmů | KHM 39 |
| `stastny-honza` | Šťastný Honza | Podle bratří Grimmů | KHM 83 |
| `hvezdne-tolary` | Hvězdné tolary | Podle bratří Grimmů | KHM 153 |
| `tri-pradleny` | Tři přadleny | Podle bratří Grimmů | KHM 14 |
| `zajic-jezek` | Zajíc a ježek | Podle bratří Grimmů | KHM 187 |
| `zlata-husa` | Zlatá husa | Podle bratří Grimmů | KHM 64 |
| `pani-zima` | Paní Zima | Podle bratří Grimmů | KHM 24 |
| `slama-uhlik` | Sláma, uhlík a fazole | Podle bratří Grimmů | KHM 18 |
| `sipkova-ruzenka` | Šípková Růženka | Podle bratří Grimmů | KHM 50 |
| `protancovane` | Protancované střevíce | Podle bratří Grimmů | KHM 133 |
| `strizlik-medved` | Medvěd a střízlík | Podle bratří Grimmů | KHM 102 |
| `zabi-kral` | Žabí král | Podle bratří Grimmů | KHM 1 |
| `rumplcimprcampr` | Rumplcimprcampr | Podle bratří Grimmů | KHM 55 |
| `dedecek-vnuk` | Dědeček a vnuk | Podle bratří Grimmů | KHM 78 |
| `vseved` | Doktor Vševěd | Podle bratří Grimmů | KHM 98 |
| `zlaty-klic` | Zlatý klíč | Podle bratří Grimmů | KHM 200 |
| `pasacek-hadanky` | Pasáček a král | Podle bratří Grimmů | KHM 152 |
| `strizlik-kral` | Střízlík králem | Podle bratří Grimmů | KHM 171 |
| `kralova-repa` | Řepa pro krále | Podle bratří Grimmů | KHM 146 |
| `hrasek` | Princezna na hrášku | Podle H. C. Andersena | Prinsessen på ærten, 1835 |
| `cisarovy-saty` | Císařovy nové šaty | Podle H. C. Andersena | Kejserens nye klæder, 1837 |
| `cisaruv-slavik` | Císařův slavík | Podle H. C. Andersena | Nattergalen, 1843 |
| `pet-slepic` | To je docela jisté | Podle H. C. Andersena | Det er ganske vist!, 1852 |
| `co-tatinek` | Co tatínek udělá | Podle H. C. Andersena | Hvad fatter gør, det er altid det rigtige, 1861 |
| `kacatko` | Ošklivé káčátko | Podle H. C. Andersena | Den grimme ælling, 1843 |
| `uspavac-ole` | Uspávač Ole | Podle H. C. Andersena | Ole Lukøje, 1841 |
| `tri-prani` | Tři přání | Podle Charlese Perraulta | Les Souhaits ridicules, 1693 |
| `kocour-boty` | Kocour v botách | Podle Charlese Perraulta | Le Maître chat, 1697 |
| `zajic-slon` | Zajíc a měsíční jezero | Z indické Paňčatantry | Paňčatantra III.2 |
| `modry-sakal` | Modrý šakal | Z indické Paňčatantry | Paňčatantra I.11 |
| `ctyri-pratele` | Čtyři přátelé | Z indické Paňčatantry | Paňčatantra II, rámec |
| `vahy-mysi` | Myši, které snědly váhy | Z indické Paňčatantry | Paňčatantra I.28 |
| `mys-divka` | Ženich pro myšku | Z indické Paňčatantry | Paňčatantra III.13 |
| `brahman-koza` | Bráhman a koza | Z indické Paňčatantry | Paňčatantra III.4 |
| `zpivajici-osel` | Zpívající osel | Z indické Paňčatantry | Paňčatantra V.5 |
| `opice-krokodyl` | Opice a krokodýl | Starý indický příběh | Suṃsumāra džátaka č. 208, Paňčatantra IV |
| `zajic-praskot` | Zajíc a konec světa | Starý indický příběh | Daddabha džátaka č. 322 |
| `opice-zahrada` | Opice zalévají zahradu | Starý indický příběh | Ārāmadūsaka džátaka č. 46 |
| `kdo-nejstarsi` | Kdo je nejstarší | Starý indický příběh | Tittira džátaka č. 37 |
| `papousek-strom` | Papoušek a fíkovník | Starý indický příběh | Mahāsuka džátaka č. 429 |
| `zajic-mesic` | Zajíc na měsíci | Starý indický příběh | Sasa džátaka č. 316 |
| `byk-sazka` | Býk a sto vozů | Starý indický příběh | Nandivisāla džátaka č. 28 |
| `vdecny-slon` | Vděčný slon | Starý indický příběh | Alīnačitta džátaka č. 156 |
| `slepci-slon` | Slepci a slon | Starý indický příběh | Udāna 6.4 |
| `zelva-reka` | Jak se želva zachránila | Starý indický příběh | Kaččhapa džátaka č. 178, E. C. Babbitt (1912) |
| `hodza-kotel` | Kotel, který měl mládě | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-osel` | Komu věříš? | Příběh Nasreddina Hodži | Wikipedia, Nasreddin |
| `hodza-kabat` | Jez, kabátku | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-prsten` | Ztracený prsten | Příběh Nasreddina Hodži | Wikipedia, Nasreddin |
| `hodza-mesic` | Měsíc ve studni | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-kazani` | Hodžovo kázání | Příběh Nasreddina Hodži | Wikipedia, Nasreddin |
| `hodza-vune` | Vůně polévky | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-osli` | Osm oslů | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-jogurt` | Jogurt z jezera | Příběh Nasreddina Hodži | turkishculture.org, Nasreddin Hoca |
| `hodza-pravda` | Všichni mají pravdu | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-snura` | Mouka na šňůře | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-kosile` | Prostřelená košile | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-polevka` | Polévka z polévky | Příběh Nasreddina Hodži | learningtogive.org, Soup of the Soup |
| `starec-hory` | Stařec a dvě hory | Starý čínský příběh | Lie-c’, kap. 5 |
| `ztraceny-kun` | Ztracený kůň | Starý čínský příběh | Chuaj-nan-c’, kap. 18 |
| `had-nohy` | Had s nohama | Starý čínský příběh | Čan-kuo cche |
| `zaba-more` | Žába a moře | Starý čínský příběh | Čuang-c’, kap. 17 |
| `zlodej-zvon` | Zloděj a zvon | Starý čínský příběh | Lü-š’ čchun-čchiou |
| `ostep-stit` | Oštěp a štít | Starý čínský příběh | Chan Fej-c’ |
| `sazenice` | Netrpělivý sedlák | Starý čínský příběh | Meng-c’ 2A.2 |
| `draci-oci` | Draci bez očí | Starý čínský příběh | Čang Seng-jou, Li-taj ming-chua ťi |
| `kastany` | Tři ráno, čtyři večer | Starý čínský příběh | Čuang-c’, kap. 2 |
| `zvazit-slona` | Jak zvážit slona | Starý čínský příběh | Cchao Čchung, San-kuo č’ |
| `tygr-kaki` | Tygr a sušené kaki | Korejská lidová pohádka | Horangi-wa kotgam |
| `bratri-ryze` | Dva bratři a rýže | Korejská lidová pohádka | korea.net, pověst z Jesanu |
| `kasa-dzizo` | Klobouky pro sochy | Japonská lidová pohádka | Kasa Džizó |
| `anansi` | Anansi a hrnec moudrosti | Pohádka z Ghany | R. S. Rattray, Akan-Ashanti Folk-Tales (1930) |
| `slunce-voda` | Proč je Slunce na nebi | Pověst z Nigérie | E. Dayrell, Folk Stories from Southern Nigeria (1910) |
| `tiddalik` | Žabák Tiddalik | Pověst původních Australanů | Wikipedia, Tiddalik |
| `tri-kozlici` | Tři kozlíci | Norská lidová pohádka | Asbjørnsen a Moe, De tre bukkene Bruse |
| `muz-domacnost` | Muž, který zůstal doma | Norská lidová pohádka | Asbjørnsen a Moe, Mannen som skulle stelle hjemme |
| `more-slane` | Proč je moře slané | Norská lidová pohádka | Asbjørnsen a Moe, Kvernen som står og maler på havsens bunn |
| `tri-medvedi` | Tři medvědi | Anglická lidová pohádka | R. Southey, The Story of the Three Bears (1837) |
| `gotham-kukacka` | Kukačka v ohradě | Anglická lidová pohádka | J. Jacobs, The Wise Men of Gotham |
| `gotham-uhor` | Potrestaný úhoř | Anglická lidová pohádka | J. Jacobs, The Wise Men of Gotham |
| `swaffham` | Sen o pokladu | Anglická lidová pohádka | The Peddler of Swaffham |
| `cerveny-podvazek` | Červený podvazek | Irská lidová pohádka | J. Jacobs, The Field of Boliauns (1892) |
| `radnice` | Radnice bez oken | Staré německé vyprávění | Die Schildbürger (1598) |
| `krakonos-repa` | Jak Krakonoš počítal řepu | Podle J. K. A. Musäuse | J. K. A. Musäus, Legenden vom Rübezahl (1783) |
| `kupec-papousek` | Kupec a papoušek | Podle perského básníka Rúmího | Rúmí, Masnaví I |
| `koza-chalupa` | Koza v chalupě | Židovské lidové vyprávění | lidové vyprávění z východní Evropy |
| `choni` | Choni a rohovník | Příběh z Talmudu | Taanit 23a |
| `filemon` | Filemon a Baukis | Řecká báje | Ovidius, Proměny VIII |

Kde byly děje ověřené (28. 12. 2026):

- Ezop a Phaedrus: [Perryho rejstřík](https://en.wikipedia.org/wiki/Perry_Index), překlady [Townsend](https://www.gutenberg.org/files/21/21-h/21-h.htm) a [Vernon Jones](https://www.gutenberg.org/files/11339/11339-h/11339-h.htm)
- La Fontaine: články jednotlivých bajek na fr.wikipedia.org (kniha a číslo jsou v tabulce)
- Krylov: `ru.wikisource.org/wiki/<Název>_(Крылов)`
- Erben, Němcová, srbská a běloruská pohádka: cs.wikisource.org a cs.wikipedia.org, [Zlatovláska](https://clanky.rvp.cz/wp-content/upload/prilohy/2749/priloha_c_1.pdf), anglické převyprávění [Czechoslovak Fairy Tales](https://www.gutenberg.org/ebooks/32217) a [The Shoemaker’s Apron](https://www.gutenberg.org/ebooks/33002)
- Ruské a ukrajinské: ru.wikipedia.org a en.wikipedia.org podle názvu, [Tolstoj](https://nukadeti.ru/skazki/tolstoj-kak-muzhik-gusej-delil), [Rukavička](https://en.wikipedia.org/wiki/The_Mitten_(folk_tale)), [Slaměný býček](https://en.wikipedia.org/wiki/Straw_Bull)
- Grimmové: [Gutenberg 2591](https://www.gutenberg.org/ebooks/2591) a `sites.pitt.edu/~dash/grimm<číslo>.html`
- Andersen: [andersen.sdu.dk](https://andersen.sdu.dk/) (překlad J. Hersholta) a en.wikipedia.org, Perrault en.wikipedia.org
- Paňčatantra: [seznam příběhů](https://en.wikipedia.org/wiki/List_of_Panchatantra_stories) a sites.pitt.edu/~dash, džátaky [Babbitt](https://www.gutenberg.org/ebooks/62514) a ancient-buddhist-texts.net
- Nasreddin Hodža: [sites.pitt.edu/~dash/hodja.html](https://sites.pitt.edu/~dash/hodja.html), [en.wikipedia.org](https://en.wikipedia.org/wiki/Nasreddin)
- Ostatní: en.wikipedia.org podle názvu, [Norsko](https://sites.pitt.edu/~dash/norway010.html), [Swaffham](https://sites.pitt.edu/~dash/type1645.html), [Červený podvazek](https://www.gutenberg.org/ebooks/7885), [Kupec a papoušek](http://www.dar-al-masnavi.org/n-I-1547.html), Radnice a Krakonoš projekt-gutenberg.org
| `capek-karty` | Karty z dopisů | Podle Karla Čapka | Karel Čapek, Pošťácká pohádka (Devatero pohádek, 1932). https://web2.mlp.cz/koweb/00/04/29/90/31/devatero_pohadek.html |
| `capek-marenka` | Psaní pro Mařenku | Podle Karla Čapka | Karel Čapek, Pošťácká pohádka (Devatero pohádek, 1932). https://web2.mlp.cz/koweb/00/04/29/90/31/devatero_pohadek.html. v předloze pak jedou za Mařenkou a dopis jí předají |
| `capek-klobouk` | Klobouk na útěku | Podle Karla Čapka | Karel Čapek, Tulácká pohádka (Devatero pohádek, 1932). https://web2.mlp.cz/koweb/00/04/29/90/31/devatero_pohadek.html. v předloze tuláka mezitím zavřou a odsoudí, nakonec ho osvobodí, ve vyprávění to není; v kufříku je přesně 1 367 815,92 Kč |
| `capek-kral` | Král vran | Podle Karla Čapka | Karel Čapek, Tulácká pohádka (Devatero pohádek, 1932). https://web2.mlp.cz/koweb/00/04/29/90/31/devatero_pohadek.html |
| `capek-chryzantema` | Modrá chryzantéma | Podle Karla Čapka | Karel Čapek, Modrá chryzantéma (Povídky z jedné kapsy, 1929). https://web2.mlp.cz/koweb/00/04/34/55/33/povidky_z_jedne_kapsy.pdf |
| `capek-basnik` | Svědek básník | Podle Karla Čapka | Karel Čapek, Básník (Povídky z jedné kapsy, 1929). https://web2.mlp.cz/koweb/00/04/34/55/33/povidky_z_jedne_kapsy.pdf. v básni jsou místo „dva obloučky“ ňadra, básník je pak sám vyloží jako „dva obloučky“ trojky; u nehody byla zraněná žena, ve vyprávění to není |
| `pejsek-podlaha` | Jak myli podlahu | Podle Josefa Čapka | Josef Čapek, Povídání o pejskovi a kočičce, Jak si pejsek a kočička myli podlahu (1929). https://web2.mlp.cz/koweb/00/04/37/75/99/povidani_o_pejskovi_a_kocicce.html |
| `pejsek-pradlo` | Pejsek na šňůře | Podle Josefa Čapka | Josef Čapek, Povídání o pejskovi a kočičce, Jak si pejsek a kočička myli podlahu (1929). https://web2.mlp.cz/koweb/00/04/37/75/99/povidani_o_pejskovi_a_kocicce.html |
| `pejsek-kalhoty` | Kalhoty zašité dešťovkou | Podle Josefa Čapka | Josef Čapek, Povídání o pejskovi a kočičce, Jak si pejsek roztrhl kaťata (1929). https://web2.mlp.cz/koweb/00/04/37/75/99/povidani_o_pejskovi_a_kocicce.html. v předloze pak díru zašije švadlena, za to, že jí vychytají myši |
| `pejsek-dort` | Dort pro zlého psa | Podle Josefa Čapka | Josef Čapek, Povídání o pejskovi a kočičce, Jak si pejsek s kočičkou dělali k svátku dort (1929). https://web2.mlp.cz/koweb/00/04/37/75/99/povidani_o_pejskovi_a_kocicce.html |
| `broucek-svetlo` | Proč se svítí lidem | Podle Jana Karafiáta | Jan Karafiát, Broučci (1876). https://web2.mlp.cz/koweb/00/03/35/02/98/broucci.html. v předloze maminka odpoví, že už to tak Pán Bůh chce |
| `broucek-komin` | Brouček na komíně | Podle Jana Karafiáta | Jan Karafiát, Broučci (1876). https://web2.mlp.cz/koweb/00/03/35/02/98/broucci.html. maminka to v předloze slíbí nepovědět po dlouhém prošení |
| `kdo-snedl-holoubata` | Kdo promluví první | Podle Boženy Němcové | Božena Němcová, Kdo snědl holoubátka? (Národní báchorky a pověsti, 1845–1848). https://web2.mlp.cz/koweb/00/03/34/76/55/narodni_bachorky_a_povesti_ii.html |
| `kmotr-matej` | Kmotr Matěj a had | Podle Boženy Němcové | Božena Němcová, Kmotr Matěj (Národní báchorky a pověsti, 1845–1848). https://web2.mlp.cz/koweb/00/03/34/76/55/narodni_bachorky_a_povesti_ii.html |
| `honzik-latina` | Honzíkova latina | Podle Boženy Němcové | Božena Němcová, Jak se učil Honzík latinsky (Národní báchorky a pověsti, 1845–1848). https://web2.mlp.cz/koweb/00/03/34/76/58/narodni_bachorky_a_povesti_i.html |
| `tri-homolky` | Tři homolky | Podle Boženy Němcové | Božena Němcová, Tři homolky (Národní báchorky a pověsti, 1845–1848). https://web2.mlp.cz/koweb/00/03/34/76/55/narodni_bachorky_a_povesti_ii.html |
| `petr-pristodulek` | Petr na kraji | Podle Boženy Němcové | Božena Němcová, Petr v přístodolku (Národní báchorky a pověsti, 1845–1848). https://web2.mlp.cz/koweb/00/03/34/76/55/narodni_bachorky_a_povesti_ii.html |
| `sul-nad-zlato` | Ráda jako sůl | Podle Boženy Němcové | Božena Němcová, Sůl nad zlato (Slovenské pohádky a pověsti, 1857–1858). https://web2.mlp.cz/koweb/00/03/34/76/70/slovenske_pohadky_ii.html |
| `hloupy-vlk` | Vlk doktorem | Podle K. J. Erbena | K. J. Erben, O hloupém vlkovi (Sto prostonárodních pohádek a pověstí slovanských, 1865). https://web2.mlp.cz/koweb/00/03/40/47/46/pohadky.pdf. v předloze pak vlkovi sedlák usekne ocas, vyprávění končí dřív; vynechány kozy |
| `dosky-ze-strechy` | Zrno ze střechy | Podle K. J. Erbena | K. J. Erben, Dobré děti (Sto prostonárodních pohádek a pověstí slovanských, 1865). https://web2.mlp.cz/koweb/00/03/40/47/46/pohadky.pdf. v předloze car dal staré lidi zahubit, zmírněno |
| `dva-grose` | Štěstí a neštěstí | Podle K. J. Erbena | K. J. Erben, Štěstí a neštěstí (Sto prostonárodních pohádek a pověstí slovanských, 1865). https://web2.mlp.cz/koweb/00/03/40/47/46/pohadky.pdf |
| `rysanek-schlegl` | U třetího stolku | Podle Jana Nerudy | Jan Neruda, Pan Ryšánek a pan Schlegl (Povídky malostranské, 1878). https://web2.mlp.cz/koweb/00/03/37/00/60/povidky_malostranske.html. v předloze pan Ryšánek nabídnutý tabák nevezme, přinesou mu jeho vlastní, pak teprve spolu promluví |
| `hastrman-neruda` | Pan Rybář a drahokamy | Podle Jana Nerudy | Jan Neruda, Hastrman (Povídky malostranské, 1878). https://web2.mlp.cz/koweb/00/03/37/00/60/povidky_malostranske.html |
| `zito-prasata` | Prasata ze slámy | Podle Aloise Jiráska | Alois Jirásek, Žito kouzelník (Staré pověsti české, 1894). https://web2.mlp.cz/koweb/00/03/37/06/50/stare_povesti_ceske_bez_poznamek.html. v předloze pak pekař Žitovi „vytrhne“ nohu a musí mu za ni zaplatit |
| `zito-parohy` | Parohy v okně | Podle Aloise Jiráska | Alois Jirásek, Žito kouzelník (Staré pověsti české, 1894). https://web2.mlp.cz/koweb/00/03/37/06/50/stare_povesti_ceske_bez_poznamek.html |
| `semik` | Šemíkův skok | Podle Aloise Jiráska | Alois Jirásek, O Šemíkovi (Staré pověsti české, 1894). https://web2.mlp.cz/koweb/00/03/37/06/50/stare_povesti_ceske_bez_poznamek.html. v předloze kníže Horymírovi odpustí, Šemík ale později doma uhyne, vyprávění končí dřív |
| `hasek-vejce` | Vejce na měkko | Podle Jaroslava Haška | Jaroslav Hašek, Vařím si vejce na měkko (Povídky II). https://web2.mlp.cz/koweb/00/03/99/42/72/povidky_ii_hasek.html |
| `hasek-podnik` | Obrovské překvapení | Podle Jaroslava Haška | Jaroslav Hašek, Reelní podnik (Povídky I). https://web2.mlp.cz/koweb/00/03/99/42/70/povidky_i_hasek.pdf |
| `kubula-blechy` | Pihovatý medvěd | Podle Vladislava Vančury | Vladislav Vančura, Kubula a Kuba Kubikula (1931). https://web2.mlp.cz/koweb/00/04/61/74/36/kubula_a_kuba_kubikula.pdf |
| `kubula-barbucha` | Strašidlo Barbucha | Podle Vladislava Vančury | Vladislav Vančura, Kubula a Kuba Kubikula (1931). https://web2.mlp.cz/koweb/00/04/61/74/36/kubula_a_kuba_kubikula.pdf |
| `broucek-mesic` | Pan Brouček a obraz | Podle Svatopluka Čecha | Svatopluk Čech, Pravý výlet pana Broučka do Měsíce (1888). https://web2.mlp.cz/koweb/00/03/65/76/08/vylet_do_mesice.html. v předloze: „I ďasa pláču! Jím.“ |
| `svanda-dudak` | Švandovy dudy | Podle J. K. Tyla | J. K. Tyl, Strakonický dudák aneb Hody divých žen (1847). https://web2.mlp.cz/koweb/00/03/37/06/51/strakonicky_dudak.html. jen závěr hry; šibenice z předlohy vynechaná |
| `divotvorny-klobouk` | Klobouk místo peněz | Podle V. K. Klicpery | V. K. Klicpera, Divotvorný klobouk (1817, tiskem 1820). https://web2.mlp.cz/koweb/00/03/36/98/76/divotvorny_klobouk.html. název hry je Divotvorný klobouk |
| `edudant-kosteti` | Školní výlet na koštěti | Podle Karla Poláčka | Karel Poláček, Edudant a Francimor (1933). https://web2.mlp.cz/koweb/00/04/24/48/43/edudant_a_francimor.pdf |
| `edudant-koza` | Koza na bidýlku | Podle Karla Poláčka | Karel Poláček, Edudant a Francimor (1933). https://web2.mlp.cz/koweb/00/04/24/48/43/edudant_a_francimor.pdf |
| `klapzuba-gumovi` | Gumoví fotbalisté | Podle Eduarda Basse | Eduard Bass, Klapzubova jedenáctka (1922). https://web2.mlp.cz/koweb/00/04/37/75/31/klapzubova_jedenactka.html |
| `klapzuba-fajfka` | Fajfka pro krále | Podle Eduarda Basse | Eduard Bass, Klapzubova jedenáctka (1922). https://web2.mlp.cz/koweb/00/04/37/75/31/klapzubova_jedenactka.html |
| `amina` | Pes, který rostl | Podle Jindřicha Plachty | Jindřich Plachta, Pučálkovic Amina (1931). https://web2.mlp.cz/koweb/00/04/87/38/02/pucalkovic_amina.pdf. v předloze pan Pučálka dál tvrdí, že je to pes |
| `cert-slouzi` | Čert ve službě | Podle Pavla Dobšinského | Pavol Dobšinský, Čert slúži (Prostonárodnie slovenské povesti). https://web2.mlp.cz/koweb/00/05/14/73/15/slovenske_pohadky.pdf. Text z výboru Karla Kálala Slovenské rozprávky (1929), který vybíral ze sbírek P. Dobšinského a A. H. Škultétyho. |
| `poctivy-valach` | Beránek za pusu | Podle Pavla Dobšinského | Pavol Dobšinský, Statočný valach (Prostonárodnie slovenské povesti). https://web2.mlp.cz/koweb/00/05/14/73/15/slovenske_pohadky.pdf. Text z výboru Karla Kálala Slovenské rozprávky (1929), který vybíral ze sbírek P. Dobšinského a A. H. Škultétyho. Hanka je dcera souseda, který se vsadil. |
| `kubo-nebe` | Kubo spadl z nebe | Podle Pavla Dobšinského | Pavol Dobšinský, Kubove príhody (Prostonárodnie slovenské povesti). https://web2.mlp.cz/koweb/00/05/14/73/15/slovenske_pohadky.pdf. Text z výboru Karla Kálala Slovenské rozprávky (1929), který vybíral ze sbírek P. Dobšinského a A. H. Škultétyho. |
| `kubo-pole` | Pole jako ubrus | Podle Pavla Dobšinského | Pavol Dobšinský, Kubove príhody (Prostonárodnie slovenské povesti). https://web2.mlp.cz/koweb/00/05/14/73/15/slovenske_pohadky.pdf. Text z výboru Karla Kálala Slovenské rozprávky (1929), který vybíral ze sbírek P. Dobšinského a A. H. Škultétyho. |
| `tri-motyli` | Tři motýli v dešti | Slovenská lidová pohádka | Motýliky (Slovenské rozprávky, vybral Karel Kálal, 1929). https://web2.mlp.cz/koweb/00/05/14/73/15/slovenske_pohadky.pdf. Podle Kálalovy poznámky zapsal učitel Zoch. |
| `lessing-luk` | Vyřezávaný luk | Podle Gottholda Ephraima Lessinga | Lessing, Der Besitzer des Bogens (Fabeln, 1759). https://www.gutenberg.org/ebooks/9375 |
| `lessing-velbloud` | Kůň u boha Dia | Podle Gottholda Ephraima Lessinga | Lessing, Zeus und das Pferd (Fabeln, 1759). https://www.gutenberg.org/ebooks/9375 |
| `lessing-vrabci` | Opravený kostel | Podle Gottholda Ephraima Lessinga | Lessing, Die Sperlinge (Fabeln, 1759). https://www.gutenberg.org/ebooks/9375 |
| `lessing-hlad` | Kdy vymýšlet plány | Podle Gottholda Ephraima Lessinga | Lessing, Der hungrige Fuchs (Fabeln). https://www.gutenberg.org/ebooks/9375 |
| `lessing-prsteny` | Tři stejné prsteny | Podle Gottholda Ephraima Lessinga | Lessing, Nathan der Weise, III. dějství (1779). https://www.gutenberg.org/ebooks/9186 |
| `gellert-most` | Most pro lháře | Podle Christiana Gellerta | Gellert, Der Bauer und sein Sohn (Fabeln und Erzählungen, 1746). https://www.gutenberg.org/ebooks/9335 |
| `gellert-strasidlo` | Strašidlo a básník | Podle Christiana Gellerta | Gellert, Das Gespenst (Fabeln und Erzählungen, 1746). https://www.gutenberg.org/ebooks/9335 |
| `gellert-zeleny-osel` | Zelený osel | Podle Christiana Gellerta | Gellert, Der grüne Esel (Fabeln und Erzählungen, 1748). https://www.gutenberg.org/ebooks/9335 |
| `gellert-kulhavi` | Země, kde se kulhá | Podle Christiana Gellerta | Gellert, Das Land der Hinkenden (Fabeln und Erzählungen, 1746). https://www.gutenberg.org/ebooks/9335 |
| `gellert-opice` | Opice u dámy | Podle Christiana Gellerta | Gellert, Der Affe (Fabeln und Erzählungen). https://www.gutenberg.org/ebooks/9335 |
| `hebel-lod` | Levnější jízdné | Podle Johanna Petera Hebela | Hebel, Bequeme Schiffahrt, wer’s dafür halten will (Schatzkästlein, 1811). https://www.gutenberg.org/ebooks/7810 |
| `hebel-obed` | Oběd na dvoře | Podle Johanna Petera Hebela | Hebel, Das Mittagessen im Hof (Schatzkästlein, 1811). https://www.gutenberg.org/ebooks/7810 |
| `hebel-dvere` | Recept na dveřích | Podle Johanna Petera Hebela | Hebel, Das seltsame Rezept (Schatzkästlein, 1811). https://www.gutenberg.org/ebooks/7810 |
| `hebel-soud` | Osm set tolarů | Podle Johanna Petera Hebela | Hebel, Der kluge Richter (Schatzkästlein, 1811). https://www.gutenberg.org/ebooks/7810 |
| `hebel-plavec` | Velký plavec | Podle Johanna Petera Hebela | Hebel, Der große Schwimmer (Schatzkästlein, 1811). https://www.gutenberg.org/ebooks/7810 |
| `hebel-ucet` | Účet za šest tisíc let | Podle Johanna Petera Hebela | Hebel, Eine sonderbare Wirtszeche (Schatzkästlein, 1811). https://www.gutenberg.org/ebooks/7810 |
| `hauff-cap` | Kalif čápem | Podle Wilhelma Hauffa | Hauff, Die Geschichte von Kalif Storch (Märchen-Almanach auf das Jahr 1826). https://www.gutenberg.org/ebooks/6638 |
| `hauff-muk` | Malý Muk a fíky | Podle Wilhelma Hauffa | Hauff, Die Geschichte von dem kleinen Muck (Märchen-Almanach auf das Jahr 1826). https://www.gutenberg.org/ebooks/6638. Vynechána hůlka, která hledá poklady, a dlouhý nos. |
| `hauff-opice` | Mladý pán z Anglie | Podle Wilhelma Hauffa | Hauff, Der Affe als Mensch, též Der junge Engländer (Märchen-Almanach auf das Jahr 1827). https://www.gutenberg.org/ebooks/6639 |
| `hauff-nosacek` | Trpaslík Nosáček | Podle Wilhelma Hauffa | Hauff, Der Zwerg Nase (Märchen-Almanach auf das Jahr 1827). https://www.gutenberg.org/ebooks/6639 |
| `bechstein-mnich` | Mnich a ptáček | Podle Ludwiga Bechsteina | Bechstein, Der Mönch und das Vögelein (Deutsches Märchenbuch, 1845). https://www.gutenberg.org/ebooks/63465. Příběh končí dřív, v předloze starý mnich hned nato umírá. |
| `bechstein-kote` | Kotě a pletací jehlice | Podle Ludwiga Bechsteina | Bechstein, Das Kätzchen und die Stricknadeln (Deutsches Märchenbuch, 1845). https://www.gutenberg.org/ebooks/63465 |
| `bechstein-chram` | Jméno na chrámu | Podle Ludwiga Bechsteina | Bechstein, Des Königs Münster (Deutsches Märchenbuch, 1845). https://www.gutenberg.org/ebooks/63465 |
| `busch-liska-jezek` | Zákaz bodlin | Podle Wilhelma Busche | Busch, Bewaffneter Friede (Zu guter Letzt, 1904). https://www.gutenberg.org/ebooks/32989 |
| `busch-zabak` | Žabák a pěnkava | Podle Wilhelma Busche | Busch, Fink und Frosch (Zu guter Letzt, 1904). https://www.gutenberg.org/ebooks/32989 |
| `bote-letani` | Enšpígl poletí | Podle knížky o Enšpíglovi | Ulenspiegel, 14. historie (asi 1510). http://www.zeno.org/Literatur/M/Bote,+Hermann/Schwanksammlung/Dil+Ulenspiegel/Die+14.+Historie |
| `bote-spital` | Nemocnice za den prázdná | Podle knížky o Enšpíglovi | Ulenspiegel, 17. historie (asi 1510). http://www.zeno.org/Literatur/M/Bote,+Hermann/Schwanksammlung/Dil+Ulenspiegel/Die+17.+Histori |
| `bote-sovy` | Sovy a opice z těsta | Podle knížky o Enšpíglovi | Ulenspiegel, 19. historie (asi 1510). http://www.zeno.org/Literatur/M/Bote,+Hermann/Schwanksammlung/Dil+Ulenspiegel/Die+19.+Historie |
| `bote-osel` | Osel se učí číst | Podle knížky o Enšpíglovi | Ulenspiegel, 29. historie (asi 1510). http://www.zeno.org/Literatur/M/Bote,+Hermann/Schwanksammlung/Dil+Ulenspiegel/Die+29.+Histori |
| `sachs-koza` | Svatý Petr a koza | Podle Hanse Sachse | Sachs, Sanct Peter mit der Gais (1557). https://www.gutenberg.org/ebooks/21053 |
| `lichtwer-opice` | Opice a hodinky | Podle Magnuse Lichtwera | Lichtwer, Der Affe und die Uhr (Fabeln, 1748). https://projekt-gutenberg.org/authors/magnus-gottfried-lichtwer/books/fabeln/chapter/69 |
| `lichtwer-hraci` | Podivní lidé | Podle Magnuse Lichtwera | Lichtwer, Die seltsamen Menschen (Fabeln, 1748). https://projekt-gutenberg.org/authors/magnus-gottfried-lichtwer/books/fabeln/chapter/57 |
| `lichtwer-kocky` | Kočičí koncert | Podle Magnuse Lichtwera | Lichtwer, Die Katzen und der Hausherr (Fabeln, 1748). https://de.wikisource.org/wiki/Die_Katzen_und_der_Hausherr. Vynechány vyražené zuby. |
| `pfeffel-vul` | Kdo je chytřejší | Podle Gottlieba Pfeffela | Pfeffel, Der Ochs und der Esel (Poetische Versuche, 1789). https://projekt-gutenberg.org/authors/gottlieb-konrad-pfeffel/books/gottlieb-conrad-pfeffel-poetische-versuche/chapter/91 |
| `burger-vez` | Kůň na kostelní věži | Podle Gottfrieda Augusta Bürgera | Bürger, Wunderbare Reisen, 1. kapitola (1786). http://www.zeno.org/Literatur/M/B%C3%BCrger,+Gottfried+August/Erz%C3%A4hlprosa/M%C3%BCnchhausen/1.+Kapitel.+Reise+nach+Ru%C3%9Fland+und+St.+Petersburg |
| `burger-kachny` | Kachny na šňůře | Podle Gottfrieda Augusta Bürgera | Bürger, Wunderbare Reisen, 2. kapitola (1786). http://www.zeno.org/Literatur/M/B%C3%BCrger,+Gottfried+August/Erz%C3%A4hlprosa/M%C3%BCnchhausen/2.+Kapitel.+Jagdgeschichten. Bez zabití kachen při přistání. |
| `burger-koule` | Jízda na kouli | Podle Gottfrieda Augusta Bürgera | Bürger, Wunderbare Reisen, 4. kapitola (1786). http://www.zeno.org/Literatur/M/B%C3%BCrger,+Gottfried+August/Erz%C3%A4hlprosa/M%C3%BCnchhausen/4.+Kapitel.+Abenteuer+des+Freiherrn+von+M%C3%BCnchhausen |
| `burger-trubka` | Zamrzlá trubka | Podle Gottfrieda Augusta Bürgera | Bürger, Wunderbare Reisen, 5. kapitola (1786). http://www.zeno.org/Literatur/M/B%C3%BCrger,+Gottfried+August/Erz%C3%A4hlprosa/M%C3%BCnchhausen/5.+Kapitel.+Abenteuer+des+Freiherrn+von+M%C3%BCnchhausen |
| `goethe-podkova` | Podkova a třešně | Podle Johanna Wolfganga Goetha | Goethe, Legende vom Hufeisen (1797). https://www.gutenberg.org/ebooks/1287 |
| `goethe-ucen` | Čarodějův učeň | Podle Johanna Wolfganga Goetha | Goethe, Der Zauberlehrling (1797). https://www.gutenberg.org/ebooks/1287 |
| `schiller-jablko` | Vilém Tell a jablko | Podle Friedricha Schillera | Schiller, Wilhelm Tell, III. jednání (1804). http://www.zeno.org/Literatur/M/Schiller,+Friedrich/Dramen/Wilhelm+Tell/3.+Akt/3.+Szene |
| `schiller-basnik` | Když se dělil svět | Podle Friedricha Schillera | Schiller, Die Teilung der Erde (1795). http://www.zeno.org/Literatur/M/Schiller,+Friedrich/Gedichte/Gedichte+(1789-1805)/Die+Teilung+der+Erde |
| `schiller-pegas` | Kůň s křídly na poli | Podle Friedricha Schillera | Schiller, Pegasus im Joche (1795). http://www.zeno.org/Literatur/M/Schiller,+Friedrich/Gedichte/Gedichte+(1789-1805)/Pegasus+im+Joche |
| `kleist-dzban` | Kdo rozbil džbán | Podle Heinricha von Kleista | Kleist, Der zerbrochne Krug (1808). https://www.gutenberg.org/ebooks/6647. Podrobnosti o parukách a výmluvách zkráceny. |
| `kleist-medved` | Medvěd šermíř | Podle Heinricha von Kleista | Kleist, Über das Marionettentheater (1810). http://www.zeno.org/Literatur/M/Kleist,+Heinrich+von/%C3%84sthetische,+philosophische+und+politische+Schriften/%C3%9Cber+das+Marionettentheater |
| `chamisso-obri` | Hračka pro obří holčičku | Podle Adelberta von Chamissa | Chamisso, Das Riesenspielzeug (1831). https://projekt-gutenberg.org/authors/adelbert-von-chamisso/books/adelbert-von-chamisso-gedichte/chapter/195 |
| `chamisso-cop` | Cop visí vzadu | Podle Adelberta von Chamissa | Chamisso, Tragische Geschichte (1822). http://www.zeno.org/nid/20004647068 |
| `chamisso-trh` | Dobrý obchod v parku | Podle Adelberta von Chamissa | Chamisso, Böser Markt (1833). http://www.zeno.org/Literatur/M/Chamisso,+Adelbert+von/Gedichte/Gedichte+(Ausgabe+letzter+Hand)/Lieder+und+lyrisch+epische+Gedichte/B%C3%B6ser+Markt |
| `aurbacher-salat` | Salát pro koně | Podle Ludwiga Aurbachera | Aurbacher, Seltsames Roßfutter (Ein Volksbüchlein, 1827). http://www.zeno.org/Literatur/M/Aurbacher,+Ludwig/M%C3%A4rchen+und+Sagen/Ein+Volksb%C3%BCchlein/Erster+Theil/2.+Allerlei+erbauliche+und+erg%C3%B6tzliche+Historien/46.+Seltsames+Ro%C3%9Ffutter |
| `aurbacher-zajic` | Sedm Švábů a drak | Podle Ludwiga Aurbachera | Aurbacher, Abenteuer der sieben Schwaben (Ein Volksbüchlein, 1827). http://www.zeno.org/Literatur/M/Aurbacher,+Ludwig/M%C3%A4rchen+und+Sagen/Ein+Volksb%C3%BCchlein/Erster+Theil/3.+Abenteuer+der+sieben+Schwaben/Wie+die+sieben+Schwaben+den+Strau%C3%9F+bestehen |
| `ruckert-stromecek` | Stromek a lepší listy | Podle Friedricha Rückerta | Rückert, Vom Bäumlein, das andere Blätter hat gewollt (1813). http://www.zeno.org/Literatur/M/R%C3%BCckert,+Friedrich/Gedichte/Erz%C3%A4hlungen/F%C3%BCnf+M%C3%A4rlein+zum+Einschl%C3%A4fern+f%C3%BCr+mein+Schwesterlein/Vom+B%C3%A4umlein,+das+andere+Bl%C3%A4tter+hat+gewollt. Sběrač listí je bez určení, v předloze je protižidovská postava. |
| `ruckert-kluk` | Kluk, co se chtěl vézt | Podle Friedricha Rückerta | Rückert, Vom Büblein, das überall mitgenommen hat sein wollen (1813). http://www.zeno.org/Literatur/M/R%C3%BCckert,+Friedrich/Gedichte/Erz%C3%A4hlungen/F%C3%BCnf+M%C3%A4rlein+zum+Einschl%C3%A4fern+f%C3%BCr+mein+Schwesterlein/Vom+B%C3%BCblein,+das+%C3%BCberall+mitgenommen+hat+sein+wollen |
| `ruckert-chidr` | Vždycky to tu bylo | Podle Friedricha Rückerta | Rückert, Chidher (1824). http://www.zeno.org/Literatur/M/R%C3%BCckert,+Friedrich/Gedichte/Erz%C3%A4hlungen/Chidher |
| `hoffmann-lovec` | Zajíc s puškou | Podle Heinricha Hoffmanna | Hoffmann, Die Geschichte vom wilden Jäger (Der Struwwelpeter, 1845). https://www.gutenberg.org/ebooks/24571 |
| `hoffmann-robert` | Robert a deštník | Podle Heinricha Hoffmanna | Hoffmann, Die Geschichte vom fliegenden Robert (Der Struwwelpeter, 1847). https://www.gutenberg.org/ebooks/24571 |
| `storm-hawelmann` | Malý Häwelmann | Podle Theodora Storma | Storm, Der kleine Häwelmann (1849). http://www.zeno.org/Literatur/M/Storm,+Theodor/M%C3%A4rchen+und+Spukgeschichten/Der+kleine+H%C3%A4welmann |
| `morgenstern-plot` | Dům z mezer | Podle Christiana Morgensterna | Morgenstern, Der Lattenzaun (Galgenlieder, 1905). https://www.gutenberg.org/ebooks/33541. Podle předlohy utekl „do Afri- nebo Ameriky“. |
| `morgenstern-kun` | Kůň zvonil u dveří | Podle Christiana Morgensterna | Morgenstern, Der Gaul (Galgenlieder, 1905). https://www.gutenberg.org/ebooks/33541 |
| `morgenstern-kapesnik` | Krásný kapesník | Podle Christiana Morgensterna | Morgenstern, Palmström (Galgenlieder, 1905). https://www.gutenberg.org/ebooks/33541 |
| `ringelnatz-mravenci` | Mravenci do Austrálie | Podle Joachima Ringelnatze | Ringelnatz, Die Ameisen (Die Schnupftabaksdose, 1912). http://www.zeno.org/nid/2000553769X |
| `ringelnatz-vana` | Vana se chlubila | Podle Joachima Ringelnatze | Ringelnatz, Die Badewanne prahlte sehr (Die Schnupftabaksdose, 1912). http://www.zeno.org/nid/20005537800 |
| `tucholsky-syr` | Kde se berou díry v sýru | Podle Kurta Tucholského | Tucholsky, Wo kommen die Löcher im Käse her? (1928). http://www.zeno.org/nid/20005815193 |
| `tucholsky-blecha` | Blecha v dopise | Podle Kurta Tucholského | Tucholsky, Der Floh (1932). https://de.wikisource.org/wiki/Der_Floh |
| `rilke-naprstek` | Náprstek | Podle Rainera Marii Rilka | Rilke, Wie der Fingerhut dazu kam, der liebe Gott zu sein (Geschichten vom lieben Gott, 1900). https://www.gutenberg.org/ebooks/38402 |
| `kafka-kaca` | Filozof a káča | Podle Franze Kafky | Kafka, Der Kreisel (1920, vydáno 1936). https://www.textlog.de/kafka/erzaehlungen/nachlass/der-kreisel |
| `kafka-poseidon` | Bůh moří počítá | Podle Franze Kafky | Kafka, Poseidon (1920, vydáno 1936). https://www.textlog.de/kafka/erzaehlungen/nachlass/poseidon. V předloze Poseidon čeká s projížďkou na konec světa. |
| `ribbeck-hrusky` | Hrušky pana Ribbecka | Podle Theodora Fontana | Fontane, Herr von Ribbeck auf Ribbeck im Havelland (1889). http://www.zeno.org/nid/2000477101X. Zmiňuje smrt starého pána, konec je veselý. Kdyby to vadilo, vynechat. |
| `slunce-dvakrat` | Slunce vyšlo dvakrát | Podle Petera Roseggera | Rosegger, Wie dem Hartl an einem Tage die Sonne zweimal aufging (Waldheimat). http://www.zeno.org/nid/2000554971X |
| `poprve-vlakem` | Poprvé vlakem | Podle Petera Roseggera | Rosegger, Als ich das erstemal auf dem Dampfwagen saß (Waldheimat). http://www.zeno.org/nid/20005549779 |
| `rappelkopf` | Kdo to tu tak křičí | Podle Ferdinanda Raimunda | Raimund, Der Alpenkönig und der Menschenfeind, II. jednání, 8.–11. výstup (1828). http://www.zeno.org/nid/20005522420. Alpenkönig = král horských duchů, česky hráno jako Král Alp. |
| `titus-paruka` | Zrzavý Titus | Podle Johanna Nestroye | Nestroy, Der Talisman, II. jednání, 13.–19. výstup (1840). http://www.zeno.org/Literatur/M/Nestroy,+Johann/Dramen/Der+Talisman/2.+Akt. Hra pokračuje, v závěru si Titus vezme zrzavou Salome. |
| `kuchtik-leon` | Kuchtík, který nesměl lhát | Podle Franze Grillparzera | Grillparzer, Weh dem, der lügt! (1838). http://www.zeno.org/Literatur/M/Grillparzer,+Franz/Dramen/Weh+dem,+der+l%C3%BCgt! |
| `hrabe-telefon` | Hrabě a telefon | Podle Alexandra Rody Rody | Roda Roda, Der Konservative (500 Schwänke). https://www.gutenberg.org/ebooks/70945 |
| `herec-kotrmelec` | Slavný herec | Podle Alexandra Rody Rody | Roda Roda, Der Künstler (500 Schwänke). https://www.gutenberg.org/ebooks/70945 |
| `heidi-kotata` | Kdo to mňouká | Podle Johanny Spyri | Spyri, Heidis Lehr- und Wanderjahre (1880). https://www.gutenberg.org/ebooks/7500 |
| `heidi-housky` | Housky ve skříni | Podle Johanny Spyri | Spyri, Heidis Lehr- und Wanderjahre (1880). https://www.gutenberg.org/ebooks/7500 |
| `kniha-o-svete` | Kniha o světě | Podle Lisy Wenger | Lisa Wenger, Das neue Buch (Amoralische Fabeln, 1920). https://www.gutenberg.org/ebooks/64541 |
| `vyprava-rybnik` | Výprava k rybníku | Podle Lisy Wenger | Lisa Wenger, Wie der Binsenteich erforscht wurde (Amoralische Fabeln, 1920). https://www.gutenberg.org/ebooks/64541. Ta neznámá zelená zvířata jsou žáby. |
| `andersen-skokani` | Kdo vyskočí nejvýš | Podle H. C. Andersena | Andersen, Springfyrene (1845). https://www.gutenberg.org/ebooks/27200 |
| `andersen-limec` | Vychloubačný límec | Podle H. C. Andersena | Andersen, Flipperne (1848). https://www.gutenberg.org/ebooks/27200 |
| `andersen-drevak` | Vrána v dřeváku | Podle H. C. Andersena | Andersen, Klods-Hans (1855). https://www.gutenberg.org/ebooks/19163 |
| `andersen-sneci` | Šneci pod lopuchem | Podle H. C. Andersena | Andersen, Den lykkelige Familie (1847). https://www.gutenberg.org/ebooks/27200 |
| `holberg-kamen` | Maminka není kámen | Podle Ludviga Holberga | Holberg, Erasmus Montanus, II. jednání (1723, tisk 1731). https://www.gutenberg.org/ebooks/5749 |
| `holberg-mouchy` | Hlava plná much | Podle Ludviga Holberga | Holberg, Jeppe paa Bjerget, II. jednání (1722). https://www.gutenberg.org/ebooks/5749. Historka, kterou v komedii vypráví doktor. Přímé řeči jsou doplněné podle děje. |
| `holberg-retez` | Zlatý řetěz a velká hlava | Podle Ludviga Holberga | Holberg, Jeppe paa Bjerget, II. jednání (1722). https://www.gutenberg.org/ebooks/5749 |
| `ewald-pokladnicka` | Prasátko v kleci | Podle Carla Ewalda | Ewald, Min lille Dreng (1899). https://www.gutenberg.org/ebooks/35543. V předloze je klec postavená v ložnici, z čeho, se neříká. |
| `ewald-svatba` | Kolik bude dětí | Podle Carla Ewalda | Ewald, Min lille Dreng (1899). https://www.gutenberg.org/ebooks/35543 |
| `asbjornsen-toporko` | Dobrý den, topůrko | Podle Asbjørnsena a Moea | Asbjørnsen, God dag, mann! Økseskaft (Norske Folke-Eventyr, 1871). https://www.gutenberg.org/ebooks/36385 |
| `asbjornsen-kocka` | Velká kočka pod kamny | Podle Asbjørnsena a Moea | Asbjørnsen a Moe, Kjetta på Dovre (1852). https://www.gutenberg.org/ebooks/8933 |
| `asbjornsen-namluvy` | Jeden nový rukáv | Podle Asbjørnsena a Moea | Asbjørnsen a Moe, Hvorledes en gikk ut på frieri (1852). https://www.gutenberg.org/ebooks/8933 |
| `asbjornsen-troll` | Troll a bílý kámen | Podle Asbjørnsena a Moea | Asbjørnsen a Moe, Askeladden som kappåt med trollet (1843). https://www.gutenberg.org/ebooks/8933. Příběh končí dřív, před závodem v jídle. |
| `asbjornsen-medved-ocas` | Proč má medvěd krátký ocas | Podle Asbjørnsena a Moea | Asbjørnsen a Moe, Hvorfor bjørnen er stubbrumpet (1841). https://www.gutenberg.org/ebooks/8933 |
| `bjornson-skala` | Jak se oblékala skála | Podle Bjørnstjerna Bjørnsona | Bjørnson, Arne, 1. kapitola (1859). https://www.gutenberg.org/ebooks/35246 |
| `snorri-rukavice` | Nocleh v rukavici | Podle Snorriho Sturlusona | Snorri Sturluson, Edda, Gylfiho oblouznění (kolem 1220). https://www.gutenberg.org/ebooks/18947 |
| `snorri-zavody` | Zkouška u krále obrů | Podle Snorriho Sturlusona | Snorri Sturluson, Edda, Gylfiho oblouznění (kolem 1220). https://www.gutenberg.org/ebooks/18947 |
| `snorri-nohy` | Ženich podle nohou | Podle Snorriho Sturlusona | Snorri Sturluson, Edda, Řeč o básnictví (kolem 1220). https://www.gutenberg.org/ebooks/18947 |
| `lagerlof-smaland` | Svatý Petr a kopce | Podle Selmy Lagerlöfové | Lagerlöfová, Podivuhodná cesta Nilse Holgerssona, vyprávění malého Matse o Smålandu (1906). https://www.gutenberg.org/ebooks/10935 |
| `strindberg-klavir` | Klavír na dně moře | Podle Augusta Strindberga | Strindberg, Det stora grussållet (Sagor, 1903). https://www.gutenberg.org/ebooks/6694. Kdo z dětí mluví o mořské panně, předloha neurčuje. |
| `topelius-briza` | Bříza a hvězda | Podle Zachrise Topelia | Topelius, Björken och stjernan (Läsning för barn, 1870. léta). https://www.gutenberg.org/ebooks/49201 |
| `topelius-kalhoty` | Dědečkovy kalhoty | Podle Zachrise Topelia | Topelius, Bikku Matti (Läsning för barn). https://www.gutenberg.org/ebooks/49201 |
| `lonnrot-sampo` | Kovář a kouzelný mlýnek | Podle Kalevaly Eliase Lönnrota | Lönnrot, Kalevala, 10. zpěv (1849). https://www.gutenberg.org/ebooks/5186 |
| `kivi-abeceda` | Sedm bratrů a abeceda | Podle Aleksise Kiviho | Kivi, Seitsemän veljestä, 3. kapitola (1870). https://www.gutenberg.org/ebooks/79566. V předloze umí ostatní o pár písmen víc a nejmladší už slabikuje. |
| `prvni-lampa` | První lampa ve vsi | Podle Juhaniho Aha | Juhani Aho, Siihen aikaan kuin isä lampun osti (1883). https://www.gutenberg.org/ebooks/5336. Text v anglickém překladu When Father Brought Home the Lamp (Stories by Foreign Authors: Scandinavian). |
| `opice-lucerna` | Opice a kouzelná lucerna | Podle J.-P. Clarise de Florian | Jean-Pierre Claris de Florian: Le Singe qui montre la lanterne magique, Fables II, 7 (1792). https://www.gutenberg.org/ebooks/58251 |
| `krtek-baba` | Krtek hraje na slepou bábu | Podle J.-P. Clarise de Florian | Jean-Pierre Claris de Florian: La Taupe et les Lapins, Fables I, 18 (1792). https://www.gutenberg.org/ebooks/58251 |
| `orech-slupka` | Opička a ořech | Podle J.-P. Clarise de Florian | Jean-Pierre Claris de Florian: La Guenon, le Singe et la Noix, Fables IV, 12 (1792). https://www.gutenberg.org/ebooks/58251 |
| `slepy-chromy` | Slepý a chromý | Podle J.-P. Clarise de Florian | Jean-Pierre Claris de Florian: L’Aveugle et le Paralytique, Fables I, 20 (1792). https://www.gutenberg.org/ebooks/58251 |
| `domecek-karty` | Domeček z karet | Podle J.-P. Clarise de Florian | Jean-Pierre Claris de Florian: Le Château de cartes, Fables II, 12 (1792). https://www.gutenberg.org/ebooks/58251 |
| `pes-zalud` | Pejsek v žaludu | Podle Madame d’Aulnoy | Madame d’Aulnoy: La Chatte blanche (Bílá kočka), 1698. https://www.gutenberg.org/ebooks/18368. Jen první ze tří úkolů, vyprávění končí dřív než předloha. |
| `princ-nos` | Princ s dlouhým nosem | Podle Leprince de Beaumont | J.-M. Leprince de Beaumont: Le Prince Désir et la princesse Mignonne, Magasin des enfants (1756). https://www.gutenberg.org/ebooks/503. Blue Fairy Book: Prince Hyacinth and the Dear Little Princess, s uvedenou autorkou. |
| `mlyn-cornille` | Tajemství starého mlýna | Podle Alphonse Daudeta | Alphonse Daudet: Le Secret de maître Cornille, Lettres de mon moulin (1869). https://www.gutenberg.org/ebooks/11770 |
| `prefekt-les` | Pan podprefekt v lese | Podle Alphonse Daudeta | Alphonse Daudet: Le Sous-préfet aux champs, Lettres de mon moulin (1869). https://www.gutenberg.org/ebooks/11770 |
| `kejklir-kaple` | Kejklíř v klášteře | Podle Anatola France | Anatole France: Le Jongleur de Notre-Dame, L’Étui de nacre (1892). https://www.gutenberg.org/ebooks/58099 |
| `pav-zenich` | Páv čeká nevěstu | Podle Julese Renarda | Jules Renard: Le Paon, Histoires naturelles (1896). https://www.gutenberg.org/ebooks/44255 |
| `lovec-obrazku` | Lovec obrázků | Podle Julese Renarda | Jules Renard: Le Chasseur d’images, Histoires naturelles (1896). https://www.gutenberg.org/ebooks/44255 |
| `destnik-pojistka` | Propálený deštník | Podle Guye de Maupassanta | Guy de Maupassant: Le Parapluie (1884). https://www.gutenberg.org/ebooks/3090 |
| `simonuv-tata` | Šimonův táta | Podle Guye de Maupassanta | Guy de Maupassant: Le Papa de Simon (1879). https://www.gutenberg.org/ebooks/3090. Vynecháno, že se Šimon chtěl utopit. |
| `tanec-pokladnik` | Jak král vybral pokladníka | Podle Voltaira | Voltaire: Zadig, kapitola La Danse (1747, kapitola vyšla později). https://www.gutenberg.org/ebooks/35595 |
| `slepci-barvy` | Slepci a barvy | Podle Voltaira | Voltaire: Petite digression (Les aveugles juges des couleurs), 1766. https://www.gutenberg.org/ebooks/35595 |
| `kniha-siria` | Kniha od obra ze Siria | Podle Voltaira | Voltaire: Micromégas (1752). https://www.gutenberg.org/ebooks/30123 |
| `ples-motylku` | Ples u okna | Podle George Sandové | George Sandová: La Fée aux gros yeux, Contes d’une grand-mère (1876). https://www.gutenberg.org/ebooks/12338 |
| `vitr-ruze` | Vítr a první růže | Podle George Sandové | George Sandová: Ce que disent les fleurs, Contes d’une grand-mère (1876). https://www.gutenberg.org/ebooks/12338 |
| `cesta-den-navic` | Den navíc | Podle Julese Verna | Jules Verne: Le Tour du monde en quatre-vingts jours (1873). https://www.gutenberg.org/ebooks/103 |
| `zofinka-kadere` | Žofinka chce kadeře | Podle hraběnky de Ségur | Hraběnka de Ségur: Les Malheurs de Sophie, kap. Les cheveux mouillés (1858). https://www.gutenberg.org/ebooks/15058 |
| `zofinka-oboci` | Ostříhané obočí | Podle hraběnky de Ségur | Hraběnka de Ségur: Les Malheurs de Sophie, kap. Les sourcils coupés (1858). https://www.gutenberg.org/ebooks/15058 |
| `zebry-normandie` | Zebry v Normandii | Podle Alphonse Allaise | Alphonse Allais: Les Zèbres, À se tordre (1891). https://www.gutenberg.org/ebooks/13834 |
| `zmrzla-slova` | Zmrzlá slova | Podle Françoise Rabelaise | François Rabelais: Le Quart Livre, kap. 55 a 56 (1552). https://www.gutenberg.org/ebooks/1200 |
| `lahvicky-rosa` | Cesta na Měsíc | Podle Cyrana z Bergeracu | Cyrano z Bergeracu: L’Autre Monde, États et empires de la Lune (1657). https://www.gutenberg.org/ebooks/74000 |
| `ulenspiegel-ul` | Ulenspiegel v úlu | Podle Charlese De Costera | Charles De Coster: La Légende d’Ulenspiegel, kniha I, kap. 19 (1867). https://www.gutenberg.org/ebooks/38247 |
| `modry-ptak` | Modrý pták | Podle Maurice Maeterlincka | Maurice Maeterlinck: L’Oiseau bleu (1908). https://www.gutenberg.org/ebooks/8606 |
| `nespokojeny-kamenik` | Nespokojený kameník | Podle Multatuliho | Multatuli: Max Havelaar, kap. 11 (1860), příběh o japonském kameníkovi. https://www.gutenberg.org/ebooks/70128. Multatuli sám uvádí, že námět četl u Jeronima (W. R. van Hoëvell). |
| `boty-zavod` | Boty na útěk | Podle Erasma Rotterdamského | Erasmus Rotterdamský: Colloquia, Convivium fabulosum (1524). https://www.gutenberg.org/ebooks/14031 |
| `mirumilovni-mravenci` | Mírumilovní mravenci | Podle Frederika van Eedena | Frederik van Eeden: De kleine Johannes, kap. 4 (1887). https://www.gutenberg.org/ebooks/40656. V předloze zničili dvanáct mravenišť a táhnou na třinácté, ještě další čtyři hlavu mají. Vynecháno, jak mravenci prvního učitele rozkousali. |
| `vlk-abeceda` | Vlk ve škole | Podle Marie de France | Marie de France: Bajky, De prestre et de lou (konec 12. století). https://archive.org/details/posiesdemariede02frangoog |
| `mys-dalekohled` | Obluda na Měsíci | Podle Jeana de La Fontaina | Jean de La Fontaine: Bajky, kniha VII, Zvíře na Měsíci (1678). https://www.gutenberg.org/ebooks/7241 |
| `krysa-syr` | Krysa poustevnice | Podle Jeana de La Fontaina | Jean de La Fontaine: Bajky, kniha VII, Krysa, která se vzdala světa (1678). https://www.gutenberg.org/ebooks/7241 |
| `sarlatan-osel` | Osel řečníkem | Podle Jeana de La Fontaina | Jean de La Fontaine: Bajky, kniha VI, Šarlatán (1668). https://www.gutenberg.org/ebooks/7241. Anglický překlad píše dvacet let, francouzský originál deset (dix ans). Podobná anekdota se vypráví i na východě. |
| `perly-ropuchy` | Perly a ropuchy | Podle Charlese Perraulta | Charles Perrault: Pohádky, Víly (1697). https://www.gutenberg.org/ebooks/29021 |
| `riquet-chocholka` | Riquet s chocholkou | Podle Charlese Perraulta | Charles Perrault: Pohádky, Riquet s chocholkou (1697). https://www.gutenberg.org/ebooks/29021. Předloha říká, že i ona mohla dát krásu tomu, koho má ráda, a dodává, že podle některých to nebylo kouzlo, ale láska. |
| `uzeny-sled` | Uzený sleď | Podle Charlese Crose | Charles Cros: Le Hareng saur (Santalová truhlička, 1873). https://fleursdumal.nl/mag/charles-cros-le-hareng-saur |
| `hracka-mriz` | Hračka za mříží | Podle Charlese Baudelaira | Charles Baudelaire: Le Joujou du pauvre (Malé básně v próze, 1869). https://fr.wikisource.org/wiki/Le_Joujou_du_pauvre |
| `hruska-smrt` | Smrt na hrušce | Podle Charlese Deulina | Charles Deulin: Le Poirier de Misère (Pohádky od piva, 1868). https://fr.wikisource.org/wiki/Le_Poirier_de_Mis%C3%A8re. V předloze Smrt slíbí nepřijít, dokud ji Bída třikrát nezavolá, proto je bída pořád na světě. |
| `roztrzity-menalkas` | Roztržitý pán | Podle Jeana de La Bruyèra | Jean de La Bruyère: Charaktery, O člověku, Ménalque (1691). https://www.gutenberg.org/ebooks/46633 |
| `bily-kos` | Bílý kos | Podle Alfreda de Musseta | Alfred de Musset: Histoire d’un merle blanc (1842). https://www.gutenberg.org/ebooks/74669 |
| `jerab-noha` | Jeřáb na jedné noze | Podle Giovanniho Boccaccia | Giovanni Boccaccio: Dekameron, šestý den, čtvrtá novela (asi 1353). https://www.gutenberg.org/ebooks/23700 |
| `pekar-vino` | Pekařovo víno | Podle Giovanniho Boccaccia | Giovanni Boccaccio: Dekameron, šestý den, druhá novela (asi 1353). https://www.gutenberg.org/ebooks/23700. V předloze pekař řekne doslova, že ho pán poslal k řece Arno. |
| `petr-tunak` | Rybář Petr a tuňák | Podle Giovanniho Straparoly | Giovanni Straparola: Líbezné noci, třetí noc, první pohádka (1550). https://www.gutenberg.org/ebooks/75257. Jen začátek. Pokračování předlohy se pro děti nehodí. |
| `platno-socha` | Vardiello prodává plátno | Podle Giambattisty Basileho | Giambattista Basile: Pentameron, první den, čtvrtá pohádka (1634). https://www.gutenberg.org/ebooks/2198. Podobnou příhodu má i jiný lidový hlupák (Giufà). |
| `cukrovy-zenich` | Ženich z cukru | Podle Giambattisty Basileho | Giambattista Basile: Pentameron, pátý den, Pintosmalto (1636). https://www.gutenberg.org/ebooks/2198. Jen začátek pohádky, dál mu ženicha unese královna a Betta ho najde. |
| `pinocchio-nos` | Pinocchio a nos | Podle Carla Collodiho | Carlo Collodi: Pinocchiova dobrodružství, kapitola 17 a 18 (1883). https://www.gutenberg.org/ebooks/16865 |
| `pinocchio-pole` | Pole zázraků | Podle Carla Collodiho | Carlo Collodi: Pinocchiova dobrodružství, kapitola 18 a 19 (1883). https://www.gutenberg.org/ebooks/16865 |
| `pinocchio-hrusky` | Tři hrušky | Podle Carla Collodiho | Carlo Collodi: Pinocchiova dobrodružství, kapitola 7 (1883). https://www.gutenberg.org/ebooks/16865 |
| `zednicek-pohovka` | Bílé skvrny na pohovce | Podle Edmonda De Amicise | Edmondo De Amicis: Srdce, Zedníček (1886). https://www.gutenberg.org/ebooks/28961. V předloze to otec Enricovi vysvětlí v dopise. |
| `nocni-pisar` | Noční pomocník | Podle Edmonda De Amicise | Edmondo De Amicis: Srdce, Malý florentský písař (1886). https://www.gutenberg.org/ebooks/28961. Končí dřív. V předloze se chlapec unaví, otec se na něj zlobí a nakonec vše zjistí. |
| `giufa-dvere` | Přitáhni dveře | Podle Giuseppa Pitrèho | Giuseppe Pitrè: Fiabe novelle e racconti popolari siciliani, Giufà (1875), v překladu T. F. Cranea. https://www.gutenberg.org/ebooks/23634 |
| `chytry-sedlak` | Stokrát králova tvář | Podle Laury Gonzenbachové | Laura Gonzenbachová: Sicilianische Märchen, č. 50 (1870), v překladu T. F. Cranea. https://www.gutenberg.org/ebooks/23634. Čtvrtou minci (pro ženu) předloha má také, v textu je vynechaná. |
| `opice-sachy` | Opice a šachy | Podle Baldassara Castigliona | Baldassare Castiglione: Dvořan, kniha druhá (1528). https://www.gutenberg.org/ebooks/67799 |
| `mesic-ztraty` | Co se ztratí, je na Měsíci | Podle Ludovika Ariosta | Ludovico Ariosto: Zuřivý Roland, zpěv 34 (1532). https://www.gutenberg.org/ebooks/615 |
| `prodavac-kalendaru` | Prodavač kalendářů | Podle Giacoma Leopardiho | Giacomo Leopardi: Morální dílka, Rozhovor prodavače kalendářů s chodcem (1834). https://www.gutenberg.org/ebooks/52356 |
| `sepie-inkoust` | Jak se sépie naučila psát | Podle Ercola Luigiho Morselliho | Ercole Luigi Morselli: Bajky pro dnešní krále, Soutěživost (1909). https://www.gutenberg.org/ebooks/62090 |
| `dva-skromni` | Kdo je skromnější | Podle Ercola Luigiho Morselliho | Ercole Luigi Morselli: Bajky pro dnešní krále, Pokora (1909). https://www.gutenberg.org/ebooks/62090 |
| `misirizzi` | Vstávající lahvička | Podle Ercola Luigiho Morselliho | Ercole Luigi Morselli: Bajky pro dnešní krále, Naděje (1909). https://www.gutenberg.org/ebooks/62090 |
| `vlk-gubbio` | Vlk z Gubbia | Podle Ugolina da Montegiorgio | Ugolino da Montegiorgio: Květinky svatého Františka, kapitola 21 (14. století). https://archive.org/details/littleflowersofs00okeyuoft. Autorství: latinský základ Květinek se připisuje bratru Ugolinovi, italský překladatel je neznámý. |
| `masseo-krizovatka` | Kterou cestou jít | Podle Ugolina da Montegiorgio | Ugolino da Montegiorgio: Květinky svatého Františka, kapitola 11 (14. století). https://archive.org/details/littleflowersofs00okeyuoft. Autorství viz předchozí řádek. |
| `dante-kovar` | Dante u kováře | Podle Franca Sacchettiho | Franco Sacchetti: Trecentonovelle, novela 114 (konec 14. století). https://elfinspell.com/Sacchetti.html |
| `drevena-ryba` | Dřevěná ryba | Podle Franca Sacchettiho | Franco Sacchetti: Trecentonovelle, novela 216 (konec 14. století). https://elfinspell.com/Sacchetti.html |
| `dzban-dima` | Drátař ve džbánu | Podle Luigiho Pirandella | Luigi Pirandello: La giara (1909). https://sololibri.net/La-giara-riassunto-analisi-novella-Pirandello.html. Děj ověřen v několika shrnutích, plný text se nepodařilo stáhnout. |
| `zelva-hvezdy` | Želva na zádech | Podle Trilussy | Trilussa: La tartaruga (Ommini e bbestie, 1914). https://sololibri.net/La-tartaruga-di-Trilussa-significato-analisi-poesia.html. Želva v předloze říká, že než umře, uvidí hvězdy. Zmínka o smrti je vynechaná. |
| `fotky-napadnici` | Fotky nápadníků | Podle Vamby | Vamba: Deník Gian Burrascy, 8. a 9. října (1907). https://it.wikisource.org/wiki/Il_giornalino_di_Gian_Burrasca/8_ottobre |
| `vlci-boby` | Hořké boby | Podle Juana Manuela | Juan Manuel: Hrabě Lucanor, příklad 10 (1335). https://www.gutenberg.org/ebooks/65738 |
| `koroptve-toledo` | Koroptve pana Illána | Podle Juana Manuela | Juan Manuel: Hrabě Lucanor, příklad 11 (1335). https://www.gutenberg.org/ebooks/65738 |
| `hadka-posunky` | Hádka beze slov | Podle Juana Ruize | Juan Ruiz z Hity: Kniha dobré lásky, sloky 47 až 63 (1330). https://www.gutenberg.org/ebooks/16625 |
| `cena-oliv` | Kolik budou stát olivy | Podle Lopeho de Rueda | Lope de Rueda: Paso sedmé, Olivy (1567). https://biblioteca-antologica.org/es/wp-content/uploads/2017/09/RUEDA-Pasos.pdf. V předloze rodiče dceru i bijí, to je vynechané. Cena „čtrnáct nebo patnáct dineros“ je zkrácená. |
| `pribeh-u-vecere` | Příběh u večeře | Podle Baltasara del Alcázar | Baltasar del Alcázar: Veselá večeře (16. století). https://www.gutenberg.org/ebooks/65880 |
| `kozy-reka` | Tři sta koz | Podle Miguela de Cervantes | Miguel de Cervantes: Důmyslný rytíř don Quijote, díl první, kapitola 20 (1605). https://www.gutenberg.org/ebooks/996 |
| `pet-cepicek` | Pět čepiček | Podle Miguela de Cervantes | Miguel de Cervantes: Důmyslný rytíř don Quijote, díl druhý, kapitola 45 (1615). https://www.gutenberg.org/ebooks/996 |
| `hul-mince` | Hůl u soudu | Podle Miguela de Cervantes | Miguel de Cervantes: Důmyslný rytíř don Quijote, díl druhý, kapitola 45 (1615). https://www.gutenberg.org/ebooks/996 |
| `dreveny-kun` | Dřevěný kůň | Podle Miguela de Cervantes | Miguel de Cervantes: Důmyslný rytíř don Quijote, díl druhý, kapitola 41 (1615). https://www.gutenberg.org/ebooks/996. Končí dřív, na konci v předloze v koni bouchnou rachejtle. |
| `kocouri-rozen` | Svědomití kocouři | Podle Félixe Maríi Samaniega | Félix María Samaniego: Bajky, Svědomití kocouři (1781). https://www.gutenberg.org/ebooks/55206 |
| `pes-nil` | Pes u Nilu | Podle Félixe Maríi Samaniega | Félix María Samaniego: Bajky, Pes a krokodýl (1781). https://www.gutenberg.org/ebooks/55206. Starší verzi má i římský bajkář Phaedrus. |
| `osel-fletna` | Osel a flétna | Podle Tomáse de Iriarte | Tomás de Iriarte: Literární bajky, Osel flétnista (1782). https://www.gutenberg.org/ebooks/29497 |
| `vejce-ostrov` | Kdo přivezl slepice | Podle Tomáse de Iriarte | Tomás de Iriarte: Literární bajky, Vejce (1782). https://www.gutenberg.org/ebooks/29497 |
| `ptacek-kabatek` | Drzý ptáček | Podle Fernán Caballero | Fernán Caballero: Kouzelné pohádky, El pícaro pajarillo (19. století). https://biblioteca-antologica.org/es/wp-content/uploads/2020/09/CABALLERO-Cuentos-.pdf. V předloze ptáčka předtím oškubou a usmaží, to je vynechané. Autorka se jmenovala Cecilia Böhl de Faber. |
| `zaba-buhda` | Když Bůh dá | Podle Fernán Caballero | Fernán Caballero: Dětské nábožné pohádky, Si Dios quiere (19. století). https://biblioteca-antologica.org/es/wp-content/uploads/2020/09/CABALLERO-Cuentos-.pdf |
| `ukradene-dyne` | Ukradené dýně | Podle Pedra Antonia de Alarcón | Pedro Antonio de Alarcón: El libro talonario (1877). https://www.gutenberg.org/ebooks/15532 |
| `mysak-perez` | Myšák Pérez | Podle Luise Colomy | Luis Coloma: Myšák Pérez (1894). https://www.gutenberg.org/ebooks/29447. Jen první polovina příběhu. |
| `tady-jsem` | Tady jsem | Podle Eçy de Queirós | José Maria Eça de Queirós: O suave milagre, Povídky (1898). https://www.gutenberg.org/ebooks/31347 |
| `jehla-nit` | Jehla a nit | Podle Machada de Assis | Machado de Assis: Um apólogo (Várias histórias, 1896). https://www.portalsaofrancisco.com.br/?p=121147 |
| `zelva-obri` | Obří želva | Podle Horacia Quirogy | Horacio Quiroga: Pohádky z pralesa, Obří želva (1918). https://www.gutenberg.org/ebooks/46051. Muž želvu předtím zachránil před jaguárem. Končí těsně před tím, než dojdou. |
| `plamenak-puncochy` | Punčochy pro plameňáky | Podle Horacia Quirogy | Horacio Quiroga: Pohádky z pralesa, Punčochy plameňáků (1918). https://www.gutenberg.org/ebooks/46051 |
| `princezna-hvezda` | Princezna a hvězda | Podle Rubéna Daría | Rubén Darío: A Margarita Debayle (1908). https://www.gutenberg.org/ebooks/51569 |
| `stir-sperk` | Štír bratra Gómeze | Podle Ricarda Palmy | Ricardo Palma: El alacrán de fray Gómez, Tradiciones peruanas (1889). https://www.textos.info/ricardo-palma/el-alacran-de-fray-gomez |
| `ruzove-strevicky` | Růžové střevíčky | Podle Josého Martího | José Martí: Los zapaticos de rosa, časopis Zlatý věk (1889). https://www.gutenberg.org/ebooks/19898 |
| `simon-hlupacek` | Šimon hlupáček | Podle Rafaela Pomba | Rafael Pombo: Simón el bobito, Cuentos pintados (1867). https://es.wikisource.org/wiki/Sim%C3%B3n_el_bobito. Pombo vyšel z anglické říkanky Simple Simon. |
| `chuda-starenka` | Chudá stařenka | Podle Rafaela Pomba | Rafael Pombo: La pobre viejecita, Cuentos pintados (1867). https://es.wikisource.org/wiki/La_pobre_viejecita. Báseň končí tím, že stařenka zemře a zůstane po ní zlato, domy a osm koček. Vynecháno. |
| `kohout-chanticleer` | Kohout a zavřené oči | Podle Geoffreyho Chaucera | Geoffrey Chaucer: Canterburské povídky, Vyprávění kněze jeptišek (asi 1390). https://www.gutenberg.org/ebooks/2383 |
| `mec-kamen` | Meč v kameni | Podle Thomase Maloryho | Thomas Malory: Artušova smrt, kniha první (1485). https://www.gutenberg.org/ebooks/1251 |
| `klubko-osel` | Klubko s oslí hlavou | Podle Williama Shakespeara | William Shakespeare: Sen noci svatojánské (1595). https://www.gutenberg.org/ebooks/1514 |
| `robinson-lod` | Moc těžká loď | Podle Daniela Defoea | Daniel Defoe: Robinson Crusoe (1719). https://www.gutenberg.org/ebooks/521 |
| `robinson-papousek` | Kdo volá Robinsona | Podle Daniela Defoea | Daniel Defoe: Robinson Crusoe (1719). https://www.gutenberg.org/ebooks/521 |
| `kozel-vousy` | Kozel bez vousů | Podle Johna Gaye | John Gay: Bajky, Kozel bez vousů (1727). https://www.gutenberg.org/ebooks/10587 |
| `krocan-mravenec` | Krůta a mravenec | Podle Johna Gaye | John Gay: Bajky, Krůta a mravenec (1727). https://www.gutenberg.org/ebooks/10587 |
| `slon-knihy` | Slon v knihkupectví | Podle Johna Gaye | John Gay: Bajky, Slon a knihkupec (1727). https://www.gutenberg.org/ebooks/10587. Slon v předloze říká, že nechá lidi kritizovat lidi, protože závist je lepší ostruha než plat. |
| `gilpin-jizda` | Jak jel pan Gilpin na výlet | Podle Williama Cowpera | William Cowper: Zábavná historie Johna Gilpina (1782). https://www.gutenberg.org/ebooks/23753 |
| `studanka-keyne` | Studánka svaté Keyny | Podle Roberta Southeyho | Robert Southey: The Well of St. Keyne (1798). https://rpo.library.utoronto.ca/content/well-st-keyne |
| `bruce-pavouk` | Král a pavouk | Podle Waltera Scotta | Walter Scott: Dědečkovy povídky (Tales of a Grandfather, 1828). https://archive.org/details/talesofgrandfath01scotiala |
| `pecene-sele` | Jak se objevilo pečené sele | Podle Charlese Lamba | Charles Lamb: Pojednání o pečeném seleti, Eliovy eseje (1823). https://www.gutenberg.org/ebooks/10343 |
| `andel-jmena` | Anděl se seznamem | Podle Leigha Hunta | Leigh Hunt: Abou Ben Adhem (1834). https://www.poetryfoundation.org/poems/44433/abou-ben-adhem |
| `rybi-kostka` | Kouzelná rybí kostička | Podle Charlese Dickense | Charles Dickens: Prázdninový románek, Kouzelná rybí kostička (1868). https://www.gutenberg.org/ebooks/23344 |
| `scrooge-krocan` | Ráno pana Scrooge | Podle Charlese Dickense | Charles Dickens: Vánoční koleda, poslední sloka (1843). https://www.gutenberg.org/ebooks/46. Předchozí noc s duchy je jen naznačená. |
| `sova-kocicka` | Sova a kočička | Podle Edwarda Leara | Edward Lear: Nonsense Songs, The Owl and the Pussy-cat (1871). https://www.gutenberg.org/ebooks/13650 |
| `reseto-more` | Na moři v řešetu | Podle Edwarda Leara | Edward Lear: Nonsense Songs, The Jumblies (1871). https://www.gutenberg.org/ebooks/13650 |
| `lehka-princezna` | Princezna, která nic nevážila | Podle George MacDonalda | George MacDonald: Lehká princezna (1864). https://www.gutenberg.org/ebooks/697. Jen začátek pohádky. |
| `zavod-dokola` | Závod dokola | Podle Lewise Carrolla | Lewis Carroll: Alenka v říši divů, kapitola 3 (1865). https://www.gutenberg.org/ebooks/11 |
| `nenarozeniny` | Dárek k nenarozeninám | Podle Lewise Carrolla | Lewis Carroll: Za zrcadlem, kapitola 6 (1871). https://www.gutenberg.org/ebooks/12 |
| `beh-na-miste` | Běh na místě | Podle Lewise Carrolla | Lewis Carroll: Za zrcadlem, kapitola 2 (1871). https://www.gutenberg.org/ebooks/12 |
| `dve-sirky` | Dvě sirky | Podle Roberta Louise Stevensona | Robert Louis Stevenson: Bajky, Dvě sirky (1896). https://www.gutenberg.org/ebooks/343 |
| `tahouni-ostrov` | Vznešení koně | Podle Roberta Louise Stevensona | Robert Louis Stevenson: Bajky, Tahouni a jezdecký kůň (1896). https://www.gutenberg.org/ebooks/343 |
| `strycek-obraz` | Strýček Podger věší obraz | Podle Jeroma K. Jeroma | Jerome K. Jerome: Tři muži ve člunu, kapitola 3 (1889). https://www.gutenberg.org/ebooks/308 |
| `vsechny-nemoci` | Všechny nemoci | Podle Jeroma K. Jeroma | Jerome K. Jerome: Tři muži ve člunu, kapitola 1 (1889). https://www.gutenberg.org/ebooks/308 |
| `pan-vsech-panu` | Pán všech pánů | Podle Josepha Jacobse | Joseph Jacobs: Anglické pohádky, Master of All Masters (1890). https://www.gutenberg.org/ebooks/7439. Vymyšlená slova jsou přeložená volně, v předloze jsou to nesmysly (barnacle, squibs and crackers, white-faced simminy). |
| `prigio-chytry` | Princ, který byl moc chytrý | Podle Andrewa Langa | Andrew Lang: Princ Prigio (1889). https://www.gutenberg.org/ebooks/21935 |
| `velbloud-hrb` | Jak přišel velbloud k hrbu | Podle Rudyarda Kiplinga | Rudyard Kipling: Bajky a nebajky (Just So Stories), Jak přišel velbloud k hrbu (1902). https://www.gutenberg.org/ebooks/2781. V originálu velbloud říká „Humph“, slovní hříčka s hump, hrb. |
| `nosorozec-drobky` | Proč má nosorožec sklady | Podle Rudyarda Kiplinga | Rudyard Kipling: Bajky a nebajky (Just So Stories), Jak přišel nosorožec ke své kůži (1902). https://www.gutenberg.org/ebooks/2781 |
| `slune-chobot` | Zvědavé slůně | Podle Rudyarda Kiplinga | Rudyard Kipling: Bajky a nebajky (Just So Stories), Slůně (1902). https://www.gutenberg.org/ebooks/2781 |
| `prani-krasa` | Krásní jako den | Podle Edith Nesbitové | Edith Nesbitová: Pět dětí a skřítek, kapitola 1 (1902). https://www.gutenberg.org/ebooks/778 |
| `spolek-rysavcu` | Spolek ryšavců | Podle Arthura Conana Doyla | Arthur Conan Doyle: Dobrodružství Sherlocka Holmese, Spolek ryšavců (1891). https://www.gutenberg.org/ebooks/1661 |
| `drak-basnik` | Drak, který nechtěl bojovat | Podle Kennetha Grahama | Kenneth Grahame: Dream Days, Zdráhavý drak (1898). https://www.gutenberg.org/ebooks/35187 |
| `zabak-auto` | Žabák a první auto | Podle Kennetha Grahama | Kenneth Grahame: Žabákova dobrodružství (Vítr ve vrbách), kapitola 2 (1908). https://www.gutenberg.org/ebooks/27805 |
| `krejci-mysi` | Krejčí z Gloucesteru | Podle Beatrix Potterové | Beatrix Potterová: Krejčí z Gloucesteru (1903). https://www.gutenberg.org/ebooks/572. Krejčí myši pustil zpod šálků, kam je zavřel kocour Simpkin. |
| `pani-tiggy` | Prádelna v kopci | Podle Beatrix Potterové | Beatrix Potterová: Paní Tiggy-Winkle (1905). https://www.gutenberg.org/ebooks/572 |
| `petruv-stin` | Petrův stín | Podle Jamese Matthewa Barrieho | James Matthew Barrie: Petr Pan a Wendy, kapitola 3 (1911). https://www.gutenberg.org/ebooks/16 |
| `mluvici-kocour` | Kocour Tobermory | Podle Sakiho | Saki: Clovisova kronika, Tobermory (1911). https://www.gutenberg.org/ebooks/3688. Jen první část povídky, konec předlohy je pro kocoura smutný. |
| `otevrene-okno` | Otevřené okno | Podle Sakiho | Saki: Beasts and Super-Beasts, Otevřené okno (1914). https://www.gutenberg.org/ebooks/269 |
| `pyecraft-vaha` | Jak pan Pyecraft zhubl | Podle Herberta George Wellse | Herbert George Wells: Pravda o Pyecraftovi (1903). https://www.gutenberg.org/ebooks/1743 |
| `kousek-kridy` | Kousek křídy | Podle Gilberta Keitha Chestertona | Gilbert Keith Chesterton: Ohromné maličkosti, Kousek křídy (1909). https://www.gutenberg.org/ebooks/8092 |
| `rec-zvirat` | Jak se doktor učil ptačí řeč | Podle Hugha Loftinga | Hugh Lofting: Příběh doktora Dolittla, kapitola 2 (1920). https://www.gutenberg.org/ebooks/501. Polynésie je v předloze samice. Příběh vyšel nejdřív v USA, autor byl Angličan. |
| `tahni-tlac` | Zvíře se dvěma hlavami | Podle Hugha Loftinga | Hugh Lofting: Příběh doktora Dolittla, kapitola 10 (1920). https://www.gutenberg.org/ebooks/501 |
| `valka-vejce` | Válka o vejce | Podle Jonathana Swifta | Jonathan Swift: Gulliverovy cesty, díl první, kapitola 4 (1726). https://www.gutenberg.org/ebooks/829 |
| `rec-veci` | Rozhovor bez slov | Podle Jonathana Swifta | Jonathan Swift: Gulliverovy cesty, díl třetí, kapitola 5 (1726). https://www.gutenberg.org/ebooks/829 |
| `placaci-laputa` | Sluha s měchýřkem | Podle Jonathana Swifta | Jonathan Swift: Gulliverovy cesty, díl třetí, kapitola 2 (1726). https://www.gutenberg.org/ebooks/829 |
| `dan-mesic` | Dan na Měsíci | Podle Thomase Croftona Crokera | Thomas Crofton Croker: Pohádkové legendy z jihu Irska, Daniel O’Rourke (1825). https://www.gutenberg.org/ebooks/39752 |
| `kral-husa` | Král a stará husa | Podle Samuela Lovera | Samuel Lover: Legendy a příběhy z Irska, Král O’Toole a jeho husa (1831). https://www.gutenberg.org/ebooks/33887. V antologii W. B. Yeatse. |
| `obr-kolebka` | Obr v kolébce | Podle Williama Carletona | William Carleton: Legenda o Knockmany (1845). https://www.gutenberg.org/ebooks/33887. V antologii W. B. Yeatse. V předloze Fin obrovi ještě ukousne prst, ve kterém měl sílu, vynecháno. |
| `obr-zahrada` | Sobecký obr | Podle Oscara Wilda | Oscar Wilde: Šťastný princ a jiné pohádky, Sobecký obr (1888). https://www.gutenberg.org/ebooks/902. Končí dřív, konec předlohy je smutný. |
| `vznesena-raketa` | Důležitá raketa | Podle Oscara Wilda | Oscar Wilde: Šťastný princ a jiné pohádky, Znamenitá raketa (1888). https://www.gutenberg.org/ebooks/902 |
| `cantervilleske-skvrny` | Strašidlo a čistič skvrn | Podle Oscara Wilda | Oscar Wilde: Strašidlo cantervillské (1887). https://www.gutenberg.org/ebooks/773 |
| `boty-strasidlo` | Muž a jeho boty | Podle Williama Butlera Yeatse | William Butler Yeats: Keltský soumrak, Muž a jeho boty (1893). https://www.gutenberg.org/ebooks/10459 |
| `kocka-dabel` | Kočka na mostě | Podle Jamese Joyce | James Joyce: Kočka a čert, dopis vnukovi (1936, vyšlo 1957). https://www.irishtimes.com/opinion/cat-s-tale-frank-mcnally-on-introducing-joyce-s-diabolical-children-s-story-to-a-new-generation-1.4686898. Děj ověřen ve shrnutích, ne v plném textu. |
| `skvrnita-sekera` | Sekera se skvrnami | Podle Benjamina Franklina | Benjamin Franklin: Vlastní životopis (vyšlo 1791). https://www.gutenberg.org/ebooks/20203 |
| `drahe-pistalka` | Moc drahá píšťalka | Podle Benjamina Franklina | Benjamin Franklin: Píšťalka, dopis paní Brillonové (1779). https://www.gutenberg.org/ebooks/20203 |
| `jezdec-dyne` | Jezdec bez hlavy | Podle Washingtona Irvinga | Washington Irving: Kniha skic, Legenda o Ospalé díře (1820). https://www.gutenberg.org/ebooks/2048 |
| `noc-pred-vanoci` | Noc před Vánocemi | Podle Clementa Clarka Moora | Clement Clarke Moore: Mikulášova návštěva (1823). https://www.gutenberg.org/ebooks/17135 |
| `hora-veverka` | Hora a veverka | Podle Ralpha Walda Emersona | Ralph Waldo Emerson: Bajka (1845). https://www.gutenberg.org/ebooks/12843 |
| `pan-drina` | Pan Dřina je všude | Podle Nathaniela Hawthorna | Nathaniel Hawthorne: Sněhulák a jiné povídky, Little Daffydowndilly (1843). https://www.gutenberg.org/ebooks/513. V předloze se učitel jmenuje Mr. Toil. |
| `sip-pisnicka` | Šíp a písnička | Podle Henryho W. Longfellowa | Henry W. Longfellow: Šíp a píseň (1845). https://www.gutenberg.org/ebooks/1365 |
| `ukradeny-dopis` | Schovaný dopis | Podle Edgara Allana Poea | Edgar Allan Poe: Odcizený dopis (1844). https://www.gutenberg.org/ebooks/2148 |
| `tri-nedele` | Tři neděle v jednom týdnu | Podle Edgara Allana Poea | Edgar Allan Poe: Tři neděle v týdnu (1841). https://www.gutenberg.org/ebooks/2149. Repliky zkrácené, v předloze kapitáni posun dne vysvětlí. |
| `sul-kava` | Sůl v kávě | Podle Lucretie Haleové | Lucretia Haleová: The Peterkin Papers (1880). https://www.gutenberg.org/ebooks/3028 |
| `klavir-okno` | Klavír obráceně | Podle Lucretie Haleové | Lucretia Haleová: The Peterkin Papers (1880). https://www.gutenberg.org/ebooks/3028 |
| `natirani-plotu` | Natírání plotu | Podle Marka Twaina | Mark Twain: Dobrodružství Toma Sawyera, kapitola 2 (1876). https://www.gutenberg.org/ebooks/74 |
| `sojka-zaludy` | Sojka a díra ve střeše | Podle Marka Twaina | Mark Twain: Toulky po Evropě, Bakerova povídka o modré sojce (1880). https://www.gutenberg.org/ebooks/119 |
| `vedro-studna` | Jeden nahoru, druhý dolů | Podle Joela Chandlera Harrise | Joel Chandler Harris: Strýček Remus, Old Mr. Rabbit, He’s a Good Fisherman (1880). https://www.gutenberg.org/ebooks/2306 |
| `smichove-misto` | Králíkovo smíchové místo | Podle Joela Chandlera Harrise | Joel Chandler Harris: Told by Uncle Remus, Brother Rabbit’s Laughing-Place (1905). https://www.gutenberg.org/ebooks/55676 |
| `vcelar-orn` | Včelař, který byl něco jiného | Podle Franka R. Stocktona | Frank R. Stockton: Včelař z Ornu (1887). https://www.gutenberg.org/ebooks/12067 |
| `spalene-vlasy` | Meg jde na ples | Podle Louisy May Alcottové | Louisa May Alcottová: Malé ženy, kapitola 3 (1868). https://www.gutenberg.org/ebooks/37106 |
| `chlapec-hraz` | Chlapec u hráze | Podle Mary Mapes Dodgeové | Mary Mapes Dodgeová: Stříbrné brusle, kapitola Hrdina z Haarlemu (1865). https://www.gutenberg.org/ebooks/764 |
| `ovce-soudce` | Ovce soudcem | Podle Ambrose Bierce | Ambrose Bierce: Fantastické bajky, The Disinterested Arbiter (1899). https://www.gutenberg.org/ebooks/374 |
| `pudl-lev` | Pudl a lev | Podle Ambrose Bierce | Ambrose Bierce: Fantastické bajky, The All Dog a The Lion, the Cock, and the Ass (1899). https://www.gutenberg.org/ebooks/374. Dvě krátké bajky za sebou, spojila je jen postava lva. |
| `robin-lavka` | Robin Hood na lávce | Podle Howarda Pylea | Howard Pyle: Veselé příběhy Robina Hooda (1883). https://www.gutenberg.org/ebooks/964 |
| `mala-puska` | Voják s malou puškou | Podle Eugena Fielda | Eugene Field: Love-Songs of Childhood, Fiddle-Dee-Dee (1894). https://www.gutenberg.org/ebooks/75578 |
| `honba-obzor` | Honička s obzorem | Podle Stephena Cranea | Stephen Crane: Černí jezdci, báseň XXIV (1895). https://www.gutenberg.org/ebooks/40786 |
| `glooskap-mimino` | Nejsilnější na světě | Podle Charlese Godfreyho Lelanda | Charles Godfrey Leland: Algonkinské pověsti Nové Anglie (1884). https://www.gutenberg.org/ebooks/6803 |
| `alfred-placky` | Král Alfréd a placky | Podle Jamese Baldwina | James Baldwin: Fifty Famous Stories Retold (1896). https://www.gutenberg.org/ebooks/18442 |
| `knut-more` | Král Knut a moře | Podle Jamese Baldwina | James Baldwin: Fifty Famous Stories Retold (1896). https://www.gutenberg.org/ebooks/18442 |
| `kazani-velkych-slov` | Kazatel a velká slova | Podle George Adea | George Ade: Fables in Slang, The Preacher Who Flew His Kite (1899). https://www.gutenberg.org/ebooks/25322 |
| `zelene-bryle` | Zelené brýle | Podle Lymana Franka Bauma | Lyman Frank Baum: Čaroděj ze země Oz, kapitoly 10, 11 a 15 (1900). https://www.gutenberg.org/ebooks/55 |
| `medved-peri` | Lední medvěd v peří | Podle Lymana Franka Bauma | Lyman Frank Baum: Americké pohádky, Král ledních medvědů (1901). https://www.gutenberg.org/ebooks/4357. V předloze medvěda stáhli lovci a soupeře král zabil, obojí je tu jen naznačené. |
| `dot-klokanice` | Dot a klokanice | Podle Ethel Pedleyové | Ethel Pedleyová: Dot and the Kangaroo (1899). https://www.gutenberg.org/ebooks/18891. Jen začátek knihy. |
| `klokan-pryskyrice` | Klokan k večeři | Podle Katie Langloh Parkerové | Katie Langloh Parkerová: Australian Legendary Tales, Goolahwilleel (1896). https://www.gutenberg.org/ebooks/3833. Končí dřív, v předloze ho rodina zbije. |
| `mulga-kolo` | Mulga Bill si koupil kolo | Podle Banja Patersona | Banjo Paterson: Mulga Bill’s Bicycle (1896). https://www.gutenberg.org/ebooks/304 |
| `sykorky-zima` | Proč se sýkorky zblázní | Podle Ernesta Thompsona Setona | Ernest Thompson Seton: Why the Chickadee Goes Crazy Once a Year (1893). https://www.gutenberg.org/ebooks/9333 |
| `dve-sestry` | Hory Dvě sestry | Podle Emily Pauline Johnsonové | Emily Pauline Johnsonová: Legends of Vancouver, The Two Sisters (1911). https://www.gutenberg.org/ebooks/28483 |
| `clovek-bance` | Účet v bance | Podle Stephena Leacocka | Stephen Leacock: Literary Lapses, My Financial Career (1910). https://www.gutenberg.org/ebooks/6340 |
| `dar-mudrcu` | Dárky na Vánoce | Podle O. Henryho | O. Henry: Čtyři miliony, Dar mudrců (1905). https://www.gutenberg.org/ebooks/2776 |
| `rudy-nacelnik` | Rudý náčelník | Podle O. Henryho | O. Henry: Whirligigs, Výkupné za Rudého náčelníka (1907). https://www.gutenberg.org/ebooks/1595 |
| `zlata-okna` | Dům se zlatými okny | Podle Laury E. Richardsové | Laura E. Richardsová: The Pig Brother, The Golden Windows (1903). https://www.gutenberg.org/ebooks/43336 |
| `trpeliva-kocka` | Trpělivá kočka | Podle Laury E. Richardsové | Laura E. Richardsová: The Pig Brother, The Patient Cat (1908). https://www.gutenberg.org/ebooks/43336 |
| `vyberavy-kolac` | Vybíravý koláč | Podle Laury E. Richardsové | Laura E. Richardsová: The Pig Brother, The Cake (1908). https://www.gutenberg.org/ebooks/43336 |
| `iktomi-deka` | Iktomi a jeho deka | Podle Zitkaly-Ša | Zitkala-Ša: Old Indian Legends, Iktomi’s Blanket (1901). https://www.gutenberg.org/ebooks/338 |
| `iktomi-kojot` | Mrtvý kojot | Podle Zitkaly-Ša | Zitkala-Ša: Old Indian Legends, Iktomi and the Coyote (1901). https://www.gutenberg.org/ebooks/338 |
| `myval-med` | Mýval na medu | Podle Charlese A. Eastmana | Charles A. Eastman: Wigwam Evenings, The Raccoon and the Bee-Tree (1909). https://www.gutenberg.org/ebooks/28099 |
| `zelene-vlasy` | Zelené vlasy | Podle Lucy Maud Montgomeryové | Lucy Maud Montgomeryová: Anna ze Zeleného domu, kapitola 27 (1908). https://www.gutenberg.org/ebooks/45 |
| `dort-mast` | Dort pro paní farářovou | Podle Lucy Maud Montgomeryové | Lucy Maud Montgomeryová: Anna ze Zeleného domu, kapitola 21 (1908). https://www.gutenberg.org/ebooks/45 |
| `hra-radost` | Hra na to, co je dobré | Podle Eleanor H. Porterové | Eleanor H. Porterová: Pollyanna, kapitola 5 (1913). https://www.gutenberg.org/ebooks/1450 |
| `hadrova-panenka` | Panenka na draku | Podle Johnnyho Gruella | Johnny Gruelle: Raggedy Ann Stories, Raggedy Ann and the Kite (1918). https://www.gutenberg.org/ebooks/18190 |
| `sametovy-kralik` | Kdo je opravdový | Podle Margery Williamsové | Margery Williamsová: Sametový králík (1922). https://www.gutenberg.org/ebooks/11757. Jen rozhovor ze začátku knihy. |
| `domecek-lampicka` | Domeček pro panenky | Podle Katherine Mansfieldové | Katherine Mansfieldová: The Doll’s House (1922). https://www.gutenberg.org/ebooks/66871 |
| `polykratuv-prsten` | Polykratův prsten | Podle Hérodota | Dějiny III, 40–43 (5. stol. př. n. l.). https://en.wikipedia.org/wiki/Polycrates. Končí nálezem prstenu, pozdější neštěstí Polykrata vynecháno. |
| `arion` | Arión a delfín | Podle Hérodota | Dějiny I, 23–24. https://www.gutenberg.org/files/2707/2707-h/2707-h.htm |
| `hippokleides` | Ženich, který tančil | Podle Hérodota | Dějiny VI, 126–130. https://en.wikipedia.org/wiki/Hippocleides |
| `prvni-slovo` | Které slovo je první | Podle Hérodota | Dějiny II, 2. https://en.wikipedia.org/wiki/Language_deprivation_experiments |
| `epimenides` | Epimenidés zaspal | Podle Diogena Laertia | Životy slavných filozofů I, 109. https://en.wikisource.org/wiki/Lives_of_the_Eminent_Philosophers/Book_I |
| `radost-ryb` | Rybám je dobře | Podle Čuang-c’ | Čuang-c’, kap. 17 (4.–3. stol. př. n. l.). https://en.wikipedia.org/wiki/Zhuangzi_(book) |
| `motyli-sen` | Motýlí sen | Podle Čuang-c’ | Čuang-c’, kap. 2. https://en.wikipedia.org/wiki/Zhuangzi_(book) |
| `spadne-nebe` | Muž, který se bál o nebe | Podle Lie-c’ | Lie-c’, kap. 1. https://en.5000yan.com/chinese-idioms/man-qi-fears-sky.html |
| `ztracena-sekera` | Ztracená sekera | Podle Lie-c’ | Lie-c’, kap. 8. https://terebess.hu/english/lie.pdf |
| `deti-slunce` | Kdy je slunce blíž | Podle Lie-c’ | Lie-c’, kap. 5. https://cd.edb.gov.hk/chi/resource/ncs/download/js_list/JS_liangxiaoerbianri.pdf |
| `mira-na-boty` | Míra na boty | Podle Chan Fej-c’ | Chan Fej-c’, kap. 32 (3. stol. př. n. l.). https://zh.wikisource.org/wiki/韓非子/外儲說左上 |
| `zajic-parez` | Čekání u pařezu | Podle Chan Fej-c’ | Chan Fej-c’, kap. 49. https://chinesetexts.stanford.edu/8-han-feizi-%E9%9F%93%E9%9D%9E%E5%AD%90/ |
| `tri-sta-pistcu` | Tři sta pištců | Podle Chan Fej-c’ | Chan Fej-c’, kap. 30. https://www.tingclass.net/ntes/572/362314 |
| `zvedni-svicku` | Zvedni svíčku | Podle Chan Fej-c’ | Chan Fej-c’, kap. 32. https://zh.wikisource.org/wiki/韓非子/外儲說左上 |
| `malovat-strasidlo` | Co se nejlíp maluje | Podle Chan Fej-c’ | Chan Fej-c’, kap. 32. https://zh.wikisource.org/wiki/韓非子/外儲說左上 |
| `slepice-mesicne` | Jedna slepice měsíčně | Podle Mencia | Mencius III B 8 (4. stol. př. n. l.). https://ctext.org/mengzi/teng-wen-gong-ii/zhs?en=on |
| `padesat-kroku` | Padesát kroků | Podle Mencia | Mencius I A 3. https://ctext.org/mengzi/liang-hui-wang-i/ens |
| `pan-jie-draci` | Pan Jie a draci | Podle Liou Sianga | Sin-sü (Nové předmluvy), 1. stol. př. n. l. https://en.5000yan.com/chinese-idioms/lord-ye-love-dragons.html |
| `sova-hrdlicka` | Sova se stěhuje | Podle Liou Sianga | Šuo-jüan (Zahrada promluv). https://press.rebus.community/guwen/chapter/lesson-1/ |
| `liska-tygr` | Liška a tygr | Podle Liou Sianga | Čan-kuo cche (Intriky válčících států), uspořádal Liou Siang. https://yawnoc.github.io/lit/fox-tiger |
| `mec-v-rece` | Meč v řece | Z kroniky Lü Pu-weje | Lü-š’ čchun-čchiou, kap. 15 (239 př. n. l.). https://en.5000yan.com/chinese-idioms/notching-boat-find-sword.html |
| `clovek-ze-studny` | Člověk ze studny | Z kroniky Lü Pu-weje | Lü-š’ čchun-čchiou, kap. 22. https://zh.wikisource.org/wiki/呂氏春秋/卷二十二 |
| `zvon-pozna-zlodeje` | Zvon, který pozná zloděje | Podle Šen Kuy | Meng-si pi-tchan, kap. 13 (1088). https://zh.wikisource.org/wiki/夢溪筆談/卷13 |
| `prodavac-oleje` | Prodavač oleje | Podle Ou-jang Sioua | Mai jou weng (Kuej-tchien lu, 11. stol.). https://zh.wikisource.org/wiki/賣油翁 |
| `dlouha-tyc` | Dlouhá tyč | Podle Chan-tan Čchuna | Siao-lin (Les smíchu), asi 3. stol. https://zh.wikisource.org/wiki/笑林 |
| `neviditelny-list` | List neviditelnosti | Podle Chan-tan Čchuna | Siao-lin (Les smíchu). https://zh.wikisource.org/wiki/笑林 |
| `kamenni-lvi` | Kamenní lvi v řece | Podle Ťi Jüna | Jüe-wej cchao-tchang pi-ťi, konec 18. stol. https://www.tingclass.net/ntes/568/506695. V předloze „kamenná zvířata“ (strážci brány), název je zjednodušený. |
| `tygr-na-ceste` | Nebezpečný tygr | Podle Jüan Meje | Sü C’-pu-jü, kap. 2: Ša-mi s’ lao-chu. https://zh.wikisource.org/wiki/續子不語/02 |
| `prodany-duch` | Jak Sung prodal ducha | Podle Kan Paa | Sou-šen ťi, kap. 16. https://zh.wikisource.org/wiki/搜神記/第16卷 |
| `zebrak-hrusky` | Žebrák a hrušky | Podle Pchu Sung-linga | Liao-čaj č’-i: Čung li. https://zh.wikisource.org/wiki/聊齋志異/第01卷 |
| `broskev-z-nebe` | Broskev z nebe | Podle Pchu Sung-linga | Liao-čaj č’-i: Tchou tchao. https://zh.wikisource.org/wiki/聊齋志異/第01卷. Končí pádem broskve. Vynecháno pokračování, kde kouzelník předstírá, že syn spadl po kusech, a chlapec pak vyleze živý z koše. |
| `wang-a-zed` | Pan Wang a zeď | Podle Pchu Sung-linga | Liao-čaj č’-i: Lao-šan tao-š’. https://www.gutenberg.org/files/43629/43629-h/43629-h.htm |
| `broskvonovy-haj` | Vesnice za broskvoněmi | Podle Tchao Jüan-minga | Tchao-chua jüan ťi (421). https://en.wikipedia.org/wiki/The_Peach_Blossom_Spring |
| `buddhova-dlan` | Buddhova dlaň | Podle Wu Čcheng-ena | Putování na západ, kap. 7 (1592). https://columbia.edu/cu/weai/exeas/resources/buddhism-journey-major4.html. Vynechán trest, který po sázce následuje. |
| `slepec-slunce` | Jak vypadá slunce | Podle Su Š’ | Ž’ jü (Podobenství o slunci), 1078. https://suaveg.com/what-sun-look-like-fable |
| `zahradnik-kuo` | Zahradník Kuo | Podle Liou Cung-jüana | Čung-šu Kuo Tchuo-tchuo čuan, asi 800. https://magiminiland.org/Books/CamelKuo.html |
| `lezec-strom` | Jak se slézá ze stromu | Podle Jošidy Kenkóa | Curezuregusa, č. 109 (asi 1330). https://ja.wikibooks.org/wiki/高等学校国語総合/徒然草 |
| `kocici-strasidlo` | Strašidlo u potoka | Podle Jošidy Kenkóa | Curezuregusa, č. 89. https://ja.wikibooks.org/wiki/高等学校国語総合/徒然草 |
| `ryzove-kolacky` | Chlapec, který jako spal | Z japonských Příběhů z Udži | Udži šúi monogatari, I, 12 (13. stol.). https://ja.wikibooks.org/wiki/高等学校国語総合/宇治拾遺物語. Sbírka bez jmenovaného autora. |
| `starik-boule` | Čerti a boule | Z japonských Příběhů z Udži | Udži šúi monogatari, I, 3. https://pages.stolaf.edu/crepepaperbooks/?p=2180. Sbírka bez jmenovaného autora. |
| `sedm-dni-ticha` | Sedm dní ticha | Podle mnicha Mudžúa | Šasekišú (1283), známé i ze sbírky Zen Flesh, Zen Bones. https://terebess.hu/zen/101ZenStories.pdf |
| `muzici-paratka` | Mužíčci z párátek | Podle Lafcadia Hearna | Chin-Chin Kobakama (1903). https://www.surlalunefairytales.com/books/japan/hearn/chinchin.html |
| `starenka-knedlik` | Knedlík se skutálel | Podle Lafcadia Hearna | The Old Woman Who Lost Her Dumpling (1902). https://pages.stolaf.edu/crepepaperbooks/the-old-woman-who-lost-her-dumpling/ |
| `kluk-kocky` | Kluk, který maloval kočky | Podle Lafcadia Hearna | The Boy Who Drew Cats (1898). https://americanliterature.com/author/lafcadio-hearn/short-story/the-boy-who-drew-cats. V předloze jsou tlamy rudé a mokré od krve. |
| `sen-mraveniste` | Sen pod cedrem | Podle Lafcadia Hearna | The Dream of Akinosuké, Kwaidan (1904). https://en.wikipedia.org/wiki/Kwaidan:_Stories_and_Studies_of_Strange_Things. Vynecháno, že princezna ve snu umře a že v mraveništi najdou její hrob. V předloze pijí víno. |
| `hadka-zaludu` | Hádka žaludů | Podle Kendžiho Mijazawy | Donguri to jamaneko (1924). https://ja.wikipedia.org/wiki/どんぐりと山猫 |
| `restaurace-les` | Restaurace v lese | Podle Kendžiho Mijazawy | Čúmon no ói rjóriten (1924). https://ja.wikipedia.org/wiki/注文の多い料理店. Vynechán strach lovců a zmačkané obličeje. |
| `gos-cello` | Góš a jeho cello | Podle Kendžiho Mijazawy | Cello hiki no Góšu (1934). https://ja.wikipedia.org/wiki/セロ弾きのゴーシュ. V předloze tanuki (psík mývalovitý). |
| `rukavicky-lisce` | Rukavičky pro lišče | Podle Nankičiho Niimiho | Tebukuro o kai ni (vyšlo 1943). https://ja.wikipedia.org/wiki/手袋を買いに |
| `hlemyzd-smutek` | Ulita plná smutku | Podle Nankičiho Niimiho | Dendenmuši no kanašimi (1935). https://ja.wikipedia.org/wiki/でんでんむしのかなしみ |
| `mandarinky-vlak` | Mandarinky z vlaku | Podle Rjúnosukeho Akutagawy | Mikan (1919). https://ja.wikipedia.org/wiki/蜜柑_(小説) |
| `hrozen-pro-dva` | Hrozen pro dva | Podle Takea Arišimy | Hitofusa no budó (1920). https://ja.wikipedia.org/wiki/一房の葡萄 |
| `vynalez-pisma` | Vynález písma | Podle Platóna | Faidros 274c–275b (4. stol. př. n. l.). https://en.wikipedia.org/wiki/Phaedrus_(dialogue) |
| `pytel-vetru` | Pytel větrů | Podle Homéra | Odyssea X, 1–76. https://en.wikipedia.org/wiki/Aeolus_(son_of_Hippotes) |
| `proteus` | Kdo udrží Prótea | Podle Homéra | Odyssea IV, 349–570. https://en.wikipedia.org/wiki/Proteus |
| `bukefalos` | Kůň, který se bál stínu | Podle Plútarcha | Životopisy: Alexandr 6 (2. stol.). https://en.wikipedia.org/wiki/Bucephalus |
| `diogenes-slunce` | Ustup mi ze slunce | Podle Plútarcha | Životopisy: Alexandr 14. https://en.wikipedia.org/wiki/Diogenes_and_Alexander |
| `demosthenes` | Řečník s kamínky | Podle Plútarcha | Životopisy: Démosthenés 7 a 11. https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Plutarch/Lives/Demosthenes*.html |
| `damokles` | Damoklův meč | Podle Cicerona | Tuskulské hovory V, 61–62 (45 př. n. l.). https://en.wikipedia.org/wiki/Damocles |
| `archimedes-vana` | Heuréka! | Podle Vitruvia | O architektuře IX, předmluva 9–12. https://math.nyu.edu/~crorres/Archimedes/Crown/Vitruvius.html |
| `lisy-na-olivy` | Filozof a lisy na olivy | Podle Aristotela | Politika I, 1259a. https://en.wikipedia.org/wiki/Thales_of_Miletus |
| `rhodopis` | Sandál od orla | Podle Strabóna | Geógrafika XVII, 1, 33 (1. stol.). https://en.wikipedia.org/wiki/Rhodopis |
| `zeuxis-zaves` | Hrozny a závěs | Podle Plinia staršího | Přírodověda XXXV, 65 (1. stol.). https://en.wikipedia.org/wiki/Zeuxis_(painter) |
| `apelles-svec` | Švec a obraz | Podle Plinia staršího | Přírodověda XXXV, 84–85. https://en.wikipedia.org/wiki/Apelles |
| `tri-cary` | Tři čáry | Podle Plinia staršího | Přírodověda XXXV, 81–83. https://en.wikipedia.org/wiki/Apelles |
| `papirius` | Papirius a tajemství | Podle Aula Gellia | Attické noci I, 23 (2. stol.). https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Gellius/1*.html |
| `devet-knih` | Devět knih | Podle Aula Gellia | Attické noci I, 19. https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Gellius/1*.html |
| `husy-kapitol` | Husy na hlídce | Podle Livia | Dějiny V, 47. https://cts.perseids.org/read/latinLit/phi0914/phi001/perseus-eng3/5.47 |
| `svec-havran` | Havran, který zdravil | Podle Macrobia | Saturnálie II, 4, 29–30 (5. stol.). https://imperiumromanum.pl/en/curiosities/ |
| `syrovy-ostrov` | Ostrov ze sýra | Podle Lúkiana | Pravdivé příběhy II, 3–4. https://www.gutenberg.org/cache/epub/45858/pg45858.txt. Doma mají lidé s korkovými nohami město Felló postavené na velkém kulatém korku. |
| `psyche-mravenci` | Psýché a hromada zrní | Podle Apuleia | Zlatý osel (Proměny) VI, 10. https://public.wsu.edu/~delahoyd/mythology/cupid%26psyche.html. V předloze Venuše úspěch neuzná a dá další úkoly. |
| `midas-zlato` | Král, který chtěl zlato | Podle Ovidia | Proměny XI, 85–145. https://en.wikipedia.org/wiki/Midas |
| `sedlaci-zaby` | Kdo zakalil vodu | Podle Ovidia | Proměny VI, 313–381. https://ovid.lib.virginia.edu/trans/Metamorph6.htm |
| `ukradena-motyka` | Ukradená motyka | Podle Babria | Bajky, č. 2. https://www.elfinspell.com/ClassicalTexts/Babrius/Part1-Fables1-39.html |
| `kocour-pytel` | Pytel se zuby | Podle Babria | Bajky, č. 17. https://www.elfinspell.com/ClassicalTexts/Babrius/Part1-Fables1-39.html |
| `svatba-slunce` | Svatba Slunce | Podle Babria | Bajky, č. 24. https://www.elfinspell.com/ClassicalTexts/Babrius/Part1-Fables1-39.html |
| `opici-mimino` | Nejkrásnější mládě | Podle Aviana | Bajky, č. 14 (kolem roku 400). https://www.thelatinlibrary.com/avianus.html |
| `britva` | Břitva, co nechtěla holit | Podle Leonarda da Vinciho | Zápisníky, bajka č. 1272 (Richterovo číslování). https://en.wikisource.org/wiki/The_Notebooks_of_Leonardo_Da_Vinci/XX |
| `kamen-silnice` | Kámen u silnice | Podle Leonarda da Vinciho | Zápisníky, bajky (Codex Atlanticus). https://en.wikisource.org/wiki/The_Notebooks_of_Leonardo_Da_Vinci/XX |
| `snih-na-skale` | Trocha sněhu na skále | Podle Leonarda da Vinciho | Zápisníky, bajka č. 1274. https://en.wikisource.org/wiki/The_Notebooks_of_Leonardo_Da_Vinci/XX |
| `voda-nahoru` | Voda chtěla do nebe | Podle Leonarda da Vinciho | Zápisníky, bajka č. 1271. https://en.wikisource.org/wiki/The_Notebooks_of_Leonardo_Da_Vinci/XX |
| `konske-prijmeni` | Koňské příjmení | Podle A. P. Čechova | Лошадиная фамилия (1885). https://ru.wikisource.org/wiki/Лошадиная_фамилия_(Чехов). Hádaná jména jsou počeštěná (Kobylin, Žerebcov, Kopytin, Koněvskij). |
| `slavny-mita` | Slavný Míťa | Podle A. P. Čechova | Радость (1883). https://ru.wikisource.org/wiki/Радость_(Чехов) |
| `utek-do-ameriky` | Útěk do Ameriky | Podle A. P. Čechova | Мальчики (1887). https://ru.wikisource.org/wiki/Мальчики_(Чехов) |
| `kastanka` | Kaštanka v cirkuse | Podle A. P. Čechova | Каштанка (1887). https://ru.wikisource.org/wiki/Каштанка_(Чехов). Smrt housera vynechána. |
| `utekly-nos` | Nos na procházce | Podle N. V. Gogola | Нос (1836). https://ru.wikipedia.org/wiki/Нос_(повесть) |
| `schovany-v-kocare` | Schovaný v kočáře | Podle N. V. Gogola | Коляска (1836). https://ru.wikipedia.org/wiki/Коляска_(Гоголь) |
| `statecny-vrabec` | Statečný vrabec | Podle I. S. Turgeněva | Воробей, Básně v próze (1878). https://ru.wikisource.org/wiki/Воробей_(Тургенев). Předloha je psaná v první osobě. |
| `zaba-cestovatelka` | Žába cestovatelka | Podle Vsevoloda Garšina | Лягушка-путешественница (1887). https://ru.wikisource.org/wiki/Лягушка-путешественница_(Гаршин) |
| `zajic-hrdina` | Zajíc, který se nebojí | Podle D. N. Mamina-Sibirjaka | Сказка про храброго Зайца, Алёнушкины сказки (1890). https://nukadeti.ru/skazki/pro_khrabrogo_zajca_dlinnye_ushi_kosye_glaza_korotkij_khvost |
| `kachnicka-na-rece` | Kachnička na řece | Podle D. N. Mamina-Sibirjaka | Серая шейка (1893). https://ru.wikisource.org/wiki/Серая_шейка_(Мамин-Сибиряк) |
| `ctyri-prani` | Čtyři přání | Podle K. D. Ušinského | Четыре желания. https://ru.wikisource.org/wiki/Четыре_желания_(Ушинский) |
| `dva-pluhy` | Dva pluhy | Podle K. D. Ušinského | Два плуга. https://ru.wikisource.org/wiki/Два_плуга_(Ушинский) |
| `husa-jerab` | Husa a jeřáb | Podle K. D. Ušinského | Гусь и журавль. https://ru.wikisource.org/wiki/Гусь_и_журавль_(Ушинский) |
| `mestecko-tabaterka` | Městečko v tabatěrce | Podle V. F. Odojevského | Городок в табакерке (1834). https://ru.wikipedia.org/wiki/Городок_в_табакерке |
| `mrazik-ivanovic` | U Mrazíka Ivanoviče | Podle V. F. Odojevského | Мороз Иванович (1841). https://ru.wikisource.org/wiki/Мороз_Иванович_(Одоевский). V předloze zlenivělá dívka oběd uvaří špatně (vše do jednoho hrnce, s pískem). |
| `starik-rok` | Stařík Rok | Podle V. I. Dala | Старик-годовик (1861). https://nukadeti.ru/skazki/dal_starik-godovik |
| `jerab-volavka` | Jeřáb a volavka | Podle V. I. Dala | Журавль и цапля. https://nukadeti.ru/skazki/dal_zhuravl_i_caplya |
| `slon-v-byte` | Slon v bytě | Podle A. I. Kuprina | Слон (1907). https://ru.wikisource.org/wiki/Слон_(Куприн) |
| `okovana-blecha` | Okovaná blecha | Podle N. S. Leskova | Левша (1881). https://ru.wikipedia.org/wiki/Левша_(сказ). Končí před Levákovou cestou do Anglie. |
| `dva-generalove` | Dva generálové na ostrově | Podle M. J. Saltykova-Ščedrina | Повесть о том, как один мужик двух генералов прокормил (1869). https://ru.wikipedia.org/wiki/Повесть_о_том,_как_один_мужик_двух_генералов_прокормил |
| `lisci-chleba` | Chleba od lišky | Podle Michaila Prišvina | Лисичкин хлеб (1939). https://nukadeti.ru/skazki/prishvin-lisichkin_khleb. Předloha je psaná v první osobě. |
| `jezek-a-mesic` | Ježek a měsíc | Podle Michaila Prišvina | Ёж (Ёжик). https://nukadeti.ru/skazki/prishvin-yozhik. Předloha je psaná v první osobě. |
| `kacatko-vazka` | Kačátko a vážka | Podle Borise Žitkova | Храбрый утёнок. https://nukadeti.ru/skazki/zhitkov-khrabryj_utenok |
| `kavka-zlodejka` | Kavka a prsten | Podle Borise Žitkova | Галка. https://nukadeti.ru/skazki/zhitkov-galka |
| `stribrne-kopytko` | Stříbrné kopýtko | Podle Pavla Bažova | Серебряное копытце (1938). https://ru.wikipedia.org/wiki/Серебряное_копытце |
| `jezek-hrdina` | Ježek hrdina | Podle A. N. Tolstého | Ёж, Сорочьи сказки (1910). https://nukadeti.ru/skazki/tolstoj-jozh |
| `kosile-stastneho` | Košile šťastného člověka | Podle L. N. Tolstého | Царь и рубашка (Азбука, 1875). https://nukadeti.ru/skazki/car-i-rubashka |
| `pecka` | Švestka na talíři | Podle L. N. Tolstého | Косточка (Азбука, 1875). https://nukadeti.ru/skazki/lev-tolstoj-kostochka. V předloze otec říká, že kdo pecku spolkne, do dne umře. |
| `filipok` | Filípek jde do školy | Podle L. N. Tolstého | Филипок (Азбука, 1875). https://nukadeti.ru/skazki/filipok |
| `vrabcik-pudik` | Vrabčík Pudík | Podle Maxima Gorkého | Воробьишко (1912). https://nukadeti.ru/skazki/gorkij-vorobishko |
| `jevsejka-pod-vodou` | Jevsejka pod vodou | Podle Maxima Gorkého | Случай с Евсейкой (1912). https://nukadeti.ru/skazki/sluchaj-s-evsejkoj |
| `balda-certi` | Balda a čerti | Podle A. S. Puškina | Сказка о попе и о работнике его Балде (1830). https://ru.wikisource.org/wiki/Сказка_о_попе_и_о_работнике_его_Балде_(Пушкин). Jen epizoda se zajíci, po ní v předloze následují ještě dvě zkoušky. |
| `letim-do-brazilie` | Letím do Brazílie | Podle Daniila Charmse | О том, как Колька Панкин летал в Бразилию (1928). https://nukadeti.ru/skazki/o-tom-kak-kolka-pankin-letal-v-braziliyu-a-petka-ershov-nichemu-ne-veril. Vynechána rvačka s vesnickými dětmi. |
| `ucenec-v-jame` | Učenec v jámě | Podle Ivana Chemnicera | Метафизик (vyšlo 1799). https://nukadeti.ru/basni/metafizik |
| `obchod-s-hlupaky` | Dobrý obchod | Podle Stepana Rudanského | Добре торгувалось (1857). https://osvita.ua/school/literature/r/74096/ |
| `osel-krali` | Osel králem | Podle Ivana Franka | Осел і Лев, Коли ще звірі говорили (1899). https://osvita.ua/school/literature/f/76570/. Vynechán závod v lovu a konec s vlkem přivázaným ke lvu za ocas (vlk v předloze zahyne). |
| `vrabec-a-rozum` | Kde se bere rozum | Podle Lesji Ukrajinky | Біда навчить (1891). https://osvita.ua/school/literature/u/66844/ |
| `dva-maliri` | Dva malíři | Podle Ignacyho Krasického | Malarze, Bajki i przypowieści (1779). https://www.intratext.com/IXT/POL0107/_P1I.HTM |
| `rybka-a-stika` | Rybka a štika | Podle Ignacyho Krasického | Rybka mała i szczupak (1779). https://en.wikipedia.org/wiki/Fables_and_Parables |
| `kral-a-pisari` | Král a dva písaři | Podle Ignacyho Krasického | Król i pisarze (1779). https://en.wikipedia.org/wiki/Fables_and_Parables |
| `pani-twardowska` | Pan Twardowski a čert | Podle Adama Mickiewicze | Pani Twardowska (1822). https://ru.wikisource.org/wiki/Пани_Твардовская_(Мицкевич/Мей). Rok s ženou potvrzuje i en.wikipedia (Pan Twardowski). |
| `tatinek-na-ceste` | Tatínek na cestě | Podle Adama Mickiewicze | Powrót taty (1822). https://zpe.gov.pl/watek/LPCgxyBw7p/165/a/w-jaki-sposob-dzieci-uratowaly-tate---adam-mickiewicz-powrot-taty/DfZTLB0zs |
| `pavel-a-havel` | Pavel a Havel | Podle Aleksandra Fredra | Paweł i Gaweł (vyšlo 1880). https://pl.wikisource.org/wiki/Paweł_i_Gaweł_(Fredro,_1880) |
| `opice-ve-vane` | Opice ve vaně | Podle Aleksandra Fredra | Małpa w kąpieli (vyšlo 1880). https://pl.wikisource.org/wiki/Małpa_w_kąpieli_(Fredro,_1880) |
| `videkova-kosile` | Videkova košilka | Podle Frana Levstika | Kdo je napravil Vidku srajčico (1877). https://sl.wikisource.org/wiki/Kdo_je_napravil_Vidku_srajčico |
| `martin-krpan` | Silný Martin Krpan | Podle Frana Levstika | Martin Krpan z Vrha (1858). https://sl.wikipedia.org/wiki/Martin_Krpan_z_Vrha. Zabití obra jen naznačeno, vynechán i měšec zlaťáků. |
| `obr-regoc` | Obr Regoč | Podle Ivany Brlićové-Mažuranićové | Regoč, Priče iz davnine (1916). https://hr.wikipedia.org/wiki/Regoč. Vynecháno, že při povodni zahynou dospělí z obou vesnic. |
| `lez-o-zavod` | Kdo umí líp lhát | Podle sbírky Vuka Karadžiće | Лаж за опкладу, Српске народне приповијетке (1853). https://sr.wikisource.org/wiki/Лаж_за_опкладу |
| `jezevec-pred-soudem` | Jezevec před soudem | Podle Petara Kočiće | Јазавац пред судом (1903). https://sr.wikipedia.org/wiki/Јазавац_пред_судом. Vynechána politická satira na rakouskou správu Bosny a závěr s lékařem. |
| `deda-joco` | Děda Joco mává | Podle Ivana Vazova | Дядо Йоцо гледа (1901). https://bg.wikisource.org/wiki/Дядо_Йоцо_гледа. Končí před dědovou smrtí. |
| `kohout-mesec` | Kohout a dva penízky | Podle Iona Creangy | Punguța cu doi bani (1876). https://ro.wikipedia.org/wiki/Punguța_cu_doi_bani. Vynechán konec s bábou, která umlátí slepici. |
| `pet-chlebu` | Pět chlebů | Podle Iona Creangy | Cinci pâini (1883). https://ro.wikisource.org/wiki/Cinci_pâini |
| `navsteva-u-jonela` | Návštěva u Ionela | Podle I. L. Caragialeho | Vizită… (1901). https://ro.wikisource.org/wiki/Vizită... Předloha je psaná v první osobě. |
| `kocouri-mlyn` | Kocouří mlýn | Podle Kārlise Skalbeho | Kaķīša dzirnavas (1913). https://purr-n-fur.org.uk/fabled/watermill.html |
| `kluk-a-vysvedceni` | Kluk a vysvědčení | Podle Frigyese Karinthyho | Magyarázom a bizonyítványom, Tanár úr kérem (1916). https://mek.oszk.hu/00700/00719/00719.htm |
| `maly-hermes` | Malý Hermes | Podle Homéra | Homérský hymnus na Herma (4). https://courses.lumenlearning.com/suny-classicreadings/chapter/hymn-4-to-hermes/. Hymny se Homérovi jen tradičně připisují. Hermes v předloze říká, že krávy zná jen z doslechu. |
| `mravenec-s-niti` | Mravenec s nití | Podle Apollodóra | Knihovna, Epitomé 1, 14. https://www.perseus.tufts.edu/hopper/text?doc=Apollod.%20Epit.%201.14. Vynechána pozdější smrt Mínóa. Závěrečná věta je převyprávěný děj (Mínós podle nitě pozná, že tam Daidalos je). |
| `dva-plaste` | Velký a malý plášť | Podle Xenofónta | Kýrova výchova I, 3, 17. https://www.perseus.tufts.edu/hopper/text?doc=Xen.%20Cyrop.%201.3.17 |
| `tancici-kone` | Tančící koně | Podle Ailiana | O zvířatech XVI, 23. https://qcurtius.com/2022/12/03/the-horses-of-sybaris/. Zničení města vynecháno. |
| `delfin-a-chlapec` | Delfín a chlapec | Z dopisu Plinia mladšího | Dopisy IX, 33. https://www.perseus.tufts.edu/hopper/text?doc=Plin.%20Ep.%209.33. Smutný konec (delfína dali potají zabít) vynechán. |
| `mince-nesmrdi` | Peníze nesmrdí | Podle Suetonia | Životopisy dvanácti císařů, Vespasianus 23. https://en.wikipedia.org/wiki/Pecunia_non_olet. Přesněji šlo o daň z moči. |
| `corneliiny-sperky` | Corneliiny šperky | Podle Valeria Maxima | Památné činy a výroky IV, 4. https://en.wikipedia.org/wiki/Haec_ornamenta_mea |
| `lev-a-osel` | Lev, který hlídal osla | Podle Jana Moschose | Duchovní louka, kap. 107. https://johnsanidopoulos.com/2017/03/saint-gerasimos-of-jordan-and-lion.html. Smutný závěr (smrt mnicha a lva) vynechán. |
| `had-na-ostrove` | Had na ostrově | Ze starého egyptského papyru | Trosečník, papyrus Petrohrad 1115 (kolem 2000 př. n. l.). https://en.wikipedia.org/wiki/Tale_of_the_Shipwrecked_Sailor. Vynecháno, že had přišel o rodinu a že ostrov zmizí pod vlnami. |
| `rybicka-v-jezere` | Rybička v jezeře | Ze starého egyptského papyru | Westcarův papyrus, třetí příběh. https://en.wikipedia.org/wiki/Westcar_Papyrus. Přirovnání k dece je vysvětlení, v předloze kouzelník položí jednu polovinu vody na druhou. |
| `hrad-ve-vzduchu` | Hrad ve vzduchu | Z příběhu o Achikarovi | Příběh moudrého Achikara. https://www.intratext.com/IXT/ENG2044/_P6.HTM. Závěrečná odpověď je zkrácená. |
| `treti-patro` | Jenom třetí patro | Ze sútry Sta podobenství | Sútra sta podobenství (překlad do čínštiny 492), č. 10. https://purelanders.com/2023/07/28/10-the-parable-of-the-three-layered-storeyed-building-from-the-sutra-of-a-hundred-parables |
| `sedm-kolacu` | Sedm koláčů | Podle Sómadévy | Oceán příběhů (Kathásaritságara), příběhy o hlupácích. https://www.wisdomlib.org/hinduism/book/kathasaritsagara-the-ocean-of-story. V předloze šest koláčů nestačí a sytí až sedmý. |
| `mys-tygrem` | Myš tygrem | Z indické Hitópadéši | Hitópadéša, kniha IV. https://www.hermitary.com/lore/hitopadesha.html |
| `ptak-na-strome` | Pták na stromě | Z indické Mahábháraty | Mahábhárata, Ádi parva. https://www.ibiblio.org/sripedia/ebooks/mb/m01/m01136.htm |
| `hora-s-bylinami` | Hora s bylinami | Z indické Rámájany | Rámájana, Juddhakánda 74. https://www.sanskritdocuments.org/sites/valmikiramayan/yuddha/sarga74/yuddha_74_prose.htm |
| `krepelka-a-ohen` | Křepelka a oheň | Podle Árjašúry | Džátakamálá 16. https://ancient-buddhist-texts.net/English-Texts/Garland-of-Birth-Stories/16-The-Story-of-the-Quails-Young.htm |
| `kleste-pro-babicku` | Kleště pro babičku | Podle Prémčanda | Ídgáh (1933). https://en.wikipedia.org/wiki/Idgah_(short_story). V předloze babička pláče a žehná mu. |
| `chytit-mesic` | Chytit Měsíc | Podle Rabíndranátha Thákura | The Astronomer, Rostoucí měsíc (1913). https://www.gutenberg.org/files/6520/6520-h/6520-h.htm |
| `kabulec-a-mini` | Kábulec a Mini | Podle Rabíndranátha Thákura | Kábulec (1892). https://en.wikipedia.org/wiki/Kabuliwala_(short_story). Vězení vynecháno. Otisk ruky, rozinky a mandle ověřeny v anglickém textu (gutenberg.org/files/2518). |
| `kapesnik-kocour` | Kapesník kocour | Podle Sukumára Ráje | HaDžaBaRaLa (1921). https://en.wikipedia.org/wiki/HaJaBaRaLa. Větu o vejci a kachně dokládá ukázka překladu na lehigh.edu/~amsp. |
| `zeme-zen` | Země, kde vládnou ženy | Podle Rokeji Hossainové | Sultana’s Dream (1905). https://en.wikipedia.org/wiki/Sultana%27s_Dream. Vynechána válka, po které muži zůstali doma. |
| `tetovani-lva` | Lev bez ocasu | Podle perského básníka Rúmího | Masnaví, kniha I. https://masnavi.net/1/25/eng/1/2978/. Autor je už v aplikaci. |
| `hluchy-na-navsteve` | Hluchý na návštěvě | Podle perského básníka Rúmího | Masnaví, kniha I. https://masnavi.net/2/25/eng/1/3358/. Autor je už v aplikaci. V předloze lékařem anděl smrti Azrael. |
| `zavod-maliru` | Závod malířů | Podle perského básníka Rúmího | Masnaví, kniha I. https://www.masnavi.net/2/25/eng/1/3459. Autor je už v aplikaci. |
| `krikloun-na-lodi` | Křikloun na lodi | Podle perského básníka Saadího | Gulistán I, 7. https://classics.mit.edu/Sadi/gulistan.2.i.html. V předloze jde o otroka. |
| `posledni-chvat` | Poslední chvat | Podle perského básníka Saadího | Gulistán I, 27. https://classics.mit.edu/Sadi/gulistan.2.i.html |
| `bavlna-a-vlna` | Bavlna a vlna | Podle perského básníka Saadího | Gulistán I, 39. https://classics.mit.edu/Sadi/gulistan.2.i.html |
| `mesec-z-okna` | Měšec z okna | Podle perského básníka Saadího | Gulistán I, 13. https://classics.mit.edu/Sadi/gulistan.2.i.html. Pokračování, kde chudák peníze utratí a král ho vyžene, vynecháno. |
| `tricet-ptaku` | Třicet ptáků | Podle perského básníka Attára | Ptačí sněm (12. století). https://en.wikipedia.org/wiki/The_Conference_of_the_Birds |
| `dve-sovy` | Dvě sovy | Podle perského básníka Nizámího | Pokladnice tajemství (kolem 1165), Anúšírván a sovy. https://artsandculture.google.com/asset/folio-from-a-makhzan-al-asrar-treasury-of-secrets-by-nizami-d-1209-recto-nushirwan-listens-to-the-owls-verso-the-third-article-on-incidents-of-the-world-and-day-and-night-reversal/RwH0bN0DRLnDMw. Děj ověřen v popisech rukopisných ilustrací (Cleveland Museum of Art, Art Institute of Chicago). |
| `hadanka-sachu` | Hádanka jménem šachy | Podle perského básníka Firdausího | Kniha králů (kolem 1010). https://www.chess.com/blog/ramin18/history-of-chess-in-iran-persia |
| `chlapec-od-simorga` | Chlapec v ptačím hnízdě | Podle perského básníka Firdausího | Kniha králů, Zál a Símorg. https://en.wikipedia.org/wiki/Zal |
| `pisen-o-domove` | Písnička o domově | Podle Nizámího Arúzího | Čtyři rozpravy (12. století). https://en.wikipedia.org/wiki/%C4%8Cah%C4%81r_maq%C4%81la. Boty a pět tisíc dinárů potvrzuje i anglický úvod k Rúdakího básním. |
| `lampa-a-satek` | Lampa a šátek | Podle Al-Džáhize | Kniha lakomců, lidé z Chorásánu. https://mawdoo3.com/قصص_من_كتاب_البخلاء_للجاحظ |
| `rybar-a-dzin` | Rybář a džin | Z Tisíce a jedné noci | Rybář a džin. https://en.wikipedia.org/wiki/The_Fisherman_and_the_Jinni. Vložené příběhy vynechány. |
| `ostrov-velryba` | Ostrov, který se pohnul | Z Tisíce a jedné noci | První Sindibádova cesta. https://en.wikipedia.org/wiki/Sinbad_the_Sailor |
| `holubi-v-siti` | Holubi v síti | Z arabské knihy Kalíla a Dimna | Kalíla a Dimna, Holubice obojková. https://www.metmuseum.org/art/collection/search/453109 |
| `liska-kazatelem` | Liška kazatelem | Podle Ahmada Šaukího | برز الثعلب يوما. https://ar.wikisource.org/wiki/برز_الثعلب_يوما |
| `liska-a-stin` | Liška a stín | Podle Chalíla Džibrána | The Fox, Šílenec (1918). https://www.gutenberg.org/ebooks/5616 |
| `otravena-studna` | Otrávená studna | Podle Chalíla Džibrána | The Wise King, Šílenec (1918). https://www.gutenberg.org/ebooks/5616 |
| `oko-vidi-horu` | Oko vidí horu | Podle Chalíla Džibrána | The Eye, Šílenec (1918). https://www.gutenberg.org/ebooks/5616 |
| `mysi-z-nebe` | Myši z nebe | Podle Chalíla Džibrána | The Wise Dog, Šílenec (1918). https://www.gutenberg.org/ebooks/5616 |
| `krocani-princ` | Krocaní princ | Podle rabiho Nachmana | Krocaní princ. https://en.wikipedia.org/wiki/The_Rooster_Prince |
| `terce-na-stodole` | Terče na stodole | Podle Jakoba Kranze z Dubna | Podobenství Maggida z Dubna. https://en.wikipedia.org/wiki/Jacob_ben_Wolf_Kranz. Podobenství se připisuje Maggidovi, kulisy se v podáních liší (zeď, stodola, stromy). |
| `salomoun-a-vcela` | Šalomoun a včela | Podle Ch. N. Bialika | Král Šalomoun a včela, Agadot (1933). https://jewishbookcouncil.org/book/king-solomon-and-the-bee |
| `cizi-cepice` | Cizí čepice | Podle Šoloma Alejchema | Kvůli čepici (1913). https://www.ebsco.com/research-starters/literature-and-writing/account-hat-sholom-aleichem |
| `sedm-dobrych-let` | Sedm dobrých let | Podle J. L. Perece | Sedm dobrých let (kolem 1900). https://www.jewishbookcouncil.org/book/seven-good-years-a-yiddish-folktale. Konec se v podáních liší: jinde rodina zlato předá potřebnějším. |
| `konik-hrbacek` | Koník Hrbáček | Podle P. P. Jeršova | Koník Hrbáček (1834). https://ru.wikipedia.org/wiki/Конёк-Горбунок. Jen začátek, dohonění bratrů a rada koníka podle shrnutí. |
| `surale` | Šurale a dřevorubec | Podle Gabdully Tukaje | Šurale (1907). https://www.culture.ru/poems/23834/shurale. Smích ostatních skřetů a zaklíněné prsty: znanierussia.ru, Шурале (поэма). Jméno Loni (Byltyr): anglický překlad na kitaphane.tatarstan.ru. Závěrečná věta skřetů je volně. |
| `stika-pred-soudem` | Štika před soudem | Podle Leonida Hlibova | Щука (1858). https://osvita.ua/school/literature/g/67600/. Stejný námět má i Krylovova Štika (v aplikaci není). |
| `ukradene-slunce` | Kdo vrátil Slunce | Podle Petra Ispiresca | Greuceanu (1876). https://ro.wikisource.org/wiki/Greuceanu. Končí v půlce pohádky. Klíčem byl drakův malíček, to je vynecháno. |
| `mlcenlivy-vudce` | Mlčenlivý vůdce | Podle Radoje Domanoviće | Вођа (1901). https://domanovic.org/tag/leader/. V předloze lidé cestou hynou, to je vynecháno. |
| `vysoke-podpatky` | Vysoké podpatky | Podle Ömera Seyfettina | Yüksek Ökçeler (1917). https://www.turkedebiyati.org/yuksek-okceler-omer-seyfettin/. Shrnutí doslova potvrzuje návrat k podpatkům i větu o klidu na duši. |
| `muz-na-rakete` | Muž na raketě | Podle Evliji Čelebiho | Kniha cest (17. století). https://en.wikipedia.org/wiki/Lagâri_Hasan_Çelebi |
| `kridla-nad-morem` | Křídla nad mořem | Podle Evliji Čelebiho | Kniha cest (17. století). https://en.wikipedia.org/wiki/Hezârfen_Ahmed_Çelebi. Vynecháno, že ho pak sultán poslal do vyhnanství. |
| `pul-kralovstvi-za-lez` | Půl království za lež | Podle Hovhannese Tumanjana | Lhář (1907). https://armeniapedia.org/wiki/Hovhannes_Tumanian:_The_Liar |
| `anahit` | Princ se učí tkát | Podle Ghazarose Aghajana | Anahit (1881). https://en.wikipedia.org/wiki/Anahit_(fairy_tale) |
| `ukolebavka` | Co udělala ukolébavka | Podle Iakoba Gogebašviliho | Co udělala ukolébavka (1890). https://dspace.tsu.ge/handle/123456789/1331 |
| `usvit-a-soumrak` | Úsvit a Soumrak | Podle F. R. Faehlmanna | Koit ja Hämarik (1840). https://eestielu.ca/the-yearly-rendezvous-of-dawn-and-dusk/ |
| `mnich-kaprem` | Mnich kaprem | Podle Uedy Akinariho | Kapr z mých snů, Příběhy za měsíce a deště (1776). https://americanliterature.com/author/lafcadio-hearn/short-story/the-story-of-kogi-the-priest. Ověřeno v převyprávění L. Hearna. Rozkrájení kapra a dohra s hosty vynechány. |
| `vana-a-drevaky` | Vana a dřeváky | Podle Džippenši Ikkua | Tókaidóčú hizakurige (1802). https://mokuhankan.com/delight/hizakurige.html |
| `kocour-a-kolacek` | Kocour a lepivý koláček | Podle Nacumeho Sósekiho | Jsem kocour (1905). https://www.supersummary.com/i-am-a-cat/summary/ |
| `nejlepsi-boby` | Nejlepší boby na světě | Podle Lu Süna | Vesnické divadlo (1922). https://www.marxists.org/archive/lu-xun/1922/10/x01.htm |
| `muz-ktery-skoupil-ovoce` | Muž, který skoupil ovoce | Podle Pak Či-wona | Příběh pana Ho (kolem 1780). https://ko.wikipedia.org/wiki/허생전. Desetinásobnou cenu potvrzují korejská shrnutí (sgsg.hankyung.com). Závěrečná věta je z předlohy, shrnutí uvádějí jen povzdech nad slabým obchodem. |
| `pistala-na-vlny` | Píšťala, která tišila vlny | Podle mnicha Irjona | Samguk jusa (13. století). https://ko.wikipedia.org/wiki/만파식적 |
| `kral-ze-skaly` | Skála, která odplula | Podle mnicha Irjona | Samguk jusa (13. století). https://en.wikipedia.org/wiki/Yeonorang_and_Seonyeo |
| `nebe-a-zeme` | Dva rýžové koláčky | Podle Trần Thế Phápa | Lĩnh Nam chích quái (14. století). https://en.wikipedia.org/wiki/Bánh_chưng. Koláčky bánh chưng a bánh giầy. |
| `cervene-melouny` | Melouny z ostrova | Podle Trần Thế Phápa | Lĩnh Nam chích quái (14. století). https://en.wikipedia.org/wiki/The_Legend_of_Mai_An_Tiêm. Ostrov místo pobřeží znají až pozdější podání. |
| `pul-bananovniku` | Půl banánovníku | Podle Josého Rizala | The Tortoise and the Monkey (1889). https://www.kapitbisig.com/node/1114. Jen první půlka bajky, dál opice želvě banány sní a želva se mstí. |
| `kancil-na-lodi` | Kančil na lodi | Ze sbírky Waltera Skeata | Fables and Folk-Tales from an Eastern Forest (1901), č. 3. https://elfinspell.com/FolkloreCollections/Skeat-FablesAndFolk-Tales/Fable-3.html. Konec, kde kančil žraloka vytáhne na břeh a zabije, vynechán. |
| `zelva-se-pretahuje` | Želva se přetahuje | Ze sbírky R. H. Nassaua | Where Animals Talk (1912), č. 5. https://gutenberg.org/files/58900/58900-h/58900-h.htm |
| `zabak-poslem` | Žabák poslem do nebe | Ze sbírky Héliho Chatelaina | Folk-Tales of Angola (1894), č. 13. https://en.wikipedia.org/wiki/Kimanaueze. Jen začátek. Žabák nakonec nevěstu na zem opravdu dostane. |
| `had-pod-kamenem` | Had pod kamenem | Ze sbírky Wilhelma Bleeka | Reynard the Fox in South Africa (1864), č. 5. https://gutenberg.org/cache/epub/73413/pg73413-images.html |
| `sakal-a-kohout` | Šakal zavřel oči | Ze sbírky Wilhelma Bleeka | Reynard the Fox in South Africa (1864), č. 12. https://gutenberg.org/cache/epub/73413/pg73413-images.html |
| `daman-bez-ocasu` | Daman a ocas | Ze sbírky Henryho Callawaye | Nursery Tales of the Zulus (1868), s. 355. https://en.wikisource.org/wiki/Primitive_Culture/Chapter_X. Shrnuje i E. B. Tylor, Primitive Culture. |
| `netopyr-a-roh` | Netopýr a zapomenutý roh | Ze sbírky Elphinstona Dayrella | Folk Stories from Southern Nigeria (1910), č. 12. https://worldoftales.com/African_folktales/Nigerian_folktale_12.html. Zkráceno o noční krádež jídla a soud. |
| `dum-ktery-mluvi` | Dům, který mluví | Ze sbírky George Batemana | Zanzibar Tales (1901), The Hare and the Lion. https://gutenberg.org/cache/epub/37472/pg37472-images.html |
