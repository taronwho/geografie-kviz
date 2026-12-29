# Dobývání – kontrola a opravy (24. 12. 2026, schéma 109)

Kontrola celého módu ve třech oblastech (mapa a pravidla, boti a odměny, aplikace). Tady je serverová část: co bylo špatně, jak to je teď
a který test to hlídá. Změny jsou v `supabase/schema.sql` (bloky 21 až 42, verze 109) a v `supabase/aktualizace-108-na-109.sql`. Každá oprava
má podtest v `tests/sql-conquest-kontrola.test.js`, který proti schématu 107 padá.

## Seznam oprav

| | Co bylo špatně | Jak to je teď |
|---|---|---|
| 1 | Lobby a minutový běh zamykaly hry v různém pořadí a mohly se navzájem zablokovat. Chyba v jedné hře shodila celý minutový běh i s upozorněními | Nejdřív zámek hráče (`conquest_player_lock`), pak hry podle id. Chyba jedné hry se v `conquest_bots_tick` zachytí a ostatní běží dál |
| 2 | Odměna se označila za vyzvednutou dřív, než ji aplikace uložila. Výpadek ji vzal navždy, a nevyzvednutá hra zmizela po 7 dnech | Server ji s pevným klíčem vrací, dokud ji aplikace nepotvrdí (`conquest_claim_ack`), nevyzvednuté hry nabízí 60 dní (`unclaimed`) |
| 3 | Vyřazený člověk ve hře jen s boty nemohl chtít další kolo a čekal na konec času | Když na mapě není jiný člověk s územím, rozhoduje on (`conquest_round_voter`). V rychlé hře od schématu 129 začne další kolo samo |
| 4 | Při posledním tahu člověka boti kolo hned dohráli a do bitvy už se nepřidali ani nebránili | Dokud běží bitva s člověkem, kolo za dohrané neplatí |
| 5 | Důl a věž se počítaly za opevnitelné, takže kolo na plné mapě čekalo na čas | `conquest_round_player_done` počítá jen to, co se opravdu dá postavit |
| 6 | Bitva mohla mít termín až po konci hry a odpověď v ní propadla | Termín je nejpozději konec hry. Útok méně než 20 s a přidání méně než 10 s před koncem server odmítne s vysvětlením |
| 7 | Tah za poklad dobytý na přelomu kol propadl do minulého kola | Patří do kola, kdy se bitva vyhodnotila |
| 8 | Tlačítko Přidat se svítilo i tam, kde server přidání odmítl | `can_join` a `conquest_siege_join` mají jednu společnou podmínku |
| 9 | Po odchodu hráče nebo odebrání bota hra se samými připravenými nezačala | Začne hned |
| 10 | Rychlá hra zmizela 7 dní po založení, i když do ní někdo přišel před chvílí | Počítá se od posledního přidání |
| 11 | Když si soupeř po hře smazal účet, ostatní přišli o odměnu | Počítají se hráči ze začátku hry (`players_start`) |
| 12 | Dvě zařízení naráz překročila šest her, zrušené hry obešly limit 30 pozvánek za hodinu | Zámek hráče a samostatný záznam pozvánek (`conquest_invite_log`) |
| 13 | Blokovaní hráči se potkali v Rychlé hře | Každý dostane svou |
| 14 | Hry jen s lidmi minutový běh vynechal, takže neskončily, dokud je někdo neotevřel | Uzavírá i je, bere jen hry s termínem v minulosti |
| 15 | Starý přímý útok bez bitvy šel volat dál | `conquest_move` útok odmítne, útočí se jen bitvou |
| 16 | Data bitvy nesla název správné odpovědi ještě před odpovědí | `answerItem` přijde až po vlastní odpovědi nebo po konci bitvy |
| 17 | Domov a pořadí v lobby rozhodovaly o výhře (viz níž) | Ověřené sady domovů v náhodném pořadí |
| 18 | Půl na půl za výhru mělo jinou podmínku než zbytek odměny | Všechny části odměny mají stejné podmínky |
| 19 | Dohrané poslední kolo ukončilo hru dřív, než vyřazený stihl použít Ankh vzkříšení | Hra na něj počká 60 s od posledního tahu |
| 20 | Pravidla podle dotazníku: plná odměna i za hru na půl minuty, XP podle nejsilnějšího bota, hru nešlo opustit, v lobby se čekalo na jednoho hráče, slib upozornění u věže | Popis je v docs/ODMENY-DOBYVANI.md (oddíl 10), docs/DOBYVANI-BOTI.md a docs/DOBYVANI-STAVBY.md |
| 21 | Hnízdo: nákup a výměna ze dvou zařízení naráz utratily stejná peříčka dvakrát | Společný zámek hráče pro nákup, příhoz, sázku a výměnu (`tests/sql-nest-burza.test.js`) |

