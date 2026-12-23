## 103. Hnízdo – opravené výrazy tvorů: oči složené z vlastního těla (bez nových obrázků)

**Stav: hotovo (23. 12. 2026).** Výrazy některých tvorů (hlavně od Antigravity, oddíly 86 a 90) měnily barvu okolí oka, víčka měla cizí
barvu nebo se při mrknutí změnila i pusa. Všechny opravy vznikly ze stávajících vrstev, **nevygeneroval se žádný obrázek (0 $)**. Zdroje
v `branding/hnizdo/` se neměnily, změnil se jen převod do `icons/hnizdo/`.

**Příčina:** zdroj výrazu z generátoru je celý tvor překreslený znovu. `scripts/hnizdo-art.py` z ní bere vše, co se od těla liší o víc než
práh masky, tedy i omylem překreslenou kůži, pusu nebo druhé oko. U vzorů se navíc barvy víčka hledaly mezi barvami těla i s duhovkou,
takže v zavřeném oku zbyl zlatý flek (wyverna Astrální) nebo zrnitý šum (beruška).

### Jak se výraz skládá teď (`scripts/hnizdo-vyrazy.py`)

Tabulka `EYES` má pro každé opravené tělo přesný obrys očí (body zdroje 1024 × 1024) a popis, co s kterým výrazem:

| Klíč | Co dělá |
|---|---|
| `make` | Výraz se složí z těla: kůže pod okem se plynule dopočítá z okolí (Laplaceova rovnice), víčko má barvu hlavy, čára barvu obrysu oka, `smutne` a `velke` používají vlastní oko těla (duhovka i kresba vzoru zůstanou). |
| `zdroj` | Zdroj z generátoru zůstane, ale vezme se jen v obdélnících kolem očí (pusa, čelo a druhá hlava jsou z těla). |
| `barva` | Víčka cizí barvy ve zdroji se přebarví na odstín hlavy, kresba (stín, odlesk, řasy) zůstane. |
| `duhovka` | Zbytek žluté nebo oranžové duhovky kolem zavřeného a šťastného oka (`iris_rest`): zlatá čára dostane barvu tmavé čáry oka, plocha barvu víčka. |
| `vypln` | Zbytek otevřeného oka pod řasami se přetře jednou barvou kůže (mnohoúhelník a RGB). |
| `celek` | Obdélník, který se ze zdroje vezme celý (v tmavé hlavě by pod prahem masky prosvítal starý úsměv). |
| `bez_pozadi` | Pozadí zdroje, který má jiný obrys hlavy, do vrstvy nepatří (tmavé půlměsíce nad vážkou). |
| `mouth`, `frown` | Čára úsměvu se zakryje kůží a nakreslí se smutná pusa. |
| `pusa` | Pusa ze stejného výrazu jiné fáze (mnohoúhelník), barva se srovná podle okraje. |
| `zilky` | Žilky vzoru, které zdroj výrazu nenakreslil, zůstanou v mnohoúhelníku z těla. |
| `oblouk` | Čára vzdáleného oka, která ve zdroji splývá s tmavou hlavou, se obtáhne barvou čáry (roháč 5). |
| `podle` | Kůže pod okem se vezme ze zdroje druhého výrazu, když je tam čistší (stehlík, strakapoud, poštolka). |
| `zaplata` | Místo zdroje se zakryje plynulým přechodem okolní kůže (stará čára oka, světlý oblouček). |
| `kresba` | Peří a čára oka nakreslené na zdroj (poštolka 3 až 5, strakapoud 5). |
| `telo` | Mnohoúhelníky, kde vrstva výrazu nic nekryje a zůstane tělo (koutek zobáku sojky 4, bílý chomáček brhlíka 3). |
| `hlida` | Výraz zůstane z generátoru, jen ho hlídá kontrola (osm běžných ptáků, oddíl [99](99-novi-bezni-ptaci.md)). |
| `vzory` | Odchylky pro výjimečný vzor (`solarna`, `astralni`, `porcelanova`, `chramova`). |

Stejný předpis platí pro původní tělo i pro vzory bez vlastních zdrojů výrazů (`pattern_layers`), protože mají oči na stejném místě. Barvy
dělá dál jen `scripts/hnizdo-barvy.py`. `pattern_map` navíc u zavřených a šťastných očí nebere barvy z otevřeného oka.

### Co je opravené

