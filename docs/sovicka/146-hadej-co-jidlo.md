## 146. Hádej, co jsem: jídlo a pití, ohlášení vyloučením (27. 12. 2026)

Hlášení hráče 27. 12. 2026 u hádanky dne Svíčková na smetaně: otázky za bod došly a byly samé Ne, po „Pocházíš z Česka? Ano.“ chtěla nabídka
3 body za Zemi původu a nikde nestálo, že jde o jídlo. Rozbor všech věcí ukázal, že jídlo bylo nejslabší okruh: slaná jídla měla jen dvě
otázky za bod, které je od sebe odlišily, ostatní okruhy 4 až 13.

### Odkdy co platí

| Změna | Hádanka dne | Volná hra | Archiv |
|---|---|---|---|
| Otázky o jídle a pití, pořadí podle toho, kolik toho rozliší | od 28. 12. 2026 (`QUESTIONS_V6_FROM`) | hned | hned |
| Po Česku se nenabízí Země původu | od 25. 12. 2026 (`usesV4`) | hned | hned |
| Ohlášení toho, co vyplynulo vyloučením | hned (kola po stupních od 22. 12. 2026) | hned | hned |

Body, ceny ani přehrání zápisu se nemění. Dnešní hádanka 27. 12. má pro všechny stejné otázky jako předtím.

### Otázky o jídle a pití

`hadej-co-jidlo.js` (texty, štítky, závěry), odpovědi ručně sepsané v `scripts/hadej-co-jidlo.mjs`, který je zapíše do `data/hadej-co.json`
(271 jídel a nápojů, 3 523 odpovědí). Po každém novém sestavení dat (`scripts/build-hadej*.mjs`) se musí spustit znovu.

- Slaná jídla: maso, ryby, těsto a těstoviny, rýže, brambory, sýr, vejce, rajčata, zelí, omáčka, polévka, knedlík, jí se rukama, teplé, smažené,
  pálivé.
- Pečivo a sladkosti: sladké, čokoláda, krém, ořechy, ovoce, kynuté těsto, studené, Vánoce, dort nebo zákusek, smažené.
- Sýry: plíseň, modrá plíseň, strouhání, díry, mazání, zápach, uzení, čerstvý, na pizzu.
- Nápoje: káva, čaj, zelený čaj, mléko, bublinky, cukr, kofein, teplé.
- Alkohol: koktejl, z hroznů, z ovoce, přes 35 %, bylinky, rum, průhledný, sladké, bublinky.
- Navádějící za 3 body: Z čeho hlavně jsi? a Jak tě lidé připravují? (u sýrů ne).

Odpověď `j` (`BOTH`) znamená někdy ano, někdy ne, každá otázka má pro ni vlastní větu („Někdy ano, záleží na receptu.“). Závěry (`FOLLOWS`: polévka
→ druh jídla, z hovězího → maso) vynechají otázky, jejichž odpověď už hráč zná, test je ověřuje na všech jídlech.

Kolik podobných věcí v průměru zbývá po všech otázkách za bod (`1` = jediná možná):

| Druh | dřív | teď |
|---|---|---|
| slané jídlo | 31,6 | 1,0 |
| pečivo a sladkosti | 19,5 | 1,3 |
| sýr | 10,5 | 1,1 |
| nápoj bez alkoholu | 9,1 | 1,1 |
| alkohol | 12,5 | 1,2 |

### Pořadí otázek za bod

Když hráč druh zná, jsou otázky druhu za bod seřazené podle toho, kolik věcí ještě rozliší (`bits` z `hadej-co-odhad.js`), takže neslyší jedno Ne za
druhým. Dokud druh nezná, drží otázky na druh svoje místo v nabídce.

### Ohlášení vyloučením

Když okruh nebo druh vyplyne z odpovědí Ne (`Co.newsOf`), napíše to hra hned: na svitku pod odpovědí zeleně „Takže jsem jídlo nebo pití.“ a na
nástěnce vlastní papírek „Z odpovědí je jasné“. Po přímém Ano a po Co jsi zač? se nic neopakuje. Nestojí to body a do zápisu se to neukládá.
Druh pokrm se hráči říká „slané jídlo“ (dřív „jídlo“, což se nelišilo od okruhu jídlo nebo pití).

### Testy

`tests/hadej-co-jidlo.test.js` (otázky, závěry, Svíčková jako v hlášení, odkdy co platí, ohlášení na všech druzích), `tests/e2e-hadej.test.js` (hra
se Svíčkovou na 360×640 a 390×780).
