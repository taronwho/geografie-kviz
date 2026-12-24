## 107. Hlídání, sklad, vejce za sérii a špatné datum v telefonu (24. 12. 2026)

Rozhodnutí uživatele z 24. 12. 2026 ke kontrole Hnízda (oddíl [103](103-kontrola-hnizda.md)). Schéma se nemění.

### Hlídání babičkou sovou (`nest-hlidani.js`)

- **Konec hlídání** sám od sebe dá tvorovi stejně času jako dřívější ukončení hráčem: jako by se o něj hráč postaral poslední den hlídání.
  Do tvora se nic nezapisuje, `sitRest` to při výpočtu odvodí ze skončeného hlídání, které tvor zažil. Platí pro potřeby, nemoci i odlet.
- **Vejce ve skladu** během hlídání nestárne: 60 dní se počítá jen ze dnů bez hlídání (`storeLeft`, `storeOver`, veřejně `Nest.storeLeft`).
  Zrušené hlídání nic nepřidá. Vejce v hnízdě se řídí dnem vložení `vl` (oddíl [102](102-zchladla-vejce.md)), sklad se ho netýká.
- **Dvě zařízení:** `merge` složí hlídání (`mergeSits`) dřív než tvory. Co mezitím spočítalo zařízení, které o hlídání nevědělo, se vrátí:
  nemoc a odlet (`mergeSitCare`), zchladlé vejce ze skladu (`tombHolds`). Starší skutečná nemoc zůstane.

### Vejce za sérii 30 dní při plném skladu (`nest-serie.js`)

- Vejce počká a hra to řekne. Čekání je odměna bez obsahu `ceka|serie|30` nebo `ceka|dnes-serie|30` s pevným id vejce (`e`), takže přežije
  přerušenou sérii i sloučení zařízení. Jakmile je ve skladu místo, přinese ho usazení (událost `streak-egg`).
- Každé z obou vajec je jen jednou, jako dřív. Dvakrát nepřijde ani ze dvou zařízení, protože id i vzhled jsou dané předem.

### Prodej v Tržnici

Prodej je konečný i proti pozdějšímu přesunu na druhém zařízení (`FINAL_ENDS` v `nest-presuny.js`, od oddílu [104](104-kontrola-vymen.md)).

### Špatné datum v telefonu (`cas-serveru.js`)

- **Odkud je čas serveru:** z odpovědí, které aplikace stejně dostává. Hlavička `Date` (`social.js`) a čas vydání přihlašovacího tokenu
  (`auth.js`). Nic navíc se nestahuje.
- **Rozdíl do dne** (časové pásmo, cesty) nic nemění. Při větším jede Hnízdo přihlášeného hráče podle serveru: `nestClock` v `app.js` dává
  den i čas pro `nest-ui.js`, usazení, sloučení i odměny. Péče i skutečné zanedbání tak běží podle skutečných dnů.
- **Bez účtu a bez měření** (první otevření bez internetu) platí čas telefonu. Změřený rozdíl se pamatuje i po zavření aplikace. Hodiny napřed:
  dokud se nevrátí zpátky. Hodiny pozadu: nejdéle den, protože jejich opravu nejde odlišit od skoku dopředu.
- **Hláška** Telefon má špatné datum přijde jednou, na úvodu nebo v Hnízdě, když nic jiného neběží. Znovu až po správném a zase špatném datu.
- **Odměny** při špatném datu patří ke skutečnému dnešku, posouváním hodin jich nepřibude. Vejce za sérii počká na správné datum.
- **Návrat následků** (`undoFuture` v `nest-usazeni.js`): co telefon spočítal bez internetu pro dny v budoucnosti, se zruší. Nemoc zmizí, odletěný
  tvor a zchladlé vejce jsou zpátky (v obsazeném domově tvor čeká u babičky a vejce ve skladu), hlídání z budoucnosti se zruší a péče platí
  jako dnešní. Běží při usazení i před sloučením na obou stranách (`mend` v `bonus-sync.js`), jinak by nemoc v účtu počkala do svého dne.
  **Jen se známým časem serveru:** telefon pozadu by jinak pokládal skutečné události za budoucí.

### Hlášení a nahrávání

- Prodej, koupě a výměna, které hráč viděl na jednom zařízení, se na druhém nehlásí znovu. Než se cokoli ohlásí, stav se znovu sloučí s účtem
  (`syncAccount`, nejdéle 6 s) a řekne se jen to, co ani pak v Hnízdě není (`syncMarket` a `entryMarketSync` v `nest-burza-ui.js`).
- Co se v zařízení změní během nahrávání do účtu, nahraje hned další synchronizace. Dřív se to označilo za nahrané a čekalo se až 5 minut.

### Známé, zatím bez opravy

- Kdo hraje bez internetu s hodinami napřed, dostane odměny a růst za ty dny hned. Ve skutečný den už podruhé nepřijdou.
- Náhradní vejce za tvora, který se vrátil, hráči zůstane.
- Kdo otevře Hnízdo na druhém zařízení do 20 s po prvním, uvidí hlášku ještě dvakrát: tak dlouho může trvat nahrání do účtu.

Testy: `tests/nest-hlidani-sklad.test.js`, `tests/cas-serveru.test.js`, `tests/e2e-nest-datum.test.js` a „prodej a výměna“
v `tests/e2e-nest-usazeni.test.js`.
