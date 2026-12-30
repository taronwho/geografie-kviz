## 158. Převod hry na novou adresu mudrlant.eu (připraveno 28. 12. 2026, schéma 125, od 30. 12. 2026 zapnutý všem)

Hra se stěhuje z `taronwho.github.io/geografie-kviz/app/` na `mudrlant.eu/app/`. Postup hráče bez účtu a část údajů přihlášených je jen
v úložišti prohlížeče pod starou adresou a nová adresa se k němu nedostane. Převod ho přenese přes server, zašifrovaně a jen na chvíli.
Obě adresy běží nějakou dobu vedle sebe a mají stejný kód.

Logika je v `prenos.js`, obrazovky a napojení v `prenos-ui.js`, server v bloku 125 `supabase/schema.sql`.

### Zapnutí (`config.js`, `prenos.stupen`)

| Stupeň | Co se děje |
|---|---|
| `vypnuto` | hráč nevidí nic a server se na nic neptá. Slouží i jako záchranná brzda: kdyby nová adresa nešla, převedený hráč hraje dál na staré |
| `zkouska` | jen vývojářský režim, nebo telefon, na kterém se jednou otevřela adresa s `?prevod=zkouska`. Karta na Dnes a řádek na Já ano, okno se samo neotevře. Odkaz s kódem funguje na nové adrese vždy a v ikoně na ploše je vidět i zadání kódu, protože parametr z adresy se do ní nedostane |
| `vsem` (teď, uživatel převod vyzkoušel na svém telefonu 30. 12. 2026) | navíc okno Mudrlant se stěhuje, jednou denně, jen na Dnes a v klidu |

Před zapnutím musí být hotové: `https` na mudrlant.eu, aktualizace databáze 124 → 125, adresa `https://mudrlant.eu/app/` povolená
v Supabase (Authentication, URL Configuration, Redirect URLs). Starší databáze bez schématu 125 odpoví 404 a převod se nenabídne.

### Cesta hráče

1. **Stará adresa:** karta nahoře na Dnes, řádek na Já, okno jednou denně. Klepnutí odešle, co čeká do účtu, a otevře stránku převodu.
   Ta hru zabalí a ukáže tlačítko Otevřít mudrlant.eu a kód `ACDE-FGHJ-KMNP` (na iPhonu místo tlačítka postup s ikonou na ploše).
2. **Nová adresa:** kód je v odkazu za `#`, takže ho prohlížeč nikam neposílá, a hned po přečtení z adresy zmizí. Ukáže se náhled
   (úroveň, XP, dny, tvorové, čí hra je a kdy se uložila) a hra se převede až po potvrzení. Kód jde i napsat: uvítání nového hráče a řádek na Já.
3. **Hrálo se už na nové adrese:** obě hry vedle sebe a volba. Přepis až po druhém potvrzení, které vypíše, co se smaže.
4. **Hotovo:** co se převedlo, výzva k přihlášení stejným účtem (s přezdívkou a e-mailem), přidání na plochu a rada, jak poznat a smazat
   starou ikonu. Když prohlížeč nabízí instalaci sám (`beforeinstallprompt`), stačí tlačítko.
5. **Stará adresa po převzetí** to pozná sama (ptá se serveru každé 4 s, po návratu do okna a při spuštění) a místo hry ukáže Tvoje hra je
   teď na mudrlant.eu: Otevřít hru, Převést znovu, Hrát dnes ještě tady. Volba hrát tady platí jen pro ten den. Nic se nemaže.

Odkazy s výzvou, skupinou, Dobýváním, pozvánkou a z upozornění pošlou převedeného hráče ze staré adresy rovnou na novou i s parametry.

**iPhone:** ikona na ploše má vlastní úložiště a odkaz se z ní otevře jinde. Proto se kód opisuje nebo kopíruje a balík jde po celých
48 hodin vyzvednout víckrát (nejdřív Safari, pak nová ikona).

### Stránka místo hry

Převod má vlastní stránku a `app.js` při něm vůbec nezačne (`MudrlantPrenosUi.before(window)` na jeho prvním řádku). Jinak by běžící hra
do úložiště zapisovala uprostřed balení nebo přepisu. Kód z odkazu přežije obnovení stránky v `sessionStorage`.

### Balík a kód

- **Kód:** 12 znaků z 23, bez dvojic, které se pletou (O a 0, I a 1 a L, S a 5, Z a 2, B a 8, G a 6, U a V). To je 54 bitů náhody.
- **Klíč i název balíku** jsou dvě poloviny jednoho pomalého výpočtu z kódu (PBKDF2, SHA-512, 210 000 kol). Původní návrh měl jako název
  rychlý otisk kódu. Z databáze by pak šlo kód uhodnout rychlým zkoušením, takhle ne. Server kód ani klíč nikdy nedostane.
- **Obsah:** klíče `mudrlant.*` jako JSON, gzip (když ho prohlížeč umí) a AES-GCM. Poškozený balík nebo špatný kód se pozná vždy.
- **Přenáší se** všechno, co patří hráčům, i odložené hry dalších účtů v telefonu (oddíl [113](113-postup-podle-uctu.md)).