| Tvor | Vada | Oprava |
|---|---|---|
| kokatrice 5, 4 (všechny barvy, Královská) | při mrknutí a radosti mizela červená kůže kolem oka, zbyla žlutá boule, smutné oko bylo šedé | všechny čtyři výrazy z těla, smutná má slzu |
| kokatrice 3, 1 | hladká skvrna místo pírek na tváři, velké oko jen jedno | `stastne` a `velke` z těla |
| beruška 5, 4, 2, 1 (Vitrážová, Zlatotečka) | velké oči rozpixelované, hnědá víčka jako nálepka, šum u vzorů, smutné oči s úsměvem | všechny výrazy z těla, smutná pusa |
| salamandra 5 (Solární), 4, 3, 2, 1 | rozmazaná skvrna u vzoru, šedé, hnědé, oranžové a vínové víčko, bílé zbytky, pusa se při mrknutí měnila | zavřené oči z těla, víčka v barvě hlavy, pusa z těla |
| wyverna 5 Astrální (obrázky v oddílu 104) | zlatý flek v šťastném oku | `zavrene` a `stastne` z těla |
| wyverna 4, 3, 2, 1 | při mrknutí se měnila nebo mizela pusa, u fáze 2 oranžová víčka | zdroj jen kolem očí, víčka v barvě hlavy |
| amfisbaena 5 (Porcelánová), 1 | velké oči přidaly vzdálené oko přes krémový okraj, modré oko vzoru zhnědlo, malé hlavě při smutku narostly růžky | oči z těla, zdroj bez růžků |
| nága 5 Chrámová | při šťastných očích zmizely tyrkysové znaky u oka a pod kamenem | zdroj jen kolem očí |
| nága 4, 1 | při mrknutí se otevřela pusa, smutné oko fáze 1 rozpixelované | zdroj jen kolem očí, smutné oči z těla |
| vážka 5, 4, 3 | modré oči při radosti zezelenaly, mrknutí změnilo celou hlavu, nad hlavou tmavé půlměsíce | oči z těla v barvě oka, víčka přebarvená, pozadí zdroje pryč. Vážka 4 má od 23. 12. 2026 zavřené a šťastné oči složené z těla (`make`): zdroj měl jiný obrys hlavy (u brady prosvítal krémový okraj) a šťastný i světlejší hlavu bez tykadel |
| ruměnice 5, 4, 3, 2 a roháč 5, 4 | hnědá víčka, čáry jednou vínové (nejsou v černé hlavě vidět) a jednou šedé, pootevřená půlka oka, zbytky oka | oblouček vždy světle šedý, u oranžové ruměnice 4 vínový, pootevřené celé oko |
| goliáš 5, 4, 3, tesařík 5, světluška 1, sklípkan 4, šnek 4, 3 | oko navíc na rohu, zmizelá rýha u pusy, chybějící pusa, bílé tečky v obloučcích | oči z těla, doplněná pusa |
| vrabec 5 | zavřené a šťastné oko mělo kolem sebe světlou skvrnu přes černou pásku | oba výrazy z těla, světle šedý oblouček |
| fénix 1, krtník 1 | zavřené oči měly žlutá a tmavě zelená víčka (vypadala jako brýle), krtníkovi se při mrknutí změnila půlka pusy | víčka v barvě hlavy (`barva`), řasy ze zdroje, u krtníka zdroj jen kolem očí |
| sýc rousný 5 | zavřené oči přinesly kolem víček béžovou skvrnu přes bílý obličej, která při mrknutí problikla | zdroj jen v okolí očí (`zdroj`), bílé tváře a krémová víčka (`barva`) |
| výr Blakistonův 4 | šťastné oči měly žlutá víčka (zbytek duhovky) | víčka v barvě hlavy (`barva`) |
| sýc rousný 4, kulíšek nejmenší 2, pustovka 5 | obě zavřené oči byly v jedné masce, takže řez mrknutí šel přes druhé oko (u sýce zbylo napůl zavřené), pustovce při mrknutí poskočil zobák | zdroj jen kolem očí (`zdroj`), měkký řez |
| výreček malý 5 | šťastný výraz měl zobák nakreslený o pár bodů vedle, při mrknutí poskočil | zdroj jen kolem očí |
| výreček malý 4, sýček obecný 3 a 4, sovice krahujová 1 a 4, puštík bradatý 2 a 4 | zavřené nebo šťastné oči měly žlutá víčka (zbytek duhovky) | víčka v barvě obličeje (`duhovka`) |
| sovice sněžná 2 a 5, výr velký 1, kalous 1, sýček obecný 2 | čára zavřeného nebo šťastného oka byla zlatá, oranžová nebo se zlatým proužkem | tmavá čára oka (`duhovka`) |
| nága 4, smutná | zdroj měl otevřenou usměvavou pusu s jazykem | pusa ze smutné fáze 3 (`pusa`), hlava má ve všech fázích stejnou kresbu |
| pterodaktyl 5 Sopečný | při šťastných očích zmizely lávové žilky těsně pod okem | žilky z těla (`zilky`) |
| hipogryf 2 | při mrknutí poskočil zobák o dva body dolů a zpět | zdroj jen kolem očí (`zdroj`) |
| sýček králičí 3 | mezi bříškem a ocasem chyběl obrys, místo něj byly roztřepené tmavé tahy | obrys dokreslený ve skriptu (`RETOUCH`) |
| pštros 3, světluška 3 | zdroj zavřených očí měl zobák a pusu o pár bodů vedle, řez mrknutí je zlomil | zdroj jen kolem očí (`zdroj`) |
| pštros 3 | pod řasami zavřených očí zbyl proužek hnědé duhovky, oko vypadalo pootevřené | proužek přetřený barvou kůže (`vypln`) |
| výreček malý 5, křídla | při protřepání se pod složeným křídlem přerušil obrys ocasu | obrys dokreslený ve zdroji `branding/hnizdo/hnizdo-vyrecek-5-kridla.png` |
| sova pálená 5 | v mezeře mezi nohama zbyla tmavá tečka | tečka pryč ze zdroje `branding/hnizdo/hnizdo-palena-5.png` |
| kulíšek nejmenší 5 | pod čarou zavřených očí zůstal zlatý srpek duhovky | srpek v barvě tváře (`duhovka`) |

