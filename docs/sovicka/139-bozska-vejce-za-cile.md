## 139. Božská vejce za pevné cíle: prověření, prahy a fakta (27. 12. 2026, prahy schválené, vejce zatím nepostavena)

**První tři vejce jsou postavená 30. 12. 2026, viz oddíl [180](180-bozska-vejce.md).** Níž je příprava z 27. 12. 2026.

Zadání uživatele 27. 12. 2026: nový stupeň vajec **Božská**, nad legendárními. Nahrazuje návrh se sedmi pečetěmi a čtyřmi strážci (oddíl 134), jeho logika `nest-bozske.js` zůstává nezapojená.

### 139.1 Pravidla ze zadání

- Nepadají náhodně. Každé je odměna za pevný cíl, jednou na hráče.
- Splněný cíl platí napořád. Práh se smí snížit, nikdy zvýšit.
- Počítá se i to, co hráč dochoval dřív.
- V podmínkách nikdy „všechny“, vždy pevný počet.

### 139.2 Co hra zpětně ví

| Cíl | Odkud | Od kdy |
|---|---|---|
| Správné odpovědi z Mytologie | Statistiky (`mudrlant.statistiky`, `t` + nově `g`), v účtu v `bonus_progress` | asi od 26. 11. 2026, bez Bleskovky, Přežití, Bosse, Karetního duelu, Dobývání a Učit se |
| Výhry nad Bossem týdne | tabulka `boss_results` (`defeated`), v zařízení `counters.bossWins` | od týdne 9. 11. 2026 |
| Dochovaní tvorové | den dospění a den příchodu u tvorů v Hnízdě i ve vzpomínkách | od začátku, kromě tvorů, které hráč mezitím vyměnil nebo daroval |

Od tohoto oddílu se počítá i zbytek:

- `Stats.recordOther(stav, téma, správně)` ukládá odpovědi z ostatních her do `g` (téma → [odpovědi, správně]). Okno Statistiky je neukazuje, aby se jeho čísla nezměnila. `Stats.correctIn(stav, téma)` sečte všechny hry. V účtu se `g` skládá po zařízeních jako ostatní počítadla (`bonus-sync.js`).
- `state.dch` v Hnízdě = druh → první den, kdy u hráče dospěl. Zapisuje `settle`, zůstane i po odchodu tvora a při sloučení platí dřívější den. Čte se přes `Nest.raised(stav)`. **Dochovaný** = dospěl u hráče. Tvor, který přišel už dospělý, se nepočítá, jinak by si cíl šlo koupit. Mládě z výměny, které u hráče doroste, se počítá.

### 139.3 Prahy podle skutečných dat

**Schváleno uživatelem 27. 12. 2026: platí sloupec Návrh.** Od téhle chvíle se práh smí jen snížit.

Základ: 6 účtů s postupem, 3 hrají pravidelně. Nejvíc správných odpovědí z Mytologie 36 za 30 dní, tedy asi jedna denně, bez dalších her. Boss: 21 pokusů po týdnech, 4 výhry, z posledních čtyř týdnů třetina, nejvíc má jeden hráč 2. Doba u tvorů je střed ze 600 simulací s pravidly losování, včetně 11 týdnů od vejce k dospělosti, bez dárků a nákupů. První číslo je pro jedno vejce týdně, druhé pro jedno a půl.

| Vejce | Původní zadání | Jak dlouho | Návrh (platí) | Jak dlouho |
|---|---|---|---|---|
| Vejce chaosu (Pchan-ku) | 3 legendární | přes 10 let | 2 super vzácní nebo legendární | 9 / 7 měsíců |
| Sluneční vejce (Velký Kejhal) | 10 ptáků | 5 měsíců i se sovami | beze změny, sovy se počítají | 5 měsíců |
| Lazuritové vejce (Cheprer) | 5 bezobratlých | 22 / 14 měsíců | 3 bezobratlí | 12 / 8 měsíců |
| Stříbrné vejce s hadem (Fanés) | 300 odpovědí | asi 9 měsíců bez zvláštní snahy, 10 denně jen měsíc | beze změny, jediný cíl, který jde uspíšit | |
| Pětice vajec (Pariacaca) | 5 výher | asi 15 týdnů při třetině výher | beze změny, sedí k pěti vejcím z mýtu | |
| Tyrkysové vejce s pery (Quetzalcoatl) | 4 plazi | 25 / 17 měsíců | 3 plazi nebo obojživelníci | 16 / 11, s novými žábami asi 10 měsíců |
| Vejce třiceti ptáků (Símurgh) | 6 božských | znamená všech šest, proti pravidlu „nikdy všechny“ | 5 božských | |

### 139.4 Fakta ověřená aspoň ve dvou zdrojích (s výhradami níž)

Vejce je v pramenech doložené u čtyř ze sedmi bytostí:

- **Pchan-ku:** zrozen v chaosu podobném vejci, 18 000 let odděloval nebe od země. Dodnes má chrámy, zobrazovat uctivě, bez umírání.
- **Velký Kejhal:** vejce Velkého Kejhala je v Textech rakví a v Knize mrtvých, vykládá se jako vejce slunce. Druh husy je sporný (husice nilská, nebo husa běločelá). České jméno je náš překlad.
- **Fanés:** vylíhl se ze zářivého (stříbrného) vejce, které stvořil Chronos. Had ovíjí na reliéfu z Modeny jeho tělo, ne vejce, na vejci je tedy jen ozdoba.
- **Pariacaca:** pět vajec, z nich pět sokolů, kteří se stali lidmi (rukopis z Huarochirí). Hora je pro místní nejspíš dodnes posvátná.

U tří vejce doložené **není** a text hry to nesmí tvrdit:

- **Cheprer:** skarabeus jako ranní slunce, amulety z lazuritu. Samice brouka klade vajíčko do kuličky trusu.
- **Quetzalcoatl:** jméno znamená opeřený had. Had z vejce je v Mexiku jiný, Tajëëw z příběhu Mixeů o králi Kondoyovi.
- **Símurgh:** persky sí murgh = třicet ptáků (Attár, k cíli jich dorazí třicet). Vychovala Zála. V Attárově súfijské básni zastupuje Boha, slovo božská proto nespojovat přímo s ní.

Zdroje: The Past, Encyclopedia.com a Wu (Pchan-ku), Maravelia 2019 a Renouf (Kejhal), McClung Museum a Fitzwilliam Museum (Cheprer), Theoi a Museo Galileo (Fanés), Anthropologica 1991 a IFEA (Pariacaca), UCSD a Encyclopedia.com (Quetzalcoatl), Boston University a Muzeum islámského umění v Berlíně (Símurgh). Britannica a Iranica se nepodařilo otevřít.

### 139.5 Co zatím není

Vejce, tvorové, obrázky ani nic viditelného v aplikaci. Další krok je návrh, jak se o vejce hráč stará, co přinese v Karetním duelu a kolik budou stát obrázky.
