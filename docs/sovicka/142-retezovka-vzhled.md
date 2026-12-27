## 142. Řetězovka: Mudrlantova kovárna, přehlednější obrazovky (27. 12. 2026)

Přání uživatele: revize Řetězovky podobně jako u Seřaď to, Vah a Tajemné otázky, hezký a promyšlený vzhled a žádný zmatek. Tenhle oddíl
je o obrazovkách. Pravidla, body, Záchrana, odměny, ukládání a databáze se nezměnily, výběr řetězů a otázek popisuje vlastní oddíl.

### Co vadilo dřív

- Ze sedmi článků byly vidět čtyři, sudé byly jen tenké spojky, a začátek cesty se schoval za tři tečky.
- Jméno předmětu bylo na obrazovce třikrát, otázka až pod fotkou a přes fotku šel vodoznak.
- Po chybě možnosti zmizely, takže nebylo vidět, co hráč zvolil a co bylo správně.
- Výsledek ukázal jen názvy, ne čím spolu věci souvisejí. Úvod měl pět odstavců pravidel.

### Obrazovky

- **Úvod:** tmavá zeď kovárny, sova za kovadlinou, žhavý článek, datum, série a řetěz sedmi článků s dnešním stavem. Pod tím tři krátké řádky
  pravidel, jedno hlavní tlačítko (Začít řetěz, Hrát dál, Ukázat výsledek), Cvičná řetězovka a Minulé dny. Ukáže se před první hrou,
  potom vede na něj otazník vpravo dole ve hře. V cvičné hře a v archivu otevře otazník jen okno Jak se hraje.
- **Hra:** nahoře „Článek 3 ze 7 · za 3 body“, body celkem a řetěz sedmi stejně velkých článků, celý na šířku displeje i na 360 px. Hotový článek
  je zlatý s ikonou druhu věci, zachráněný tyrkysový se štítem, aktuální rozžhavený, zbylé jsou tmavé železo s číslem. Ikona se ukáže až
  u hotového článku, ať nenapoví. Klepnutí na řetěz otevře okno Cesta řetězu od začátku.
- Karta otázky: „Jdeme od“, jméno a malá fotka (bez fotky zlatá destička s ikonou druhu), hned pod tím otázka. Jméno je mimo otázku jen jednou.
  Přes fotku ani otázku nic neleží, zdroj fotky je malé „i“ v rohu. Krátký úvod z Wikipedie je pod tlačítkem s knížkou v okně.
- Pod čtyřmi možnostmi je jedna řádka, jak je na tom Záchrana.
- **Po odpovědi** zůstanou všechny čtyři možnosti: správná zelená s fajfkou, zvolená špatná červená s křížkem, ostatní ustoupí. Místo
  „Jdeme od“ je zpráva s větou, čím spolu věci souvisejí, a dole tlačítko „Dál na 4. článek“. Nic se nepřepíná samo, každý si větu přečte
  svým tempem.
- **Záchrana:** „Vedle, článek praská“, věta, co klepnutí udělá, a dvě tlačítka: Ukončit (kolik bodů zůstane) a Použít Záchranu (nová otázka).
  Žádná rovnice ani „+1“. Když se Záchrana ptá na stejnou odpověď, správná se neprozradí a zpráva to řekne. Záchrana navíc má stejnou
  obrazovku s obrázkem pomůcky.
- **Výsledek:** body, dosažené články, série, řetěz, XP, pořadí dne a pod tím celý řetěz pod sebou. U každé věci je věta, čím je spojená
  s předchozí (starší řetězy bez vět mají otázku), a jak článek dopadl. Věci za místem přetržení jsou vidět jako dřív, jen šedé a čárkovaně.
  Stránka se posouvá, tlačítka Cvičná řetězovka (v archivu Archiv) a Zpět domů drží dole.
- **Okno článku:** odkud, otázka, čtyři možnosti vyznačené stejně jako ve hře, věta o spojení a jak to dopadlo. **Pořadí dne** má u hráčů malý
  řetěz s počtem článků. **Obrázek ke sdílení** má místo čtverců nakreslený řetěz (`share-card.js`, pole `links`).

### Kde co je

- `chain-ui.js` (úvod, skládání, hra) a `chain-vysledek-ui.js` (výsledek, okna, pořadí), vzor `create(ctx)`, jen HTML. V `chain.js` zůstala
  logika a ovladač. Načítají se před `chain.js`.
- Vzhled: `src/input.css`, oddíl „Řetězovka: Mudrlantova kovárna“, třídy `ret-*`, barvy v proměnných `--ret-*`. Články a kovadlina jsou SVG
  v kódu, obrázky jsou jen hotové `icons/retez/celem.webp`, `prasknuty.webp` a sovy.
- `fitCard` v `chain.js`: když se dlouhá zpráva s dlouhou otázkou nevejde, karta zmenší písmo (`ret-tesno`, `ret-tesno-2`). Nic se neořezává.
- Pohyb: zacvaknutí článku, spojka, záře a prasknutí jen přes `transform` a `opacity`. S omezeným pohybem se stav jen ukáže.
- Dohraný řetěz se zapíše a odešle nejpozději 2,3 s po poslední odpovědi, i když hráč výsledek neotevře (`closeOut`), nebo hned při odchodu.

### Testy

`tests/chain.test.js` (stavba obrazovek, texty, vyznačení možností, výsledek), `tests/e2e-chain.test.js` (celá hra na 360×640 a 390×780, světle
i tmavě: sedm stejných článků na displeji, čtyři možnosti po odpovědi, nic přes otázku, hlavní tlačítka výsledku vidět hned i po
doposunutí), `tests/e2e-archiv.test.js` (řetěz minulého dne).
