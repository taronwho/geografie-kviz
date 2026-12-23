## 95. Okno Vývojář v Hnízdě: záložky a mřížky vajec a druhů (22. 12. 2026)

Přání uživatele 22. 12. 2026: v okně Vývojář byl zmatek a nebylo poznat, jak dát do hnízda skutečné vejce určitého druhu. Okno
bylo jeden dlouhý sloupec dvanácti oddílů, tvar a barva vejce dva dlouhé výběry a druh tvora desítky textových tlačítek. Teď má
záložky a vejce i druhy se vybírají z obrázků.

**Kde:** vývojářský režim (`mudrlant.dev`), Hnízdo › Víc › Vývojář. První nástroj založí zkoušku se zálohou (oddíl
[78](78-zkouska-oddelena.md)), v Nastavení ji ukončí Vrátit můj postup. Schéma databáze se nemění.

### Záložky

| Záložka | Co v ní je |
|---|---|
| **Vejce** | Skutečná vejce druhů, Nabarvená vejce, Super vzácná vejce, Sváteční vejce; Do hnízda a Do skladu |
| **Tvor** | Fáze a Dorůst do další fáze, Praskliny vejce, Barva tvora, Druh tvora |
| **Péče** | Čas (+1 den), Potřeby, Teplo vejce (dečky), Nemoci, Zanedbání |
| **Karty** | Karta tvora (vyleštit, ukázat odhalení), Karty vejce a fází, Póza karty, Styl karty |
| **Hnízdo** | Hnízdo a Soví les, Předměty a peříčka, Stavba hnízd, Vánoční výzdoba, Zkouška |
| **Mudrlant** | jen správce (`dev_admins`): Dárek a burza od Mudrlanta, ze zkoušky Poslat do mého účtu (oddíl [34b](34b-mudrlant.md)) |

- Otevřená záložka, výběr vejce, hledání i posun každé záložky vydrží po použití nástroje i po zavření okna (do konce relace).
- Nahoře pod nadpisem drží záložky a řádek se stavem: kdo je na tomhle místě, po použití nástroje zeleně, co se stalo.
- Okno je u všech záložek stejně vysoké (`.hn-dev`), takže při přepnutí ani po klepnutí neposkočí.
- Nástroje dál pracují s místem, ze kterého se okno otevřelo (hnízdo, krmítko, domov).

### Záložka Vejce

- **Skutečná vejce druhů** (oddíl [82](82-realisticka-vejce.md)): obrázky `vejce-prirodni-<druh>` se jmény, běžné a vzácné druhy,
  hledání bez ohledu na háčky. Druh se tu prozradit smí. V liště dole je volba, jak vejce převzít:
  - **Okno převzetí**: Vývojář se zavře a hned se ukáže okno Nové vejce s návrhy nátěru, stejné jako ve hře,
  - **Přírodní**: vejce je rovnou převzaté a zůstane přírodní,
  - **Náhodný nátěr**: rovnou převzaté s jedním ze tří návrhů.
- **Nabarvená vejce**: starší typ vejce, vzor z obrázků a barva z koleček (mřížka se hned přebarví), výběr Vylíhne se.
- **Super vzácná vejce** (i legendární) se jménem tvora a **Sváteční vejce**. Jdou rovnou do domova svého tvora, vánoční do krmítka
  a obrazovka se přepne s nimi.
- Vybrané vejce, volby a tlačítka **Do hnízda** a **Do skladu** jsou v liště, která drží dole a je vždy vidět. Co bylo na místě,
  uhne jako dřív (vejce do skladu, dospělý do lesa, mladý tvor k babičce).

### Technika

- `nest-dev-ui.js` skládá okno, záložky a nástroje (`TABS`, `PANELS`, `devRun`), `nest-dev-vejce-ui.js` záložku Vejce a mřížku druhů.
  Samotné mřížky obrázků (skupiny vajec a druhů, dlaždice, hledání, barvy z koleček) jsou od 24. 12. 2026 v `nest-mrizka-ui.js` a používá je
  i skládačka Od Mudrlanta (oddíl [34b](34b-mudrlant.md)).
  Seznamy se berou z `Nest` (`REAL_IDS`, `EGG_SHAPES`, `EGG_COLORS`, `READY_IDS`), nový druh nebo vejce tedy přibude samo.
- `Nest.devEgg` a `Nest.devGive` berou stejný zápis vejce `{ s, c, sp, re, look }`. S `re: 1` vznikne vejce přes `realAttach` jako ve
  hře: druh je v `re.s` a `c.sp` zůstane prázdné, takže vejce sedí v hnízdě a domov neprozradí. Líhnutí platí jako ve hře, i se
  vzácným překvapením (kukaččí vejce). Pevný druh má jen nabarvené vejce s volbou Vylíhne se.
- Klepnutí na vejce, barvu nebo volbu mění jen označení a lištu. Po nástroji se okno překreslí, ale uzly s `data-dev-keep` (mřížky
  obrázků) se přenesou, takže neblikají. Obrázky mají `loading="lazy"`, dlaždice `content-visibility: auto`, náhledy stylů karet se
  kreslí jen na záložce Karty.
- Atributy pro testy: `data-dev-tab`, `data-dev-open` (otevřená záložka), `data-dev-kind`, `data-dev-egg`, `data-dev-color`,
  `data-dev-look`, `data-dev-search`; nástroje mají `data-nest-dev` jako dřív.
- Testy: `tests/nest-dev-ui.test.js` (každé skutečné vejce do hnízda i skladu, úplnost mřížek), v prohlížeči
  `tests/e2e-nest.test.js` a `tests/e2e-nest-mudrlant.test.js`.
