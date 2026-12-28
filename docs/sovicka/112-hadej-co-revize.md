## 112. Hádej, co jsem: revize hratelnosti (24. 12. 2026)

Hráč chtěl po hlášeních z oddílu 110 projít hratelnost celé hry. Odehrané simulace a kontrola všech 10 777 věcí ukázaly čtyři slabiny: hra neznala
běžné názvy, nabízela otázky na věci, které už z odpovědí plynou, velká otázka za 6 bodů občas řekla míň než levnější vedle ní a některé
odpovědi v datech nebyly pravdivé. O pravidlech (okruhy, cena skoro správného tipu, rodové jméno) rozhodl hráč.

### Odkdy co platí

| Změna | Hádanka dne | Volná hra | Archiv |
|---|---|---|---|
| Názvy a tolerantnější tip, opravy údajů | hned | hned | hned |
| Nabídka bez zbytečných otázek, lepší velká otázka | od 26. 12. 2026 (`QUESTIONS_V5_FROM`) | hned | hned |
| Skoro správný tip bez bodu | od 26. 12. 2026 (`freeNear`) | hned | podle dne hádanky |
| Zamíchané okruhy | od 4. 1. 2027 (`SHUFFLE_FROM`) | netýká se | podle dne hádanky |
| Rodové jméno podle obtížnosti | beze změny (stačí od 23. 12. 2026) | hned | podle dne hádanky |

Uložené a rozehrané hry se přehrají se stejnými body: nabídka cenu ani zápis nemění a značka tipu bez bodu je v zápisu až od nové verze.

### Názvy, které hra zná

- **Seznam `scripts/hadej-co-nazvy.json`:** 9 167 dalších názvů u 4 842 věcí (britský parlament u Westminsterského paláce, Napoleon, Elvis,
  Leonardo, Svatovítská katedrála). Do dat je zapíše `scripts/hadej-co-jmena.mjs` (klíč `alt`), který zároveň hlídá, že název vede na jedinou věc.
- **Bez seznamu** hra uzná jméno bez prostředních jmen (Wolfgang Mozart), bez mladší, starší, Jr. a Sr., zkratku sv. a slovo druhu navíc (hrad
  Křivoklát, město Kadaň), když se hodí k hledané věci. Stát Slovinsko u Slovenska je dál tip na Slovinsko.
- **Společné jméno** patří nejznámější věci (Darwin je Charles Darwin, i když je ve hře i město Darwin). U méně známé si hra řekne o celý
  název: „Blízko, ale napiš celý název.“, bod to nestojí.
- **Dva podobně známí** (Alexandre Dumas starší a mladší, Louis a Neil Armstrong, John a Robert Kennedy): hra chce celý název u obou a bod nestrhne.
  Seznam (`dvoji` v datech) počítá `scripts/hadej-co-jmena.mjs`: věci se stejným tvarem jména ve stejné úrovni, jejichž české články mají
  návštěvnost v poměru nejvýš 4 : 1.

### Nabídka bez zbytečných otázek

Modul `hadej-co-odhad.js`, zapojený v `questionsFor` (`hadej-co.js`), jen když hráč zná okruh:

- **Zbytečná (`dull`):** odpověď je stejná u všech věcí možných druhů, které odpovídají žádné, jedné nebo dvěma dosavadním odpovědím. Nenabídne se
  (Ještě dnes? u hradu, Jsi nápoj? u omáčky). Počítá se ze všech věcí hry, ne jen z věcí obtížnosti, takže nic neprozradí. Odpověď musí
  potvrdit aspoň 12 věcí, u Ještě dnes? a Před rokem 1900? stačí 5 (`MIN`, `MIN_LOW`).
- **Skoro jistá (`late`):** stejnou odpověď má aspoň 95 % zbylých věcí. Jde na konec stupně.
- **Otázky na druh** (Hora?, Film?, Sladkost?) zůstávají v nabídce, dokud druh není odhalený, i když je odpověď skoro jistá: za bod odemknou
  otázky druhu, Co jsi zač? stojí 6.
- **Druh z odpovědi:** druh prozradí i druh stavby, druh jídla a řád zvířete (`VALUE_KINDS` v `hadej-co-druhy.js`). Po odpovědi Hrad se už
  nenabízí Co jsi zač? ani Náboženská stavba?.
- **Po Blízko, ale jiný druh** hráč zná řád i čeleď, nabídka se na ně neptá (`knownByTip`).
- **Před známým okruhem** zůstává nabídka jako dřív. Vyřazování zbytečných otázek už tam vyšlo v simulaci hůř (13,4 → 14,0 bodu, u jídla 13,3 → 17,5).

### Velká otázka není slabší než levnější

Když velká otázka rozliší míň než 90 % toho, co nejlepší levnější vedle ní (`GOLD_SHARE`), nabídne se místo ní další velká otázka ze stejných otázek.
Když lepší není a levnějších zbývá aspoň pět, je nabídka bez velké a místo zaplní levnější otázka. Ceny ani pravidla se nemění.

Simulace 365 hádanek dne, průměr bodů (míň je líp):