Navíc přibylo upozornění **Dobývání: hra začala** (`conquest_start_push_items`): dostanou ho lidé ve hře kromě toho, kdo ji spustil, a jen
dokud ještě nehráli. U rychlých her chodí 5 minut od začátku.

## Opuštění hry a odebrání z lobby

- `conquest_quit(game)`: jen hráč běžící hry bez území a bez rozehrané bitvy, i s Ankhem v zásobě (vzdá se ho v této hře). Hra se mu dál
  nepočítá do šesti, v Moje hry není a na jeho Ankh se nečeká. Odměnu, na kterou má nárok, dostane po konci hry.
- `conquest_kick(game, player)`: jen správce lobby, jen člověka, který neklikl na Chci hrát. Odebraný dostane při otevření lobby zprávu
  (`kicked`, 24 hodin) a do téže hry se vrátí jen na pozvání (`conquest_kicks`). Zbylí připravení hned začnou.

## Férové domovy

Do schématu 107 dostal první hráč náhodné území a každý další to, které bylo nejdál od ostatních. Z okraje mapy se ale hraje mnohem líp než
ze středu (Island nebo Irsko mají málo sousedů a celý region na dosah), takže o výhře často rozhodl domov, ne hra. Od pěti hráčů navíc
rozhodovalo i pořadí v lobby.

Domovy teď tvoří **předem ověřené sady**, podobně jako startovní pozice u deskové hry. Pro každou mapu a počet hráčů jich je několik
(`conquest_home_sets`, většinou 6 až 12), hra jednu vylosuje a rozdá ji hráčům v náhodném pořadí (`conquest_homes`). Domovy v sadě spolu
nesousedí, jen v Česku pro 6 hráčů smí jedna dvojice (na 14 území to jinak skoro nejde). Každá sada prošla 1 200 hrami hráčů stejné síly: polovina
Blesk, čtvrtina hra na 12 hodin, čtvrtina na 3 dny. Žádný domov v nich neměl šanci přes zhruba 1,45 ani pod 0,55 násobku férového podílu.

Kde takových sad není dost, doplňují je nejlepší z ostatních (nejvýš 1,7 a nejméně 0,5): Evropa pro 5 a 6, Asie pro 4, 7 a 8, Amerika pro 6 až 8 a
Afrika pro 8. **Evropa pro 7 a 8 hráčů** férovou sadu zatím nemá: britské ostrovy, Pyrenejský poloostrov a Benelux jsou příliš silné a zbytek
mapy je proti nim slabý. Tam se domovy vybírají po staru, jen je hráči dostanou v náhodném pořadí.

Šance = podíl výher krát počet hráčů, takže 1 je přesně férové a 2 znamená dvakrát častější výhru. Měřeno hrami Mudrlantů (jeden z nich hraje
s časy a chováním člověka), Blesk na 20 minut, 2 000 her na řádek (pro 7 a 8 hráčů 1 200). Počítají se domovy aspoň s 60 hrami. Poslední čtyři
sloupce říkají, v jakém podílu případů dostal hráč domov s šancí přes 1,5 a pod 0,5.

