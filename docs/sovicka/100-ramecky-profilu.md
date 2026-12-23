## 100. Rámečky profilu: okno výběru se skupinami, nové rámečky a za co jsou (23. 12. 2026)

Přání uživatele 23. 12. 2026: „Obecně by to chtělo přidat rámečky generované v gemini. A v tom profilu by se to mohlo zobrazovat nějak přehledněji.“
Vybrané možnosti: překreslit starší kroužky i přidat nové, vlastní okno se skupinami, nové rámečky za Hnízdo a tvory, Karetní duel, hry dne a Čistý den a za Truhlu Mudrlanta.
Obrázky, prompty a cena jsou v `docs/obrazky/108-ramecky-profilu.md`.

### 100.1 Katalog

Rámečků je 70 a každý je obrázek. V `look.js` mají všechny `art: true`, id a podmínky starších rámečků se nezměnily.

| Skupina | Rámečky |
|---|---|
| Úrovně (10) | bronz, stříbro, zlato, Ohnivý prstenec, Mořská vlna, diamant, Soukolí, Galaxie, Královský vavřín, prestiž |
| Ligy (12) | pět za ligu výzev (štít se sovou), medaile a pohár z turnaje, pět za ligu Karetního duelu (lucerny, dubové listí a karty) |
| Sezóny (24) | dva za každý měsíc Sezóny Mudrlanta |
| Výkony (12) | série dní, Vítěz, Bleskovka, Přežití, Dobývání, diplomy, album sbírky, pozvání |
| Hry (12) | Hnízdo, Karetní duel, Čistý den, bossové týdne, vzácné dárky z truhly |

Nové rámečky a podmínky:

| Rámeček | Id | Podmínka | Z čeho se pozná |
|---|---|---|---|
| Stříbrný až Mistrovský duel | `duel-stribro` … `duel-mistr` | vrchol skončené sezóny ligy Karetního duelu, vyšší liga dá i nižší rámečky | server, `duel_home` pole `liga.nejlepsi` |
| Útulné hnízdo | `hnizdo` | první dospělý tvor | Hnízdo, `Nest.isAdult` |
| Plný les | `plny-les` | 20 druhů v albu Hnízda (počítají se i tvorové, kteří odešli) | Hnízdo, `Nest.album` |
| Bájná křídla | `bajna-kridla` | legendární tvor v Hnízdě | Hnízdo, `Nest.isLegendSp` |
| Karetní vějíř | `karetni-vejir` | 10 výher v Karetním duelu, proti botům i lidem | `mudrlant.duelXp` a server (`liga.vyhry`) |
| Karetní koruna | `karetni-koruna` | 100 výher v Karetním duelu, proti botům i lidem | stejně |
| Srdce Super Mudrlanta | `srdce-robota` | výhra nad Super Mudrlantem, nejtěžším soupeřem | `mudrlant.duelXp`, soupeř `super` |
| Bublinky | `bublinky` | 7 Čistých dnů, nemusí jít po sobě | `mudrlant.cistyDen` |
| Zlaté koště | `zlate-koste` | 30 Čistých dnů, nemusí jít po sobě | stejně |
| Kamenná aréna | `arena` | 10 různých poražených bossů týdne | emblémy bossů a jejich odznaky |
| Mudrlantův poklad | `poklad` | vzácný dárek z Truhly Mudrlanta | jako Duha s mráčky a Růže a trny |

### 100.2 Cíle ve hře a zpětné získání

- `look-ramecky.js` spočítá počítadla z uložených dat (`countsOf`) a najde splněné cíle, které hráč ještě nemá (`dueGoals`).
- Ovladač v `look-ramecky-okno-ui.js` (`check`) je zapíše mezi dary (`rewards.gifts.frames`), pošle do účtu a oslaví jednou kartou. Volá se po vykreslení domovské
  obrazovky, po Čistém dnu a při otevření okna. Počítá jen po změně uložených dat.
- Kdo podmínku splnil dřív, dostane rámeček hned při prvním spuštění nové verze. Víc rámečků naráz má jednu oslavu.
- Automatické testy (`navigator.webdriver`) oslavu vidí jen s `mudrlant.framesTest`. Jinak by zakryla okna, která zkoušejí (testy Hnízda mají zastavený čas).
- Dar zůstává navždy, i když tvor z Hnízda odejde. Na jiném zařízení přijde z účtu.
- Zkouška postupu ve vývojářském režimu nic nezapisuje.
- Server u těchto rámečků ověřuje dar (`gift`), u ligy duelu nejlepší skončenou sezónu (`duel-league:<liga>`, schéma 102). Rámeček, který účet ještě neuznává, se pošle při dalším spuštění.

### 100.3 Liga Karetního duelu

`framesCtl.noteDuel({ wins, best })` v `app.js` se volá po odpovědi serveru: `wins` jsou výhry nad lidmi celkem, `best` nejlepší liga skončené sezóny nebo `null`. Uloží je do zařízení
(`mudrlant.duelRamecky`, podle účtu), takže rámečky platí i bez připojení, a oslaví nově odemčené. První zápis na novém zařízení je tichý.

### 100.4 Okno Rámeček profilu

- **Kde:** Nastavení → Profil, řádek Rámeček profilu s nasazeným rámečkem a tlačítkem Vybrat. Dřívější pruh do strany zmizel a uvolněné místo dostaly obrázky hráče.
- **Náhled:** obrázek hráče (i rozepsaný a neuložený) ve vybraném rámečku, název a za co rámeček je. U počítaných podmínek pruh a „4 / 10, zbývá 6“.
- **Skupiny:** Moje, Úrovně, Ligy, Sezóny, Výkony a Hry, u každé kolik jich hráč má. Moje začíná volbou Bez rámečku.
- **Mřížka:** po čtyřech, tři řady. Sezóny mají dvě strany, šipky jsou vedle tlačítka. Nezískané jsou šedé se zámkem a dají se prohlédnout, nasazený má fajfku.
- **Použít:** nasadí rámeček a vrátí do Nastavení, u nezískaného je tlačítko Zamčený. Křížek vrátí do Nastavení beze změny. Rozepsaná přezdívka a obrázek zůstanou.
- Okno se vejde bez posouvání na 360 × 640 i 390 × 780.

### 100.5 Album sbírky a starší verze aplikace

- Všech 15 nových rámečků má `bonus: true`: album je ukáže, jen když je hráč má, a do procent se nepočítají. Procenta, odměny ani tituly alba tak nikomu neklesnou.
- Hráč se starší verzí aplikace neznámý rámeček kolem cizího obrázku neuvidí, nic jiného se nestane (`Frames.frameClass` vrací prázdný text).

Testy: `tests/look-ramecky.test.js`, `tests/look-frames.test.js`, `tests/album.test.js`, `tests/motivace.test.js` (pravidla na serveru), `tests/e2e-look-frames.test.js`, `tests/e2e-dialogs-fit.test.js`.
