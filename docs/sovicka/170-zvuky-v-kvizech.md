## 170. Zvuky v kvízech, výsledcích a hrách (29. 12. 2026)

Přání uživatele 29. 12. 2026: skutečné zvuky místo tónů i mimo duel a Hnízdo. Ze stránky se 62 zvuky ve dvou variantách vybral u 45 jednu. U 17 nechal obě, ty se náhodně střídají (`takes: 2`). Tóny správně, špatně a odpočet zůstaly.

### Jak to funguje

- Soubory `zvuky/<jméno>.mp3`, u dvou podob `-1` a `-2`. Celkem 79 souborů, asi 1,2 MB, mono, stejná hlasitost. Seznam má vlastní blok ve `zvuky.js` (`Object.assign(FILES, …)`), skupina je část jména před pomlčkou.
- **Stahování po skupinách** (`zvuky-hra-ui.js`): společné zvuky (otázky, výsledky, hry dne, výzva) 3 s po spuštění, zvuky jedné hry až s jejím otevřením. V instalační mezipaměti nejsou, service worker je uloží po prvním stažení. S vypnutými zvuky se nestahuje nic.
- Dokud soubor není, zazní dosavadní tón (`tone`). Kde dřív nic nehrálo, je ticho. Tón a soubor nikdy nezní zároveň, protože jméno je jedno.
- **`Sound.play`** hraje hned: zvuky k pohybu ruky a děj na ploše.
- **`Sound.follow`** počká, až dozní tón odpovědi a předchozí zvuk: řada, článek řetězu, oslavy. Hra na nic nečeká. Co by se opozdilo o víc než 2 s, se vynechá.
- Naráz hrají nejvýš tři soubory. Slabší, který musí ustoupit, se za 60 ms ztiší, takže konec není useknutý.
- S omezeným pohybem medaile nevyskočí, a proto ani nezazní.

### Co kdy zní