| Mapa a hráčů | Pořadí v lobby před | po | Nejlepší domov před | po | Nejhorší domov před | po | Nad 1,5 před | po | Pod 0,5 před | po |
|---|---|---|---|---|---|---|---|---|---|---|
| Evropa 2 | 0,87 až 1,13 | 0,99 až 1,01 | Irsko 1,79 | Estonsko 1,31 | Moldavsko 0,20 | Švýcarsko 0,69 | 22 % | 0 % | 13 % | 0 % |
| Evropa 3 | 0,73 až 1,21 | 0,95 až 1,05 | Irsko 2,18 | Švédsko 1,39 | Chorvatsko 0,16 | Černá Hora 0,58 | 32 % | 0 % | 39 % | 0 % |
| Evropa 4 | 0,82 až 1,18 | 0,91 až 1,05 | Island 2,23 | Slovensko 1,45 | Rakousko 0,00 | Lotyšsko 0,56 | 35 % | 0 % | 41 % | 0 % |
| Evropa 5 | 0,91 až 1,11 | 0,89 až 1,07 | Spojené království 2,92 | Lucembursko 1,49 | Rakousko 0,00 | Lotyšsko 0,43 | 36 % | 0 % | 23 % | 3 % |
| Evropa 6 | 0,65 až 1,25 | 0,95 až 1,04 | Island 2,06 | Lucembursko 1,69 | Rakousko 0,00 | Švýcarsko 0,59 | 31 % | 17 % | 34 % | 0 % |
| Afrika 2 | 0,93 až 1,07 | 0,98 až 1,02 | Lesotho 1,15 | Lesotho 1,27 | Guinea-Bissau 0,89 | Etiopie 0,73 | 0 % | 0 % | 0 % | 0 % |
| Afrika 3 | 0,84 až 1,23 | 0,94 až 1,05 | Lesotho 1,36 | Etiopie 1,47 | Tunisko 0,45 | Gambie 0,56 | 0 % | 0 % | 5 % | 0 % |
| Afrika 4 | 0,62 až 1,45 | 0,93 až 1,12 | Lesotho 1,74 | Lesotho 1,31 | Benin 0,25 | Malawi 0,41 | 18 % | 0 % | 26 % | 4 % |
| Afrika 5 | 0,63 až 1,51 | 0,88 až 1,17 | Svazijsko 2,17 | Sierra Leone 1,46 | Nigérie 0,19 | Gabon 0,68 | 15 % | 0 % | 29 % | 0 % |
| Afrika 6 | 0,58 až 1,65 | 0,90 až 1,14 | Svazijsko 2,49 | Jižní Súdán 1,55 | Benin 0,22 | Ghana 0,39 | 21 % | 4 % | 36 % | 2 % |
| Asie 2 | 0,73 až 1,27 | 0,99 až 1,01 | Východní Timor 1,35 | Východní Timor 1,48 | Izrael 1,02 | Severní Korea 0,52 | 0 % | 0 % | 0 % | 0 % |
| Asie 3 | 0,75 až 1,47 | 0,96 až 1,05 | Východní Timor 1,61 | Kambodža 1,45 | Bangladéš 0,17 | Filipíny 0,60 | 35 % | 0 % | 11 % | 0 % |
| Asie 4 | 0,46 až 1,65 | 0,97 až 1,04 | Východní Timor 1,86 | Spojené arabské emiráty 1,54 | Bangladéš 0,20 | Rusko 0,71 | 26 % | 4 % | 20 % | 0 % |
| Asie 5 | 0,46 až 1,75 | 0,97 až 1,06 | Jordánsko 2,63 | Libanon 1,60 | Vietnam 0,08 | Brunej 0,69 | 20 % | 2 % | 27 % | 0 % |
| Asie 6 | 0,56 až 1,81 | 0,90 až 1,08 | Jordánsko 2,72 | Jordánsko 1,51 | Kambodža 0,16 | Omán 0,64 | 25 % | 2 % | 30 % | 0 % |
| Amerika 2 | 0,83 až 1,17 | 1,00 až 1,00 | Argentina 1,31 | Paraguay 1,40 | Dominikánská republika 0,50 | Kuba 0,58 | 0 % | 0 % | 0 % | 0 % |
| Amerika 3 | 0,70 až 1,18 | 0,90 až 1,07 | Paraguay 1,90 | Panama 1,42 | Haiti 0,09 | Jamajka 0,81 | 20 % | 0 % | 4 % | 0 % |
| Amerika 4 | 0,71 až 1,30 | 0,96 až 1,03 | Argentina 2,10 | Kolumbie 1,46 | Haiti 0,17 | Nikaragua 0,53 | 25 % | 0 % | 25 % | 0 % |
| Amerika 5 | 0,72 až 1,31 | 0,88 až 1,06 | Peru 3,20 | Uruguay 1,50 | Haiti 0,15 | Guyana 0,45 | 17 % | 0 % | 17 % | 5 % |
| Amerika 6 | 0,81 až 1,40 | 0,89 až 1,14 | Peru 2,71 | Paraguay 1,55 | Jamajka 0,15 | Surinam 0,57 | 16 % | 6 % | 17 % | 0 % |
| Česko 2 | 0,99 až 1,01 | 1,00 až 1,00 | Ústecký kraj 1,23 | Karlovarský kraj 1,25 | Olomoucký kraj 0,74 | Praha 0,83 | 0 % | 0 % | 0 % | 0 % |
| Česko 3 | 0,97 až 1,06 | 0,94 až 1,04 | Ústecký kraj 1,25 | Karlovarský kraj 1,15 | Pardubický kraj 0,65 | Středočeský kraj 0,75 | 0 % | 0 % | 0 % | 0 % |
| Česko 4 | 0,91 až 1,08 | 0,92 až 1,12 | Ústecký kraj 1,37 | Karlovarský kraj 1,26 | Pardubický kraj 0,41 | Kraj Vysočina 0,67 | 0 % | 0 % | 5 % | 0 % |
| Česko 5 | 0,84 až 1,18 | 0,87 až 1,10 | Praha 1,42 | Ústecký kraj 1,36 | Pardubický kraj 0,47 | Královéhradecký kraj 0,56 | 0 % | 0 % | 9 % | 0 % |
| Česko 6 | 0,80 až 1,16 | 0,91 až 1,23 | Praha 1,67 | Praha 1,51 | Pardubický kraj 0,35 | Kraj Vysočina 0,57 | 16 % | 14 % | 6 % | 0 % |
| Afrika 7 | 0,58 až 1,96 | 0,88 až 1,15 | Svazijsko 3,09 | Etiopie 1,49 | Nigérie 0,00 | Mauritánie 0,42 | 20 % | 0 % | 32 % | 5 % |
| Afrika 8 | 0,67 až 1,58 | 0,85 až 1,33 | Svazijsko 3,16 | Středoafrická republika 1,48 | Konžská republika 0,23 | Konžská republika 0,59 | 14 % | 0 % | 24 % | 0 % |
| Asie 7 | 0,60 až 1,88 | 0,87 až 1,11 | Východní Timor 2,21 | Afghánistán 1,54 | Vietnam 0,15 | Kambodža 0,40 | 19 % | 3 % | 31 % | 2 % |
| Asie 8 | 0,69 až 1,83 | 0,87 až 1,09 | Východní Timor 1,96 | Jižní Korea 1,84 | Kambodža 0,20 | Filipíny 0,55 | 29 % | 6 % | 25 % | 0 % |
| Amerika 7 | 0,72 až 1,67 | 0,86 až 1,15 | Argentina 2,57 | Belize 1,90 | Jamajka 0,07 | Ekvádor 0,46 | 29 % | 29 % | 34 % | 7 % |
| Amerika 8 | 0,82 až 1,63 | 0,78 až 1,19 | Peru 2,10 | Belize 1,63 | Kolumbie 0,10 | Portoriko 0,56 | 22 % | 19 % | 6 % | 0 % |

