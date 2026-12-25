## 118. Odhalení karty bez načítání a plynule (25. 12. 2026)

Podněty uživatele: „Tohle se mi načítalo třeba tak 5 sekund, to se nesmí dít“ (otočená prázdná karta s kolečkem) a „Zkontroluj plynulost animace odhalování karet, někdy se mi to seká“.

- **Příčina čekání:** líc se začal stahovat a kreslit až po otevření okna a po čtyřech sekundách se karta otočila, i když líc hotový nebyl. Na mobilních datech se předem nestahovaly ani podklady karet, které hráč teprve odhalí.
- **Stažení předem** (`nest-predem.js`, skupina `odhaleni`, první v pořadí i na mobilních datech): tvor, podklad, písma, rub a logo až tří karet, které se odhalí příště, i těch, které vzniknou až dnešním usazením (počítá se v kopii stavu, nic se neukládá).
- **Nakreslení předem** (`nest-odhaleni-predem.js`): líc se nakreslí v klidu na hlavní obrazovce nebo v Hnízdě ve velikosti podle displeje a dekóduje. V paměti čekají nejvýš čtyři.
- **Okno se otevře až s hotovou kartou.** Do té doby hráč vidí Hnízdo, ne načítání. Když se líc nestihne do 8 sekund, okno se otevře a karta čeká rubem nahoru.
- **Karta se nikdy neotočí prázdná** (`nest-reveal.js`): po klepnutí rub dál pulzuje s nápisem „Karta se chystá“ a otočí se sám, jakmile je líc hotový. Kolečko načítání v kartě už není. Platí i pro karty z balíčku.
- **Plynulost:** po dobu odhalení nemá okno rozmazané pozadí (telefon ho počítal v každém snímku), živá scéna Hnízda za oknem stojí, pohyblivé vrstvy na líci začnou až po otočení, zvuk počká 60 ms za začátkem otočení, zápis na volnou chvilku (nejdéle 0,7 s) a další karta se kreslí až po dokončení. Při líhnutí a proměně se karta jen stahuje, kreslí se potom.
- **Písma** (`nest-card.js` `loadFonts`): dvě karty kreslené zároveň čekají na totéž písmo, dřív se druhá nakreslila náhradním.
- Testy: `tests/nest-karty.test.js`, `tests/nest-predem.test.js`, `tests/e2e-nest-odhaleni.test.js` (pomalá síť: hráč nikdy neuvidí prázdnou kartu).
