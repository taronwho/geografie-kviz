## 167. Dobývání: revize menu, lobby, obrazovky hry a plynulosti (29. 12. 2026)

Přání uživatele z 29. 12. 2026: revize hry včetně logiky, rozložení menu a lobby, co nejméně obrazovek s posouváním, vzhled a plynulost. Otázky (typy a rozmanitost) řeší samostatná práce, pravidla hry a odměny se tady nemění.

### Žádná obrazovka se neposouvá

- **Rozcestník** má nahoře jeden řádek: záložky Moje hry, Lobby, Založit hru a tlačítko Jak hrát. Seznam her je rozdělený na **stránky** podle místa na displeji (šipky a „1 z 3“). Pořadí mých her: pozvánky, hry na tahu, ostatní běžící, čekající na hráče, dohrané od nejnovější.
- **Hra před začátkem** má vlastní obrazovku bez záložek a bez hlavičky aplikace. Vpravo nahoře je tlačítko Poslat kód. Když je ve hře víc než čtyři místa, jsou hráči ve dvou sloupcích. Dole jsou čtyři akce (Pozvat přátele, Přidat bota, Barva a znak, Odejít) a hlavní tlačítko Chci hrát.
- **Pomůcky** jsou v okně po záložkách, jedna pomůcka na jedné záložce. Všechny panely leží na sobě v jedné mřížce, takže okno při přepnutí neskáče. Pomůcky do Dobývání mají na záložce název, ostatní (Řetězovka dne, Boss týdne) jsou v malé řadě „Do jiných her“.
- **Barva a znak**: řádek mezi základními a vzácnými znaky řekne, jak se vzácné znaky získávají. Po klepnutí na zamčený znak se změní na postup k němu, takže okno neroste.
- **Obrazovka hry** nemá hlavičku aplikace, mapa má o to víc místa. Pod mapou je řádek **Co teď**, který jednou větou řekne, co má hráč udělat (vybrat území, počkat na ostatní, použít pomůcku, podívat se na výsledek). U víc než tří hráčů je pořadí ve dvou sloupcích se zkrácenými jmény, plná jména jsou v kronice, v listu území a v pořadí po hře.
- Vlastní posuvný seznam uvnitř pevného okna mají jen Kronika tažení, přátelé k pozvání a dlouhý popis u otázky.
- Hlídá to `tests/e2e-dobyvani-rozlozeni.test.js` na 360×640 a 390×780: všechny obrazovky a okna, všech pět map s osmi hráči, tlačítka na displeji.

### Plynulost

- Odpovědi a animace se nečekají zbytečně dlouho. Všechny prodlevy jsou na jednom místě v `conquest-ui.js` (`PACE`).
- Mapa a stav hry se načítají zároveň, ne po sobě.
- Obnovení rozcestníku na pozadí nepřekresluje obrazovku, když se nic nezměnilo.
- Zásoby otázek pro mapu se po otevření hry staví po kouscích kolem 8 ms (`warmPools`), ne naráz. Výsledek je stejný, hlídá to `tests/conquest-otazky.test.js`.
- Zpráva nad mapou má vlastní čas. Dřív ji mohl smazat časovač té předchozí.
- Ohňostroj po výhře jde přeskočit klepnutím na mapu.
- Když se tah ukládá déle než 3 s, řekne to krátká zpráva.
- Posun a přiblížení mapy se dál překreslují přes `viewBox`. Rychlejší cesta přes transformaci celé vrstvy byla zavržená už dřív, na telefonech přetekla paměť grafiky (barevné čtverečky, černá obrazovka).

Měřeno na 360×640 s procesorem zpomaleným 4×:

| Co | Před | Po |
|---|---|---|
| Nejdelší zaseknutí po otevření hry | 2 200–2 600 ms | 270–310 ms |
| Zaútočit → otázka (druhý a další tah) | 960 ms | 500 ms |
| Zaútočit → otázka (hned po otevření hry) | 970 ms | 2 100–3 000 ms |
| Odpověď → výsledek na mapě | 2 700 ms | 1 870–2 200 ms |

První otázka hned po otevření hry čeká na zásoby otázek. Dřív se kvůli nim na začátku zasekla celá mapa, teď se mapou dá mezitím hýbat. Kdo
si mapu nejdřív pár sekund prohlíží, na otázku nečeká.

### Opravené chyby