Beze změny zůstaly výrazy, které byly v pořádku: beruška 3, nága 2, 3 a 5 v základní barvě, amfisbaena 2–4, wyverna 5 v původní barvě a ostatní
fáze bezobratlých. Wyverna má od oddílu 104 nová těla se složenými křídly, předpisy očí `EYES` zůstaly stejné.

### Tečky, čárky a šmouhy na lemu samolepky (23. 12. 2026)

Vady přímo ve zdrojových vrstvách, na kartě byly vidět vedle hlavy, ocasu a nohou. Uklidí je `scripts/hnizdo-art.py` při skládání, zdroje
v `branding/hnizdo/` se neměnily a **nic se negenerovalo (0 $)**.

| Co | Kde to bylo | Jak se to uklidí |
|---|---|---|
| tečky a čárky na lemu | želvička 3 až 5, raptor 1 až 5, fénix 5, dráček 4 a 5, slepice 4, pterodaktyl 3, sýček králičí 4, roboti 2 a 4, krtník 5, noh 4, vážka 4 a další těla | `clean_rim` (tělo) a `clean_layer` (výraz) v `scripts/hnizdo-vyrazy.py` přebarví osamělý tmavý kousek barvou lemu |
| druhý obrys hlavy a krémové hroty ve scéně | pštros 1 a 3 až 5, raptor 1 až 4, želvička 4, pterodaktyl 3 | `KEEP_EDGE`: kde má výraz lem a tělo ještě kresbu (řasy, nadočnicový oblouk), zůstane tělo |
| tečky u prskavky, slabý závoj záře | želvička 5, světluška 2 | `SMUDGES`: v obdélníku zůstane jen krémový lem a to, co je uvnitř něj (půlměsíc ze záře světlušky 2 až 5 odstraňuje `no_spill`, oddíl 83) |
| přerušený obrys | sýček králičí 3 mezi bříškem a ocasem | `RETOUCH`: mnohoúhelník se vyplní barvou obrysu |
| obrys ukousnutý maskou scény | páv 1 a 2 (ocas a chocholka), amfisbaena 2 až 4 (malá hlava na ocase), ara 1 a 2, krtník 4, vážka 2 až 4, tesařík 5, kokatrice 2, labuť 1 a 3, papuchalk 1, pelikán 1, nága 4, goliáš 4, axolotl 2 až 5, želvička 5 | `DARK_OUTLINE` (skoro šedý obrys) a `LIGHT_OUTLINE` (světlejší nebo růžový obrys), nová maska těla i křídel |
| kousek otevřeného výrazu ve vrstvě křídel | slepice 3 (obočí), papuchalk 4 (koutek zobáku) | `WING_SMILE`: vrstva křídel nepřekreslí místa, která mění `stastne` |