| Klíče | Rozhodnutí |
|---|---|
| `SWAP`, `OWN`, `INSIDE`, `MANY`, `postupUcet`, balíčky `ucet.*` | přenáší se |
| `auth`, `nav`, `accountDeleted` | nikdy: obnovovací token je na jedno použití a dvě adresy by se navzájem odhlašovaly |
| `dev*` a zkoušky oken | nikdy, a během zkoušky vývojáře se převod odmítne, ať nepřepíše skutečnou hru zkušební |
| `pendingChallenge`, `pendingGroup`, `pendingConquest`, `referral` | přenáší se, ale přednost má to, co už čeká na nové adrese |
| `nickPending`, `quizLogin`, `weekendLogin` | ne, patří rozdělanému přihlášení na staré adrese |
| `duelHraje`, `duelZarizeni` | ne, rozehraný duel proti člověku a číslo zařízení patří starému místu |
| `pushOffer` | ne, upozornění se mají na nové adrese nabídnout znovu |
| volby telefonu a co už hráč viděl (`variant`, `sound`, `tutorial`, `tips`, `news`, `history`, `pohyb`, nápovědy Hnízda a další) | přenáší se |
| mezipaměti a záznamy (`wiki`, `hnizdo-predem`, `misto`, `cas`, `casRekl`, `cq.lite`, `errors`, `schemaSeen`, `startZnovu`) | ne, vzniknou znovu |

Seznam hlídá `tests/prenos.test.js`: nový klíč telefonu, o kterém se nerozhodlo, test shodí. Filtr platí při balení i při převzetí.

### Zápis: celý, nebo žádný

Nejdřív se celý balík rozšifruje a zkontroluje, pak se uloží jako rozdělaný převod (`mudrlant.prenosZapis`) a teprve potom se přepisuje.
Plné úložiště vrátí přesně to, co tu bylo. Zavře-li se aplikace uprostřed, převod se při dalším otevření dokončí, i při stupni `vypnuto`.
Test zkouší zavření po každém jednotlivém zápisu.

### Účty

- Přihlášený hráč se na nové adrese přihlásí znovu stejným účtem. Do té doby to připomíná karta na Dnes. Po přihlášení se smaže odběr
  upozornění staré adresy na serveru, a když byla upozornění zapnutá, nabídnou se znovu.
- Přihlásí-li se **jiný účet**, dostane vysvětlení. Převedená hra se nepřipíše jemu, odloží se a vrátí se po přihlášení správným účtem.
- Je-li na nové adrese přihlášený jiný účet, než komu hra patří, převod ho odhlásí (náhled to řekne předem). Hra bez účtu se připíše
  k účtu, který je tam přihlášený (náhled to také řekne).
- **Dvě adresy jsou pro účet dvě zařízení.** Kdyby obě počítala pod jedním číslem, přepisovaly by si odehrané hry a útraty. Hnízdo si na
  nové adrese založí nové číslo zařízení, počítadla dostanou nové číslo a pamatují si, z čeho jsou opsaná (`bonus-sync.js`: značka `copy`,
  díl `from`, v odložených dílech `k` a `p`). Hra bez účtu dostane číslo zařízení už při balení, takže se ani po přihlášení na obou adresách
  nic nespočítá dvakrát a nic neztratí.

### Stav převodu (`mudrlant.prenos`, na každé adrese vlastní)

- Stará: `kod`, `id`, `at`, `do`, `otisk` (co v balíku je), `ceka`, `prevzato`, `tady` (den), `okno` (den).
- Nová: `prijato`, `id`, `potvrdit` (server to ještě neví, zkouší se znovu), `uid`, `jmeno`, `mail`, `push`, `odber`, `plocha`, `jiny` (účet, ve kterém
  hráč vědomě zůstal), na iPhonu `kod` a `do`.

Hraje-li hráč na staré adrese dál a kód ještě nikdo nepoužil, balík se pod stejným kódem doplní (20 s po spuštění, pak každých 5 minut
a při dalším otevření převodu). Převzatý balík už server přepsat nenechá. Do stažených dat (Moje data) se stav převodu nedává, je v něm kód.

### Server (schéma 125)

Tabulka `prenosy` bez přímého přístupu, funkce `prenos_ulozit`, `prenos_vyzvednout`, `prenos_potvrdit` a `prenos_stav` pro hráče s účtem
i bez něj (volají se veřejným klíčem). Platnost 48 hodin od posledního uložení (doplnění ji začne znovu), pak se obsah smaže při dalším volání a každou hodinu (`pg_cron`). Údaj, že si
hru někdo převzal, zůstává 90 dní bez obsahu.

Noční zálohy databáze obsah tabulky `prenosy` vynechávají: kopie hry čeká na serveru jen krátce a do záloh nepatří.

Stropy: 3 MB na balík, 60 MB dohromady, 2 000 nových balíků za den, 200 uložení pod jedním kódem. Vymyšlený postup za dva roky každodenního
hraní (400 tvorů, 14 400 naučených položek) má 1,8 MB a po kompresi 0,2 MB, vejde se tedy i z prohlížeče bez komprese.
Omezení podle IP adresy schválně není, je to osobní údaj a stropy databázi ochrání i bez něj.

### Testy

`tests/prenos.test.js` (kód, šifra, druhy klíčů, zápis, účty, počítadla na obou adresách), `tests/sql-prenos.test.js` (oprávnění, stropy,
vypršení, opakované vyzvednutí), `tests/e2e-prenos.test.js` (dvě skutečně různé adresy v jednom prohlížeči, všechny obrazovky).

Vývojářský režim se nepřevádí. Na nové adrese se zapne jednou otevřením `https://mudrlant.eu/app/?vyvojar`, vypne `?vyvojar=0`.
Na ostrých adresách se od 30. 12. 2026 zapne jen po přihlášení účtem správce (`dev_admins`, `devClaim` v app.js), jinému účtu se vypne.

Karta na Dnes je na staré adrese velká a zlatá s pulzujícím tlačítkem Převést hru přes celou šířku (`bigCard`, `.prenos-velka`, přání uživatele 30. 12. 2026). Na nové adrese zůstává obyčejný řádek Přihlas se.