- Přehrávání dohrané hry zastavilo obnovování hry a tlačítko Zpět telefonu pak nic nedělalo. Teď Zpět přehrávání ukončí a vrátí konečnou mapu s výsledkem.
- K výsledku dohrané hry se po zavření nedalo vrátit. Teď je na řádku Co teď tlačítko Výsledek.
- **Ztracená odpověď serveru** (slabý signál): aplikace hlásila, že se tah nepodařilo uložit, i když ho server zapsal. Teď si nejdřív ověří stav hry. Postavenou stavbu ukáže jako hotovou, rozběhnutou bitvu znovu otevře i s otázkou. Volání serveru má strop 15 s, takže hráč nezůstane viset u otázky.
- Odejít ze hry před začátkem řekne, co se stane s hrou: s dalšími hráči se místo uvolní, bez nich se hra zruší.
- Dlaždice na záložce Soupeři nabízela i hru bez zbylých tahů a psala nejasné „+1“. Teď nabídne hru, kde je co hrát, a napíše „další hry: 1“.
- Slepá mapa v otázce byla vysoká 96 px a čísla bodů nešla přečíst. Má 176 px (na vyšším displeji 224 px) a body o poloměru 9 px, které se nepřekryjí.
- Text říkal střídavě kolo a období. Teď všude **kolo**. (Zprávy serveru o období zůstaly, změnily by se až s novým schématem.)

### Další kolo v rychlé hře (schéma 129)

Rychlá hra je hra s koly po 5 nebo 10 minutách.

- **Další kolo začne samo**, jakmile všichni dohrají. Nikdo na nic neklepe. Odpočet má 5 s (dřív 10 s).
- Dohrál ten, kdo nemá tah, nemá území, nemá co hrát, nebo klepl na „Chci další kolo“. Dokud běží bitva, i když v ní už jen přemýšlí obránce, kolo nekončí.
- **Zbylé tahy** kolo drží až do jeho konce. Kdo je využít nechce, klepne na mapě na štítek „Další kolo?“ a v okně na „Chci další kolo“. Štítek se
  ukáže, jakmile hráč zahraje první tah, nebo když už soupeř dohrál. Klepnutí jde vzít zpět („Ještě ne“) a zbylé tahy se dají zahrát, dokud nové kolo nezačne.
- **Boti** po posledním tahu lidí dohrají hned a kolo skončí.
- **Vyřazený hráč** kolo nedrží. Ankh může použít i v odpočtu a v dalším kole. Když na mapě zbyli jen boti, kolo, ve kterém vypadl, na něj s Ankhem počká
  60 s. Klepnutí na „Chci další kolo“ nebo opuštění hry čekání ukončí. Bez Ankhu se kola botů střídají samy až do konce hry.
- **Poslední kolo** ukončí hru hned po dohrání, jako dosud.
- **Tah navíc** během odpočtu použít nejde. Kdo dohraje jako poslední, použije ho až v dalším kole.
- Přeskočený zbytek kola se odečte z délky hry, jako dosud. Hra dvou lidí, která tím trvala méně než 20 minut, nedává odměnu.
- **Kola po hodině a po dni** se nemění: další začne dřív, jen když všichni klepnou. Odpočet mají také 5 s.
- Upozornění „všichni dohráli kolo“ se v rychlé hře neposílá, není na co klepnout.
- Kolo se posune pod zámkem hry a jen jednou, i když dva hráči dohrají současně. Spustí ho tah, načtení hry, puls a každou minutu server, takže i se zavřenou
  aplikací.
- Starší aplikace s novým serverem ukáže odpočet sama. Nová aplikace se starším serverem nabídne „Chci další kolo“ jako dřív (pozná to podle `round.auto`).
- Server: blok 129 (`conquest_round_auto_next`), testy `tests/sql-conquest-kolo.test.js`.

### V kódu

- `conquest-zvuky.js`: kdy který zvuk hry zazní, každý děj jednou (oddíl 170).
- `conquest-menu.js`: rozcestník, seznamy po stránkách (`pagesOf`, `unitsFor`), hra před začátkem, okno Pomůcky.
- `conquest-strany-ui.js`: změří místo na displeji a podle něj určí, kolik řádků je na stránce. Totéž dělá s kronikou pod mapou.
- `conquest-deska.js`: obrazovka hry (lišta, mapa, řádek Co teď, pořadí, kronika) a zkrácená jména (`shortNames`).
- `conquest.js` má dál pravidla, mapu, otázky a okna, `conquest-ui.js` ovládání, `conquest-lobby-ui.js` okna kolem lobby (odebrat, odejít).
