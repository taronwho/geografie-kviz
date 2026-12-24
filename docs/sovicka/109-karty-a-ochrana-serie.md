## 109. Karty, album, schopnosti a ochrana série na dvou zařízeních (24. 12. 2026)

Opravy z kontroly Hnízda (karty, album, schopnosti, ochrana série). Společná příčina většiny chyb: něco se rozhodlo jen na jednom
zařízení a po sloučení to chybělo, bylo dvakrát, nebo záleželo na tom, které zařízení slučovalo. Pravidlo pro každé sloučení: nezáleží
na pořadí stran a další sloučení s kteroukoli z nich už nic nezmění.

### Ochrana série (`ochrana-serie.js`)

- **Chyby:** zařízení se starým počtem ochran rozhodlo dřív, než se dozvědělo o účtu. Den bez hraní pak označilo za vyřízený, i když
  ochrana v účtu čekala, a série skončila. Nebo ji použilo, ačkoli už padla jinde, a den se zachránil zadarmo. Sloučení bralo celý počet
  z novější změny, takže se získaná ochrana ztratila nebo se použitá vrátila. Na telefonu se dvěma účty měly oba účty jedny ochrany.
- **Počet po sloučení** se dopočítá: každé použití je zachráněný den a každá získaná ochrana má klíč (`gained` v `profiles.rewards`,
  posledních 20). Dvě záchrany bez spojení stojí dvě ochrany, tentýž den zachráněný na obou zařízeních jednu.
- **Kdy se rozhoduje:** u přihlášeného hráče až po načtení dnů Kvízu dne a odměn z účtu. Do té doby se jen zapíše, že rozhodnutí čeká
  (`ceka`), nejvýš 7 dní (`LATE_DAYS`). Hra běží dál a po připojení se zachrání i starší den. Hráč bez účtu se rozhodne hned.
- **Den bez ochrany zůstává otevřený:** `checked` se zapíše, jen když bylo čím zachránit, nebo nebylo co zachraňovat. Ochrana získaná
  tentýž den (truhla, Sezóna, druhé zařízení) tak ještě zachrání včerejšek.
- **Ruční záchrana** počká na účet nejvýš 4 sekundy, bez internetu platí počet v zařízení.
- **Bez času změny platí větší počet:** když ani jedna strana ochrany nikdy neměnila (`freezesAt` 0), sloučení s prázdným účtem nic neubere.
  Při stejném skutečném čase platí dál menší počet.
- **První spuštění nové verze:** odměny uložené starší verzí nemají klíče získaných ochran ani majitele. Všechny známé klíče (i stupně
  Sezóny s ochranou) se proto počítají jako získané, výsledek nikdy není menší než správný a nejvýš je plný. Den, který starší verze už
  rozhodla (`checked`), se znovu nerozhoduje.
- **Po startu se čeká na profil:** kontrola ochrany sama nespustí sloučení postupu, dokud aplikace nenačte profil. Jinak by ve starší
  databázi zkoušela chybějící sloupce dvakrát. Ruční záchrana se účtu zeptá hned.
- **Ochrany patří účtu:** když se na telefonu přihlásí někdo jiný, odloží se (`mudrlant.ochranaUcty`) a po návratu se zase vezmou. Hráč
  bez účtu je při prvním přihlášení přinese s sebou.

### Karty, album a schopnosti (`nest-spojeni.js`, `nest-karty.js`, `nest.js`)

