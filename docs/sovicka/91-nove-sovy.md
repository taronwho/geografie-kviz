## 91. Čtyři běžné sovy ze světa: sýček králičí, výr virginský, puštík brýlatý a výreček americký (22. 12. 2026, schéma 99)

Uživatel chtěl víc běžných tvorů, aby hráč s půjčeným balíčkem v Karetním duelu neviděl pořád tytéž karty. Všechny sovy žijící v Česku
už ve hře jsou, proto jsou nové sovy z Ameriky. Obrázky, prompty a cena jsou v `docs/obrazky/98-nove-sovy.md`. Sovy se líhnou z běžných
vajec a chovají se jako ostatní běžné sovy: fáze holátko až dospělá, výrazy, protřepání s křídly, „Hú!“ a texty o sově.

| | Sýček králičí | Výr virginský | Puštík brýlatý | Výreček americký |
| --- | --- | --- | --- | --- |
| Klíč | `kralici` | `virginsky` | `brylaty` | `americky` |
| Latinsky | *Athene cunicularia* | *Bubo virginianus* | *Pulsatrix perspicillata* | *Megascops asio* |
| Anglicky | burrowing owl | great horned owl | spectacled owl | eastern screech owl |
| Barvy | Původní a Měsíční | Původní a Měsíční | Původní a Měsíční | Původní (rezavá), Šedá a Měsíční |
| Přírodní vejce | M, A1, asi 3,1 cm | L, A2, 5,6 × 4,8 cm | L, A1, asi 5 cm | M, A1, 3,6 × 3 cm |
| Oblíbené jídlo a hračka | brouci, klubíčko | maso, šiška | myší sušenka, zvoneček | brouci, pírko na proutku |
| Talent strážce | Syčení z nory (mechový polštářek) | Pevný stisk (maso) | Troufalá lovkyně (myší sušenka) | Hadí úklid (hřebínek) |
| Karetní duel | cena 3, 2/4, Lovec hmyzu, syčení | cena 5, 4/4, Výpad, útok ruší Pancíř a Ocas | cena 4, 3/4, při útoku na tvora +2 | cena 2, 2/4, při příchodu vyléčí tvým tvorům 1 |

### Pravidla ve hře

- **Šance se nemění.** Běžné vejce vybírá rovnoměrně ze 17 běžných druhů místo 13. Šance na vzácné, super vzácné a legendární tvory
  (`SURPRISE_RARE`, `SURPRISE_SUPER`, `LEGEND_CHANCE`, `SUPER_FROM_RARE`, `SUPER_DAILY`) zůstaly stejné.
- **Domov** (rozhodnutí hráče 22. 12. 2026): všechny čtyři bydlí na stromě jako ostatní běžné sovy a dvě z nich smí být hostem
  v domově, který hráč už má a který je volný (`hosts` v `nest-domovy.js`, oddíl [72](72-specialni-domovy.md)):
  - **Sýček králičí na Savaně s akácií** (domov pštrosa). Oblíbená péče Proběhnout se savanou má pro něj vlastní větu o dlouhých nohách.
  - **Puštík brýlatý v Deštném pralese** (domov chameleona, tarantule a goliáše) stejně jako tukan a papoušci.
  - Mládě se po vylíhnutí nastěhuje do volného získaného domova (vejce se zahřívá v Tajemném hnízdě nebo na stromě, oddíl 72), stěhovat jde oběma směry a nepořádek je podle místa (skupina sova + savana nebo prales).
  - Domovy jsou jen v aplikaci. Server hosty nezná (`nest_domov_of` vrací jen domov speciálních tvorů), schéma 99 se nemění.
  - Usazení ověřené na snímcích 390 × 780 a 360 × 640 (vejce, fáze 1 až 5, prázdný domov, světlý i tmavý režim, noc).
- **Forma výrečka amerického:** základní obrázky jsou rezavé, protože tak se od výrečka malého pozná na první pohled. Šedá je přirozená
  forma (`OWL_FORMS.americky`: Původní 39 %, Šedá 61 %), pamlsek Maková k ní mírně táhne jako u ostatních sov s formami.
- **Nepořádek:** druhy jsou ve skupině sova (`GROUPS` v `nest-neporadek-ui.js`).
- **Karetní duel** (`duel-katalog.js`, 72 druhů): vlastnosti jen z těch, které engine už umí. Z 13 dřívějších běžných druhů stály 3 lucerny
  jen čtyři a víc žádný, proto tři ze čtyř nových sov stojí 3 až 5. Výsledky simulace jsou níž.
- **Server (schéma 99):** nové řádky v `nest_admin_catalog()`, `supabase/aktualizace-98-na-99.sql`. Tabulky ani data hráčů se nemění.

