## 143. Póza karty v dospělosti u dárku od Mudrlanta (27. 12. 2026, schéma 120)

Přání správce: u darovaného vejce má jít kromě barvy a karty v dospělosti (oddíl [53](53-karta-v-dospelosti.md)) nastavit i to, jakou
bude mít tvor na té kartě pózu (křídla či noha, oči a podobně).

- **Kde**: okno Od Mudrlanta (Dárek, Burza, Upravit i přidávání do Balíčku věcí) u **Vejce** a **Mladý**, rámeček **Až tvor dospěje**,
  řádek **Póza karty** pod Barvou a Kartou. Dospělý má pózu přímo u své karty.
- **Výběr** (`nest-mudrlant-vyber-ui.js adultPoseGrid`): nahoře velká karta, která se mění s každým klepnutím a jde zvětšit. Pod ní
  **Náhodná jako ve hře**, **Oči** (otevřené, mrknutí, zavřené, šťastné, velké), **Křídla** (složená, roztažená, u jednorožce
  **Přední noha** na zemi či zvednutá) a **Navíc** (zrcadlově, větší, náklon, každé zvlášť). Okno po klepnutí zůstává otevřené, protože
  se vybírá víc věcí, zpátky vede Zpět.
- **Jen pózy, které ve hře můžou padnout**: šťastné a velké oči jsou ve hře místo roztažených křídel (`Cards.poseOf`, vlastnost `a`),
  proto se s nimi vylučují. Hráč tak podle pózy nepozná, že ji vybral Mudrlant.
- **Druh bez křídel** je nenabízí a po změně druhu z formuláře zmizí jen ona. U vejce, které svůj druh teprve vylosuje, vybrat jdou a
  věta řekne, že je roztáhne jen tvor, který je má. Jinak se vynechají a zbytek pózy platí (`Nest.presetPose`).
- **Obsah**: `c.dp` = objekt jako póza karty `kr.o` (`{ e, a, f, z, t }`). Chybí = náhodná, `{}` = obyčejná póza (otevřené oči, nic
  navíc). Na stylu karty nezávisí: vybrat jde i póza s náhodnou kartou. Skládá `mudrlantBuild` (pole formuláře `dp`), Upravit ho
  předvyplní (`mudrlantForm`), zkušební Hnízdo ho u vejce a mladého pošle dál.
- **Dospělost** (`nest-karty.js rollCard`, los `d` či `g`): póza se uloží do `kr.o` a `dp` zmizí. Styl, šance ani pojistka losů se
  nemění. Mladý tvor s kartou hned (a její pózou) dostane v dospělosti pózu z `dp`, bez ní mu zůstane ta dosavadní.
- **Sloučení dvou zařízení**: `dp` z kteréhokoli, dokud karta dospělosti nepadla. Pak platí póza zařízení, kde už tvor dospěl
  (`Cards.merge`), i když druhé má ještě pózu karty hned.
- **Hráč ji předem nikde neuvidí** a nikde nestojí, že ji vybral Mudrlant (přání hráče 15. 12. 2026). Vidí ji jen správce v dlaždici a
  v obsahu balíčku.
- **Server** (`nest_admin_item`): klíč `dp` (objekt) u `egg` a `mlady`, ověří ho `nest_admin_pose` jako pózu karty, u dospělého ho odmítne.
  Aktualizace `supabase/aktualizace-119-na-120.sql`, stávající data se nemění.
- **Testy**: `tests/nest-mudrlant.test.js`, `tests/nest-mudrlant-vyber-ui.test.js`, `tests/sql-nest-mudrlant.test.js`,
  `tests/e2e-nest-mudrlant.test.js` (výběr na 360 × 640 i 390 × 780, obsah dárku a Upravit).