V ostatních podobách hry (3, 4 a 6 hráčů, 1 000 her na řádek) vychází sady podobně, jen s o něco větším rozptylem:

| Hra | Nejlepší domov | Nejhorší domov |
|---|---|---|
| 12 hodin, Mudrlanti | 1,30 až 2,02 | 0,28 až 0,72 |
| 3 dny, Mudrlanti | 1,24 až 1,75 | 0,46 až 0,81 |
| Blesk, Mudrlátka | 1,21 až 2,00 | 0,29 až 0,68 |
| Blesk, Super Mudrlanti | 1,32 až 2,94 | 0,15 až 0,70 |

Super Mudrlanti hrají cíleně na celé regiony, takže pro ně mají stejné domovy jinou cenu. Nejkrajnější čísla patří domovům, které jsou jen v jedné
sadě, a pravidlo do schématu 107 mělo i v Blesku mezi Mudrlanty krajní hodnoty 3,20 a 0,00.

### Jak sady najít znovu

Po změně mapy, regionů nebo pravidel:

1. `node scripts/dobyvani-domovy.js hledej <mapa> <hráčů>` vypíše řádek do `conquest_home_sets` (2 až 10 minut na řádek, `LOG=1` ukáže průběh).
2. Řádek vložit do `supabase/schema.sql` a do nové aktualizace.
3. `node scripts/dobyvani-domovy.js over` změří, co ve schématu je, `stare` změří pravidlo do schématu 107.

Pravidla hry jsou pro měření přepsaná do `scripts/dobyvani-model.js`. Když se v databázi změní chování botů nebo bodování, musí se změnit i tam.