### Rovnováha v Karetním duelu

`LABEL=<semínko> N=60000 node scripts/duel-sim.js`, balíček 18 karet, všech 72 druhů:

| Druh | Semínko sovy1 | Semínko sovy2 | Balíčky hráčů (`hraci`) | Proč zrovna tak |
| --- | --- | --- | --- | --- |
| Sýček králičí | 47,5 % | 47,1 % | 47,4 % | syčí jako chřestýš a zaplaší útočníka, brouky láká na trus |
| Výr virginský | 52,2 % | 52,6 % | 51,7 % | silné drápy, troufne si i na skunka, kterého jiní lovci nechají být |
| Puštík brýlatý | 49,3 % | 49,9 % | 49,8 % | troufne si na kořist větší, než je sám |
| Výreček americký | 49,4 % | 49,2 % | 49,6 % | nosí do hnízda hady, kteří vyjedí larvy, mláďatům se pak lépe daří |

První čísla byla sýček králičí bez lovu bezobratlých (46,9 až 47,2 %) a puštík brýlatý 3/5 (52,5 až 52,8 %), proto se obě karty upravily.

### Fakta a zdroje

| Údaj | Ve hře | Zdroje |
| --- | --- | --- |
| Česká jména | Sýček králičí, výr virginský, puštík brýlatý, výreček americký | [cs.wikipedia Sýček králičí](https://cs.wikipedia.org/wiki/Sýček_králičí), [Výr virginský](https://cs.wikipedia.org/wiki/Výr_virginský), [Puštík brýlatý](https://cs.wikipedia.org/wiki/Puštík_brýlatý); výreček americký [Birds of the World](https://birdsoftheworld.org/bow/species/easowl1/cur/history), [oiseaux.net](https://oiseaux.net/birds/eastern.screech.owl.html) |
| Sýček králičí: nora a den | Nory po psounech, umí si vyhrabat i vlastní, běhá i ve dne, mláďata syčí jako chřestýš | cs.wikipedia, [en.wikipedia Burrowing owl](https://en.wikipedia.org/wiki/Burrowing_owl) |
| Sýček králičí: trus | Kolem nory roztrousí trus, který přiláká brouky | [Levey a kol. 2004, Nature](https://doi.org/10.1038/431039a), [University of Florida](https://news.ufl.edu/archive/2004/09/scientists-burrowing-owls-use-dung-to-fish-for-beetles.html) |
| Sýček králičí: vejce | 4 až 12 vajec, 3 až 4 týdny | en.wikipedia |
| Výr virginský: kořist | Zajíci, králíci, veverky, ptáci i skunk, kořist těžší než on sám | cs.wikipedia, [en.wikipedia Great horned owl](https://en.wikipedia.org/wiki/Great_horned_owl) |
| Výr virginský: vejce | 1 až 4 vejce, asi 33 dní, 5,6 × 4,8 cm | [FEIS, US Forest Service](https://research.fs.usda.gov/feis/species-reviews/buvi), [Audubon](https://www.audubon.org/field-guide/bird/great-horned-owl) |
| Puštík brýlatý: vzhled a hlas | Mláďata bílá s tmavou maskou, dospělé peří až za několik let, hlas jako klepání | cs.wikipedia, [en.wikipedia Spectacled owl](https://en.wikipedia.org/wiki/Spectacled_owl) |
| Puštík brýlatý: vejce | 1 až 2 vejce, asi 35 dní | en.wikipedia, [Animal Diversity Web](https://animaldiversity.org/site/accounts/information/Pulsatrix_perspicillata.html) |
| Výreček americký: formy | Rezavá asi 39 %, šedá zbytek, nejvíc rezavých v Tennessee a Illinois | [en.wikipedia Eastern screech owl](https://en.wikipedia.org/wiki/Eastern_screech_owl), [Owen 1963, Wilson Bulletin](https://sora.unm.edu/sites/default/files/journals/wilson/v075n02/p0183-p0190.pdf) |
| Výreček americký: hadi v hnízdě | V Texasu nosí živé slepany, kteří vyjídají larvy hmyzu | [Gehlbach a Baldridge 1987, Oecologia](https://scilit.com/publications/816cab710aadfb9044c4ac814d0f5cb3), en.wikipedia |
| Výreček americký: vejce | 3 až 5 vajec, asi 26 dní, 3,6 × 3 cm | en.wikipedia |

Přesný rozměr vejce puštíka brýlatého se ve zdrojích nenašel, v atlasu vajec je proto „asi 5 cm“ a oddíl 82 ho vede mezi údaji k ověření.
Stránka druhu výreček americký na BioLib se nedala načíst, jméno proto stojí na dvou jiných zdrojích.
