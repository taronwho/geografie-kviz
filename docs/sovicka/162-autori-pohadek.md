## 162. Od koho dnes číst: autoři a zdroje pohádek (29. 12. 2026)

Přání uživatele z 28. 12. 2026: „Ať jsou od co nejvíc různých autorů ať jich je opravdu hodně. A vždycky dostane na výběr od jakého autora přečte něco. Taky ať to hlídá ať se pořád neopakují ty stejné.“

### Jak to funguje

- Tvor si přeje pohádku před spaním (Přání dne, oddíl 137). Klepnutí na bublinu otevře okno **Od koho dnes číst?** se šesti knížkami. Na každé je jméno autora a kdo to byl nebo odkud je.
- **Klepnutí na knížku** otevře příběh od toho autora a přání je tím splněné. Do té doby se nic nepočítá, okno jde zavřít a vrátit se později.
- **Všichni autoři** pod knížkami ukážou celý seznam po oblastech (`POLICE`), lidé podle příjmení, lidová vyprávění bez jména autora na konci. Seznam se posouvá. Zpět v telefonu z něj vede na dnešní šestici.
- **Nic se neopakuje.** U autora se vždycky čte to, co hráč ještě nečetl, a teprve když je přečteno všechno, začne se od nejdéle nečteného. Autor, od kterého je přečteno všechno, má na knížce „přečteno všechno“ a do dnešní šestice se dostane, až když nečtení autoři dojdou.
- **Dnešní šestice** se za den nemění. Přednost mají autoři, od kterých hráč ještě nečetl nebo nečetl nejdéle. Lidová vyprávění jsou v ní nejvýš dvě, ať je na výběr hlavně z autorů.
- Počty příběhů se nikde neukazují.

### V kódu

- `nest-pohadky.js`: `AUTORI` (`j` jméno na knížce, `k` kdo to byl nebo odkud, `s` police, `p` původ pod příběhem, `l: 1` lidové vyprávění), `POLICE`, `POHADKY` (`o` = autor).
- `Nest.autoriPohadek(state, dnes)` → `{ nabidka: [{ id, name, info, read }], police: [{ name, autori }] }` (`nest-prani-dne.js`). Co hráč četl, je v `state.pdt` (`b-<id>`), nic nového se neukládá.
- `nest-prani-dne-ui.js`: `authorsHtml`, `shelvesHtml`, styl `.hn-kniha`. Barva desek patří k autorovi a nemění se.
- **Nový autor** = řádek v `AUTORI` a aspoň jeden příběh s řádkem v tabulce zdrojů. Musí být volný k použití (úmrtí nejpozději v roce 1955) a příběh skutečný, pravidla vyprávění jsou v oddílu 137.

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
