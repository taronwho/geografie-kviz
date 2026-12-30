## 181. Dobývání: krátké hry napřed a hrad ve svém státě (30. 12. 2026)

Přání uživatele 30. 12. 2026: štítek „Rychlá hra“ u her na 3 a 7 dní mate a dlouhé hry nemají být hlavní. Hrad Slovinska zdálky vypadá, že stojí v Rakousku.

### 181.1 Nabídka v Lobby
Server drží otevřené čtyři hry (`conquest_presets`, schéma 134): Česko 20 minut (4 hráči), Evropa 20 minut (4), Afrika 60 minut (6) a jedna dlouhá, Evropa 3 dny (6). Česko na 12 hodin a Afrika na 7 dní skončily, prázdné hry se při aktualizaci smazaly a hry s hráči doběhnou.

Štítek hry od serveru říká tempo stejnými jmény jako Založit hru: Blesk, Rychlovka, Odpoledne, Tažení (`tempoOf`). Pořadí v Lobby určuje `openOrder` (přání uživatele 30. 12. 2026): nejdřív hry založené hráči, pak hry od serveru, kde už někdo čeká, a nakonec prázdné. V každé skupině jsou napřed kola po minutách, pak po hodině a hry na dny. Hra, kde aspoň jeden hráč čeká, má zlatý rám a výrazný štítek s počtem (2 z 4 hráčů). Hra založená s volbou Kdokoli se v Lobby ukáže všem, hra S kódem jen pozvaným. Kdo si tempo ještě nevybral, má v Založit hru předvolený Blesk. Pozvánka místo „Rychlá hra“ píše délku hry.

### 181.2 Hrad na malém území
Stavba stojí spodní hranou na středu území. Když je vyšší než místo nad středem, z dálky celá ležela v sousedním státě. `Vzhled.seat` ji zmenší (nejvýš na 72 %) a posune dolů, nejvýš na její střed. Po přiblížení, kdy se do území vejde, stojí jako dřív.