U páva 2 a amfisbaeny byl zdroj těla v pořádku, obrys ukousla jen maska. Tečka se počítá, když je celá na lemu, má nejvýš 150 bodů obrázku
512 × 512, sytost aspoň `SPECK_INK` (1,3) a její nejtmavší bod je aspoň o `SPECK_DARK` (45) stupňů tmavší než lem. Slabé stíny lemu mají do
34 stupňů, skutečné tečky od 64. **Schválně kreslené drobnosti** jsou v `SPECKS_KEEP` i s důvodem: jiskra odlétající od plamene salamandry 5
a pírka, která odstávají pelichajícím mláďatům (sova pálená 3, pustovka 3, sýček 3, výreček americký 3). Prskavka želvičky se lemu nedotýká,
výjimku nepotřebuje. Tečky ve vrstvě křídel nevadí: karta i scéna kreslí tvora s křídly podle masky `-kridla-scena`, vše za obrysem je schované.

### Barvy kolem očí (pravidla v `scripts/hnizdo-barvy.py`)

Při kontrole všech barev se ukázaly fleky, které nedělal výraz, ale přebarvení (tělo i všechny výrazy):

| Tvor | Vada | Oprava |
|---|---|---|
| nága 2–5 | tyrkysové fleky kolem očí ve všech barvách, i při mrknutí | bez `iris` (oči jsou tmavě fialové, sytá je jen kůže) |
| ruměnice 4 | červené fleky kolem očí, nad víčky a u pusy | bez `iris` (oči jsou černé) |
| beruška 3 | oranžové lemy kolem víček a smutných očí | bez `iris` |
| beruška 2, 4, 5, roháč 4, 5, goliáš 5 | vínové oči měnily barvu s krovkami | oči vyřízne `cut` (`oval`) |
| vážka 4 | flekaté tělo i hlava | `hue` a `cmin` po fázích |
| vážka 4, křídla | díra ve zvednutých křídlech kolem hlavy, v barvách skvrnky na bláně | od 23. 12. 2026 nová křídla (`WING_FOLDS` v `hnizdo-art.py`), `cut` |
| labuť 3, křídla | díra ve zvednutém křídle za krkem, ve scéně i na kartě | od 23. 12. 2026 nová křídla (`WING_FOLDS`) |
| tesařík 5 | šedé čelo, lem oka a pruhy na krovkách | `cmin` 0,012 místo 0,03 |

**Krémové hroty a půlměsíce nad víčkem** (23. 12. 2026): maska scény je z těla. Když má výraz nižší obočí nebo nemá řasu, která tělu
přesahuje obrys, svítil na tom místě krémový okraj samolepky výrazu (smutný raptor 1 až 4, šťastný pterodaktyl 3, želvička 4 a
pštros 1, 3, 4 a 5). `KEEP_EDGE` v `scripts/hnizdo-art.py` tam vrstvu výrazu zprůhlední, takže zůstane obočí a řasa těla, i v barvách.
Změřeno u všech výrazů 400 obrázků: zbylo jen pár bodů u dráčka 5 a slepice 4.

Obrázky se ukládají s WebP `method=4` místo 6: soubor je o 1 až 5 % větší, uložení trvá setiny sekundy místo 2 až 3 sekund.

### Postup při další opravě

1. Obrys oka změř ve zdroji těla ve zvětšení a zapiš do `EYES` (kruhové oko `ell`, jiné `poly`).
2. `python3 scripts/hnizdo-art.py --vyrazy hnizdo-<druh>-<fáze>` (a název vzoru, třeba `solarna`). S `--vyrazy` se zapíšou jen vrstvy
   výrazů a pootevřené oko, tělo, maska scény ani křídla se nemění.
3. `python3 scripts/hnizdo-barvy.py <druh> --phases=<fáze> --layers=telo,zavrene,stastne,smutne,velke,mrk`. Tělo je v seznamu proto, že
   u pravidla `hue` se ochrana očí měří proti zavřeným očím. U tmavých druhů (`dark`: salamandra, wyverna, amfisbaena) se tělo nemění
   a stačí výrazy.
