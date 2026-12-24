# Dobývání – kontrola a opravy (24. 12. 2026, schéma 108)

Kontrola celého módu ve třech oblastech (mapa a pravidla, boti a odměny, aplikace). Tady je serverová část: co bylo špatně, jak to je teď
a který test to hlídá. Změny jsou v `supabase/schema.sql` (bloky 21 až 42, verze 108) a v `supabase/aktualizace-107-na-108.sql`. Každá oprava
má podtest v `tests/sql-conquest-kontrola.test.js`, který proti schématu 107 padá.

## Seznam oprav

| | Co bylo špatně | Jak to je teď |
|---|---|---|
| 1 | Lobby a minutový běh zamykaly hry v různém pořadí a mohly se navzájem zablokovat. Chyba v jedné hře shodila celý minutový běh i s upozorněními | Nejdřív zámek hráče (`conquest_player_lock`), pak hry podle id. Chyba jedné hry se v `conquest_bots_tick` zachytí a ostatní běží dál |
| 2 | Odměna se označila za vyzvednutou dřív, než ji aplikace uložila. Výpadek ji vzal navždy, a nevyzvednutá hra zmizela po 7 dnech | Server ji s pevným klíčem vrací, dokud ji aplikace nepotvrdí (`conquest_claim_ack`), nevyzvednuté hry nabízí 60 dní (`unclaimed`) |
| 3 | Vyřazený člověk ve hře jen s boty nemohl chtít další kolo a čekal na konec času | Když na mapě není jiný člověk s územím, rozhoduje on (`conquest_round_voter`) |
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

Domovy teď tvoří **předem ověřené sady**, podobně jako startovní pozice u deskové hry. Pro každou mapu a každý počet hráčů jich je několik
(`conquest_home_sets`), hra jednu vylosuje a rozdá ji hráčům v náhodném pořadí (`conquest_homes`). Sada prošla, když v 1 200 hrách
hráčů stejné síly (polovina Blesk, čtvrtina hra na 12 hodin, čtvrtina na 3 dny) měl každý domov šanci zhruba mezi 0,6 a 1,4 násobku férového podílu.
Když sada pro mapu nebo počet hráčů chybí, vybírá se po staru.

Šance = podíl výher krát počet hráčů, takže 1 je přesně férové a 2 znamená dvakrát častější výhru. Měřeno hrami Mudrlantů (jeden z nich hraje
s časy a chováním člověka), Blesk na 20 minut, 2 000 her na řádek. Poslední dva sloupce říkají, z kolika domovů (podle počtu her) byla
šance přes 1,5 a pod 0,5.

<!--TABULKA-->

### Jak sady najít znovu

Po změně mapy, regionů nebo pravidel:

1. `node scripts/dobyvani-domovy.js hledej <mapa> <hráčů>` vypíše řádek do `conquest_home_sets` (2 až 10 minut na řádek).
2. Řádek vložit do `supabase/schema.sql` a do nové aktualizace.
3. `node scripts/dobyvani-domovy.js over` změří, co ve schématu je, `stare` změří pravidlo do schématu 107.

Pravidla hry jsou pro měření přepsaná do `scripts/dobyvani-model.js`. Když se v databázi změní chování botů nebo bodování, musí se změnit i tam.