| Co se dělo | Teď |
|---|---|
| Tvor přeskočil hranici fáze až růstem sloučeným ze dvou zařízení a karta té fáze navždy chyběla | karta se doplní při usazení ke dni, kdy tvor fázi dorostl, stejná jako na jednom zařízení (`settlePhaseCards`). Okno odhalení se otevře jen u jediné čerstvé karty (dnešní nebo včerejší), jinak se karty doplní potichu a řekne to jedna věta |
| Luxusní karta za 50 stylů zmizela, když ji hráč dal tvorovi, který už takovou měl od předchozího hráče | karta od předchozího hráče dostane svůj klíč `lux\|od\|<den>-<styl>` (`renameLux`), tvor má obě |
| Obory otevřené na dvou zařízeních různě se lišily podle toho, kdo slučoval, a střídaly se | společný začátek zůstane, další obory jdou podle kapek, nejvýš tři (`mergeObory`) |
| Balíček otevřený na dvou zařízeních s jinou volbou: vejce mělo druh z jedné volby a vzhled z druhé, vylíhlý tvor zůstal různý | platí jedna volba pro vejce i vylíhlého tvora včetně vzhledu, jméno od hráče, růst a karty zůstanou (`settlePick`) |
| Zajímavost u přírodního vejce prozradila druh (mezi vzácnými má modrozelené vejce jen kivi, kožovité jen plazi) | před vylíhnutím jedna obecná věta pro každé vejce (`REAL_TEXTS.before`), zajímavost skupiny až po vylíhnutí a v atlasu vajec |
| Kvočna přinesla teplý kámen jen za jedno z hlídaných vajec a další až po několika dnech | dárek za každé hlídané vejce, za každé jednou a bez čekání |
| Přes 200 balíčků se zahodil i záznam o balíčku za 365 dní série a balíček přišel znovu | záznamy, které přijdou jednou za život (`PACK_ONCE`), zůstanou |
| Přes 1000 karet ze Sbírky karet mizely i karty koupené na Burze a z výměny | strop 1000 platí jen pro karty z balíčků, koupené a vyměněné mají vlastní pojistku 2000 (`SB_OWN_MAX`) |
| Karta tvora, který se vrátil, se ve vlastním albu po přeskládání objevila na konci | drží se karty, za kterou byla (`withHidden`), i po Seřadit automaticky |
| Skryté karty (Vzpomínky, úschova na Burze) zabíraly místo v limitu 300 karet | limit 300 platí jen pro karty, které jsou vidět, v datech je nejvýš 900 klíčů (`ALBUM_KEYS`) |
| Parťák i strážce, který byl mimo les, dostal po návratu jiskry i za tu dobu | dokud je mimo les, začátek role (`ptd`, `gdd`) se posouvá, počítají se jen dny v lese, i když měl telefon chvíli špatné datum (`settleRoles`) |
| Naučená věta měla po sloučení téma z druhého zařízení | téma patří k větě, která zůstala |

- **Texty:** nad Sbírkou karet „z balíčků, Burzy a výměn“, prázdná sbírka řekne i o Burze a výměně, u parťáka „každý obor se počítá
  zvlášť“. Luxusní karta od předchozího hráče má poznámku „Luxusní karta od předchozího hráče.“
- **Pravděpodobnosti se nemění:** doplněná karta fáze losuje ze stejného semínka a stejného dne, jako by ji uložilo jedno zařízení.
- **Jiskra dne, kdy tvor dospěje,** se rozhodne až druhý den podle celého záznamu her, stejně jako po sloučení dvou zařízení.

### Známá omezení

- Ruční záchrana na dvou zařízeních bez internetu může použít víc ochran, než kolik jich v účtu bylo. Počet pak je 0 a zachráněné dny
  zůstanou, zpátky se neberou.
- Kdo hraje na druhém zařízení bez internetu těsně kolem půlnoci, může přijít o ochranu zbytečně: účet o hře ještě neví.
- Když se dvě zařízení rozešla ještě se starší verzí, může po prvním sloučení vyjít o ochranu víc, nikdy méně.
- Odehrané dny Kvízu dne v telefonu jsou společné pro všechny jeho účty (oddíl [108](108-dva-ucty-a-do-hnizda.md)).
- Super vzácný tvor může mít po souběhu tři obory místo dvou, nic se neztratí.
- Karty, které kvůli stropu zmizely dřív, a karty fází před 7. 12. 2026 se nevrátí. Luxusní karta, která už zmizela, taky ne.

### Testy

- `tests/ochrana-serie.test.js` (21): počet po sloučení včetně náhodných použití na třech zařízeních, zařízení se starým počtem, obě pořadí,
  bez internetu, přes půlnoc, hráč bez účtu, dva účty na telefonu, ruční záchrana, první spuštění nové verze (180 kombinací
  přihlášení, účtu a rozhodnutého dne).
- `tests/nest-karty-kontrola.test.js` (22): každý řádek tabulky, u sloučení obě pořadí a opakování, tiché doplnění karet fází.
- `tests/e2e-quiz-streak.test.js`: zařízení se starým počtem počká na účet a sérii zachrání.
