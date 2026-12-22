## 76. Praskání vejce a líhnutí: praskliny a skořápky podle obrysu vejce, holátko bez skoku a bez zbylé skořápky (21. 12. 2026)

Hlášení hráče 21. 12. 2026: „Ještě je potřeba udělat důkladnou kontrolu praskání vajec a animace. Některá vejce jsou trochu menší
a pak praskliny přesahují okraje vajec. Taky pak jaksi zůstane ta skořápka, nevím, jestli je to schválně.“ Schéma se nemění.

### Jak líhnutí probíhá

1. Vejce připravené k líhnutí se kolébá (`hn-egg-ready`). Po klepnutí se třikrát zatřese a pokaždé přibude vrstva prasklin
   (krok 700 ms, bez pohybu 350 ms a bez třesení).
2. Po třetí prasklině se vejce vymění za holátko, spodní skořápku a vršek. Záblesk, úlomky a jiskry vyletí z vršku vejce, padají
   peříčka, vršek odletí obloukem.
3. Holátko vyskočí a asi 0,8 s sedí ve spodní skořápce s hlavou venku (to je záměr: vylézá ze skořápky), protřepe se a poprvé mrkne.
4. Pak vyskočí ven. Spodní skořápka se pod ním sesune a zmizí (1,7 až 2,2 s od výměny), holátko dopadne na místo, kde stojí po
   vylíhnutí (2,2 s). Konec ve 3 s, okno jména.
5. Bez pohybu („omezit pohyb“) se vše jen prolne: vršek zmizí do 0,6 s, holátko se objeví do 0,6 s, spodní skořápka zmizí do 1 s,
   konec v 1,7 s.

Skořápka po líhnutí nezůstává. V Hnízdě ani v domovech po líhnutí žádná není (žádný obrázek holátka, fáze 1, skořápku neobsahuje).

### Co bylo špatně

- **Praskliny přes okraj:** tři vrstvy prasklin jsou nakreslené na oválném vejci (`ovalne-hladke`) a hra je kladla beze změny na
  všechna vejce, oříznuté jen vlastní maskou vrstvy. Na menších, užších a kulatých vejcích (lístkové a paví 42 % vrstvy 3 mimo vejce,
  protáhlé mramorované 40 %, jantarové 34 %, kulaté měsíční 33 %, velké srdíčkové 30 %) vedly přes obrys na pozadí.
- **Vrstva 3:** obsahovala stopu obrysu prasklého vejce (oblouk vlevo dole, vidět hlavně na užších vejcích) a šedé, nepřebarvené
  úlomky nad vejcem. Proto měla něco mimo obrys všech 61 vajec.
- **Skořápka jiné velikosti:** obecná spodní skořápka a vršek mají tvar a velikost oválného vejce. Na menším vejci se při výměně
  objevila větší skořápka, na větším menší.
- **„Zbylá skořápka“:** bez pohybu bylo holátko celé schované za spodní skořápkou a prázdná rozbitá skořápka stála dál přes 1 s,
  než se pomalu prolnula. S pohybem holátko sedělo ve skořápce hluboko a skořápka zmizela až po 2 s.
- **Skok po líhnutí:** holátko bylo při líhnutí ve velikosti vejce (0,6), po vykreslení v Hnízdě ve své (0,5), takže pod oknem jména
  poskočilo a zmenšilo se. V domově se navíc posunulo o pár pixelů (zanoření do pelíšku podle velikosti).
- **Jiskry líhnutí:** třpyt Alba sbírky má stejnou třídu `.hn-spark` i animaci `hnSpark` a jiskry líhnutí přepsal (místo paprsků
  malé hvězdičky na místě).
- **Pozdní obrázky:** holátko a skořápky se začaly načítat až při výměně, mohly se objevit opožděně.

### Co se změnilo

- Praskliny a obecné skořápky se natáhnou na změřený obrys vejce: `OBRYS` (obdélník masky scény každého vejce v rámu 512 × 512)
  v `nest-lihnuti-ui.js`, posun a měřítko `fitOf`, CSS `.hn-fit` (proměnné `--hn-fx`, `--hn-fy`, `--hn-fsx`, `--hn-fsy` přes
  `style.setProperty` v `tint()`). Praskliny navíc ořízne maska scény vejce, takže nikdy nic nepřesáhne. Super vzácná vejce mají
  vlastní skořápky vyříznuté z vejce (`Nest.shellArt`), ty se nenatahují.
- Vrstvy prasklin bez oblouku a úlomků, bez vlastní masky (`scripts/hnizdo-art.py`, `cracks`: jen praskliny dál než 44 px zdroje
  od obrysu oválného vejce). Soubory `vejce-praskliny-<n>-vrstva-scena.webp` jsou pryč.
- Holátko má od výměny svou velikost (`Nest.scaleOf`), posun tvora (`Nest.placeCls`) i místo v pelíšku domova (`.hn-chick-size`,
  `--hn-chick`, `--hn-chick-dy`), stín se zmenší s ním. Výskok (`hnChickPop`) je v jednotkách boxu vejce a holátko sedí tak vysoko,
  že mu hlava kouká nad zadní okraj skořápky.
- Spodní skořápka se s pohybem sesune a zmizí (`hnShellOff`), bez pohybu zmizí do 1 s.
- Jiskry líhnutí mají vlastní třídu `.hn-hatch-spark` a animaci `hnHatchSpark`. Úlomky a jiskry vyletí z vršku daného vejce
  (`burstOf`, `--hn-hx`, `--hn-hy`), box efektů má v domově stejné zanoření jako vejce.
- Obrázky holátka a skořápek se načtou při klepnutí, výměna na ně počká nejvýš 1,5 s.

### Pravidlo

- Praskliny a skořápky na líhnutí kreslí jen `nest-lihnuti-ui.js` (`cracksHtml`, `shellHtml`, `play`). Nové vejce (nový obrázek
  `vejce-<tvar>.webp` s maskou scény) = spustit `python3 scripts/vejce-obrys.py`, které zapíše `OBRYS`. `tests/nest-lihnuti.test.js`
  hlídá, že má každé vejce obrys, data odpovídají obrázkům (`--check`) a natažené praskliny leží pixel po pixelu uvnitř masky vejce.
- Nová vrstva prasklin se kreslí na oválném vejci a celá uvnitř jeho obrysu, bez úlomků mimo vejce (vylétající úlomky dělá kód).
- Jiskry líhnutí nikdy jako `.hn-spark` (to je třpyt alba). Názvy `@keyframes hn*` se nesmí opakovat (`tests/nest.test.js`).
- Kontrola změny: kontaktní archy praskání všech 61 vajec (0 až 3 praskliny) a průběhu líhnutí po krocích v dubu i v domově, před a po,
  ve zvětšení 2×, s pohybem i bez.

Soubory: `nest-lihnuti-ui.js` (nová část `nest-ui.js`), `nest-ui.js` (`hatchNow`, `tint`), `src/input.css` (oddíl Hnízda),
`scripts/vejce-obrys.py`, `scripts/hnizdo-art.py`, `tests/nest-lihnuti.test.js`, `tests/hnizdo-art.test.js`, `tests/e2e-nest.test.js`.

Nabarvené realistické vejce (oddíl 82, od 22. 12. 2026) praská a láme se přesně jako přírodní vejce svého druhu: stejný obrys, praskliny
i vlastní skořápky. Nátěr je jen na vnější straně skořápek, oříznutý podle zubaté hrany (`Nater.lomOf` v `nest-nater.js`, `data-lom`).