4. `python3 scripts/hnizdo-vyrazy.py <druh>` a archy ve zvětšení 2×.

**Zbytky otevřeného oka:** kontrola hledá uvnitř zavřeného oka i body, které zůstaly z těla a v okolí oka jejich barva není (kus obrysu oka
u straky 3, 58 bodů). Čára víčka se nepočítá, práh je 8 bodů a počítají se jen souvislé kousky, rozptýlené body jsou šum. Měří se jen
v původní barvě (přebarvení tvar nemění).

**Meze a výjimky:** meze platí pro všechny tvory stejně a kvůli novému druhu se nezvyšují: 14 bodů mimo oko (4 body kolem obrysu oka se
nepočítají), rozdíl barvy víčka 18 a 8 bodů zbytku. Místo, které má jiné být a okem je v pořádku, se zapíše do `VYJIMKY` i s důvodem:

| Klíč | Co povolí |
|---|---|
| `okoli` | Obdélník ve zdroji, kde se smí kresba změnit: řasa nebo koutek patří k otevřenému oku a se zavřeným zmizí (červenka 2, stehlík 3, sojka 2 až 5, strakapoud 4 a 5, poštolka 2 až 5). |
| `kuze_z` | Místo na těle, jehož barvu smí mít i víčko: tmavý pruh přes oko brhlíka 4, světlé čelo sojky 5, světlý pruh před okem poštolky 4. |

**Hlídání:** `python3 scripts/hnizdo-vyrazy.py` (jen Pillow a numpy, v testech `tests/hnizdo-vyrazy.test.js`) projde zavřené a šťastné oči
všech těl z `EYES` ve všech barvách: mimo oko se nesmí změnit víc než pár bodů a víčko musí mít barvu kůže kolem oka. Staré vrstvy
kokatrice dávaly 760 až 1140 změněných bodů mimo oko, nové nejvýš jednotky. Barva víčka se měří u každého oka zvlášť bez čáry oka proti
15 % nejpodobnější kůže kolem něj. Medián celého okolí dával 69 planých nálezů (peří kokatrice, stín na hlavě goliáše, obrys oka vážky),
mezi nimi ale i skutečné fleky ruměnice 4 a šedý lem tesaříka 5. Správná víčka mají teď rozdíl do 17,2, vadné vrstvy 18,3 až 26, práh je 18. Nový tvor se do hlídání přidá
zapsáním obrysu oka do `EYES`. Výrazy, které tabulka nemá, dál kontroluje člověk na archu (barva víčka, pusa při mrknutí, druhé oko).

Stejný příkaz hledá i **osamělé tečky a čárky na lemu** všech těl a výrazů v základní barvě (2160 obrázků, `kontrola_lemu`) a **obrys
ukousnutý maskou scény** (360 masek těl, `kontrola_masky`, tmavý kousek od `MASK_BITE` 13 bodů, správně schovaná místa jsou v `MASK_KEEP`).
Třetí je **mrknutí, při kterém zůstaly zavřené obě oči** (`kontrola_mrknuti`): pootevřené oko musí otevřít aspoň desetinu plochy zavřených
očí, nejmenší vzdálené oko (hýl 5) otevře 15 %, špatný řez 1 až 3 %. Všechno spolu trvá asi minutu. `--lem` pustí jen tyhle tři kontroly, `--oci` jen oči. Lék na tečku je nové složení vrstvy
(`hnizdo-art.py --telo`), na ukousnutý obrys zápis do `DARK_OUTLINE` a `hnizdo-art.py --maska`, po něm vždy `hnizdo-mezery.py`.

### Co zůstává

Všech 24 výjimečných vzorů dospělých je prohlédnutých na archu (tělo, zavřené, mrknutí, šťastné, smutné, velké): při mrknutí se u žádného
nemění barva ani vzor kolem oka.

- **Goliáš 2–4** (larva, kukla, čerstvý brouk) se v barvách skoro neliší od původního: pravidlo bere jen vínové krovky dospělého. Vrstvy
  spolu sedí, výraznější barva mláďat by chtěla vlastní pravidlo pro béžovou kůži.
- **Roháč 2, 3:** obrys a tmavé oči mají v barvách slabý nádech kusadel (`lmin` 0,18). Při mrknutí se nemění.