| č. | jméno | kdy | zdroj |
|---|---|---|---|
| 1 | `otazky-napoveda` | odemčení nápovědy v otázce i u Bosse | ElevenLabs |
| 2 | `otazky-serie3` | po tónu správně, třetí správně za sebou (kvízy, tréninky, výzvy, Přežití, otázka mezi tím) | ElevenLabs |
| 3 | `otazky-serie5` | pátá a každá další | ElevenLabs |
| 4 | `vysledky-uroven` | karta oslavy Úroveň a Prestiž | ElevenLabs |
| 5 | `vysledky-titul` | karta oslavy Nový titul, i titul za album | ElevenLabs |
| 6 | `vysledky-odznak` | karta oslavy Nový odznak | Kenney metalLatch a ElevenLabs |
| 7 | `vysledky-rekord` | Bleskovka, Přežití, Půlnoční výzva, Hra na mapě | ElevenLabs |
| 8 | `vysledky-medaile` | moje medaile dopadne v pořadí hry (jednou za den na obrazovku), 2. a 3. místo turnaje | Freesound 444798, Kenney cloth1 |
| 9 | `vysledky-truhla` | Truhla Mudrlanta, Zlatá truhla a odměna sezóny ukážou obsah | Freesound 771164 |
| 10 | `vysledky-strepek` | střípek dopadne do počítadla | ElevenLabs |
| 11 | `vysledky-serie-dne` | dnešní otázka tématu a Kvíz dne od druhého dne v řadě, má přednost před řadou odpovědí | ElevenLabs |
| 12 | `vysledky-ochrana` | ochrana zabrala sama i po klepnutí na záchranu | ElevenLabs |
| 13 | `retez-clanek` | po tónu správně | ElevenLabs |
| 14 | `retez-praskne` | po tónu špatně | ElevenLabs |
| 15 | `retez-hotovy` | místo článku po poslední správné odpovědi | Freesound 332838, Kenney metalLatch a ElevenLabs |
| 16 | `retez-zachrana` | po správné záchranné otázce | Freesound 455752, Freesound 871035 |
| 17 | `razeni-zvedni` (2×) | začátek tažení a výběr klepnutím | Freesound 365527 a ElevenLabs |
| 18 | `razeni-poloz` (2×) | kniha má nové místo (tažení, klepnutí, šipky) | Kenney bookPlace1 a ElevenLabs |
| 19 | `razeni-spravne` | kontrola vyšla, celé pořadí sedí | ElevenLabs |
| 20 | `vahy-zavazi` (2×) | závaží dosedlo na misku | Freesound 873858 a ElevenLabs |
| 21 | `vahy-naklon` (2×) | vážení i konečné zvážení, když váhy nejsou v rovnováze | Freesound 411530 a ElevenLabs |
| 22 | `vahy-rovnovaha` | vahadlo se ustálilo v rovnováze, trefa ve výsledku | ElevenLabs |
| 23 | `hadej-karta` (2×) | první kartička obou her, nová nápověda po špatném tipu, odpověď jinak než ano a ne | Freesound 540132, Freesound 84322 a ElevenLabs |
| 24 | `hadej-ano` | kartička s odpovědí Ano | Freesound 759526 |
| 25 | `hadej-ne` | kartička s odpovědí Ne | Freesound 369710 |
| 26 | `hadej-uhodnuto` | výhra v obou hrách Hádej | ElevenLabs |
| 27 | `mapa-spendlik` | klepnutí na mapu, i při přesunu špendlíku | Freesound 792080 |
| 28 | `mapa-odkryti` | mapa ve výsledku se poprvé ukáže | ElevenLabs |
| 29 | `skladacka-zvedni` | začátek tažení a výběr klepnutím | Kenney card-slide-1 |
| 30 | `skladacka-zapadne` | dílek sedí | ElevenLabs |
| 31 | `skladacka-hotovo` | poslední dílek | ElevenLabs |
| 32 | `tajemna-napoveda` | nová nápověda při otevření, sama po čase i tlačítkem v archivu | Freesound 787716 |
| 33 | `tajemna-rozlusteni` | správný tip | ElevenLabs |
| 34 | `boss-prichod` (2×) | úvod s nástupem bosse | ElevenLabs |
| 35 | `boss-zasah` (2×) | správná odpověď | Freesound 471095 a ElevenLabs |
| 36 | `boss-zasah-velky` (2×) | Dvojitý úder, nebo zásah, po kterém boss přejde do dalšího stupně | Freesound 518992, Freesound 587442 a ElevenLabs |
| 37 | `boss-smich` (2×) | chyba a prohraný souboj | ElevenLabs |
| 38 | `boss-porazen` (2×) | hned po posledním zásahu | ElevenLabs |
| 39 | `boss-vyhra` (2×) | obrazovka výsledku | ElevenLabs |
| 40 | `dobyvani-utok` | někdo zaútočí na moje nebo sousední území (víc bitev naráz zazní jednou) | ElevenLabs |
| 41 | `dobyvani-dobyto` | útočník území získá (dobývám já, nebo někdo dobude moje) | ElevenLabs |
| 42 | `dobyvani-ubraneno` | území se ubrání (moje, nebo to, na které útočím) | ElevenLabs |
| 43 | `dobyvani-zasah-hradu` | útok pobourá hrad nebo opevnění, ale nezboří | Freesound 385938 |
| 44 | `dobyvani-pad-hradu` | domovský hrad padne | Freesound 567249 |
| 45 | `dobyvani-muj-tah` | začíná nové kolo a hráč má tahy, jednou za kolo | ElevenLabs |
| 46 | `dobyvani-zacatek` | první otevření hry v prvním kole, místo `dobyvani-muj-tah` | ElevenLabs |
| 47 | `dobyvani-konec` | hra skončila a vyhlašuje se pořadí, jednou za hru | ElevenLabs |
| 48 | `sazky-zlata-otazka` | štítek Zlaté otázky přijede | ElevenLabs |
| 49 | `sazky-vklad` (2×) | sázka nabídnutá nebo přijatá | Freesound 575583, Freesound 842173 |
| 50 | `sazky-vyhra` (2×) | mince se sypou ke mně, oslava Sázka je tvoje | Freesound 118862, Freesound 184372 |
| 51 | `turnaj-postup` | výsledek zápasu, jakmile se o něm hráč dozví | ElevenLabs |
| 52 | `turnaj-vyrazeni` | prohraný zápas i kontumace | ElevenLabs |
| 53 | `turnaj-vitez` | vyhrané finále a oslava Vítěz turnaje | ElevenLabs |
| 54 | `pulnoc-hodiny` | přesně o půlnoci na Nový rok, když je aplikace otevřená | Freesound 219055 |
| 55 | `pulnoc-ohnostroj` | výbuch ohňostroje v oslavě Čistého dne (nejvýš jeden za 1,4 s) | Freesound 140727 |
| 56 | `pas-razitko` (2×) | nové razítko bouchne na stránku | Freesound 514486, Freesound 683155 |
| 57 | `pas-stranka` (2×) | listování | Freesound 656546, Kenney bookFlip2 |
| 58 | `pas-letadlo` (2×) | každá otázka na další stát cesty z pasu | Freesound 251971, Freesound 805168 |
| 59 | `den-hra-hotova` | půl sekundy po dohrání hry dne | Freesound 85702 |
| 60 | `den-vse-hotovo` | dohraná poslední hra dne | Freesound 85702 a ElevenLabs |
| 61 | `den-oslava` (2×) | dárky začnou padat, jinak karta s odměnou | ElevenLabs |
| 62 | `pratele-vyzva` | seznam výzev přinesl novou | ElevenLabs |

### Zdroje a licence

- `zvuky/zdroje-kviz.json`: ke každému souboru autor, stránka, licence a úpravy. Nahrávky jsou všechny CC0 1.0 (smí i do prodávané hry), ostatní zvuky vytvořil ElevenLabs (placený plán).
- Další zvuk = řádek v bloku ve `zvuky.js`, soubor, zápis zdroje a volání. Hlídá `tests/zvuky-kviz.test.js`.

Zvuky Dobývání rozhoduje `conquest-zvuky.js` (test `tests/conquest-zvuky.test.js`). Nahradily tóny u nové bitvy, dobytí regionu a pokladu a u odraženého útoku. Každý děj zazní jednou i po překreslení, obnově ze serveru a novém otevření hry.