| Hráč | Před | Po |
|---|---|---|
| zkušený (vybírá nejlepší otázku) | 13,7 | 13,4 |
| opatrný (tipuje, až si je jistý) | 17,2 | 16,0 |
| bere nejlevnější | 18,9 | 17,6 |
| bere nejdražší | 19,8 | 16,9 |
| náhodný | 18,8 | 18,2 |

Zbytečných štítků u zkušeného 8,9 % → 4,1 %, her s nabídkou samých zbytečných otázek 46 → 31, titul mistr 46 % → 50 %. Velkých otázek, které
nejsou lepší než levnější vedle nich, 20 % → 14 % (zbylé jsou na konci hry, kdy levnějších zbývá míň než pět). Zbylé zbytečné štítky jsou hlavně
před známým okruhem a otázky na druh.

### Zamíchané okruhy

- Do 3. 1. 2027 má každý den v týdnu pořád stejný okruh, takže ho pravidelný hráč znal předem. Od pondělí 4. 1. 2027 je v každém týdnu každý
  okruh jednou a pořadí určí semínko týdne (`weekOrder`). Stejný okruh není nikdy dva dny po sobě, ani přes přelom týdne.
- Věc dne se neopakuje o nic dřív než předtím. Věci do 3. 1. 2027 jsou stejné, otisk `tests/hadej-denni-snapshot.json` je od 4. 1. přegenerovaný.
- Server okruh ani věc dne nepočítá (ukládá jen, co aplikace pošle), schéma se nemění. Hráč s neaktualizovanou aplikací by od 4. 1. dostal jinou
  hádanku, proto je změna o jedenáct dní dopředu.

### Skoro správný tip a rodové jméno

- **„Ano, ale buď přesnější!“ nestojí bod** (karta „bez bodu“). Úplně špatný tip a Blízko, ale jiný druh ho stojí dál, opakovaný tip nestojí nic.
- **Zadarmo se nedá zjišťovat, co se kupuje otázkou.** Skoro správné je jen rodové jméno zvířete nebo část vlastního jména věci, nikdy slovo druhu
  (hrad, viadukt, knihovna), řád, čeleď ani přídavné jméno státu (francouzský). Seznam `GENERIC` v `hadej-co-tip.js` je kvůli tomu delší a test
  zkouší všechna taková slova na všech věcech.
- Zápis tipu bez bodu nese značku `cast` (`NEAR_MARK`). Zápis bez značky stojí bod dál, i když vznikl po 26. 12. 2026.
- **Rodové jméno** (volavka u Volavky rusohlavé) stačí ve volné hře v Lehké a Střední. V Těžké je potřeba celé jméno a rodové je skoro správný tip.
  První karta Těžké to říká předem: „U zvířat chce celé jméno.“

### Opravené údaje

`scripts/hadej-co-opravy.mjs` přepíše v `data/hadej-co.json` jen vyjmenované odpovědi. Pouští se po každém sestavení dat, před `hadej-co-jmena.mjs`.

- **Žiješ volně v české přírodě?** (`scripts/hadej-co-priroda.json`): 327 druhů podle záznamů výskytu v Česku v GBIF (staženo 24. 12. 2026). Drozd
  kvíčala, vážky, čolci a další měli Ne, i když v Česku žijí. 222 druhů má nově Ano (pták aspoň 50 záznamů od roku 2000, ostatní aspoň 3),
  105 „nedá se jednoznačně říct“ (jen tah, zima, domácnosti nebo málo záznamů: káně rousná, bukáček malý, svišť horský).
- **Ostatní** (`scripts/hadej-co-opravy.json`): Indonésie leží v Asii (ostrovy, sopky, chrámy a prezidenti měli Oceánii), Westminsterský palác je
  novogotický z 19. století, Kusejr Amra není vyšší než 100 m. Zkameněliny brachiosaura jsou ze Severní Ameriky (27. 12. 2026, africký nález
  je dnes samostatný rod Giraffatitan).
- Věci, úrovně ani pořadí se nezměnily, takže hádanky dne zůstaly stejné.

### Texty na obrazovce

Hlavička ukáže okruh, jakmile ho hráč z odpovědí zná („Jsem stavba“), dřív dál tvrdila, že je tajný. V pravidlech je „Špatný tip stojí bod, skoro
správný nic.“ Tři řádky pravidel v úvodu jsou kratší: s dolní lištou byl úvod na 360×640 od 22. 12. o 50 px vyšší než obrazovka. Všechno dál
vysvětluje okno Jak se hraje.

### Testy

`tests/hadej-co-nazvy.test.js` (názvy), `tests/hadej-co-odhad.test.js` (nabídka od 26. 12., zbytečná otázka má vždy jedinou možnou odpověď, velká
není slabší, přehrání), `tests/hadej-co-okruhy.test.js` (zamíchané týdny), `tests/hadej-co-skoro.test.js` (tip bez bodu, uložené hry, nic zadarmo,
dva podobně známí), `tests/e2e-hadej.test.js` (28. 12. 2026 na 360×640: tip bez bodu, okruh v hlavičce, úvod, věta v Těžké), `tests/hadej-co-rod.test.js` (rodové jméno podle obtížnosti), `tests/hadej-co-opravy.test.js` (opravené údaje).
