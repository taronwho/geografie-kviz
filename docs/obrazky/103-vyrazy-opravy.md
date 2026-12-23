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
| `celek` | Obdélník, který se ze zdroje vezme celý (v tmavé hlavě by pod prahem masky prosvítal starý úsměv). |
| `bez_pozadi` | Pozadí zdroje, který má jiný obrys hlavy, do vrstvy nepatří (tmavé půlměsíce nad vážkou). |
| `mouth`, `frown` | Čára úsměvu se zakryje kůží a nakreslí se smutná pusa. |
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
| kulíšek nejmenší 5 | pod čarou zavřených očí zůstal zlatý srpek duhovky | srpek v barvě tváře (`duhovka`) |

Beze změny zůstaly výrazy, které byly v pořádku: beruška 3, nága 2, 3 a 5 v základní barvě, amfisbaena 2–4, wyverna 5 v původní barvě a ostatní
fáze bezobratlých. Wyverna má od oddílu 104 nová těla se složenými křídly, předpisy očí `EYES` zůstaly stejné.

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

### Co zůstává

Všech 24 výjimečných vzorů dospělých je prohlédnutých na archu (tělo, zavřené, mrknutí, šťastné, smutné, velké): při mrknutí se u žádného
nemění barva ani vzor kolem oka.

- **Goliáš 2–4** (larva, kukla, čerstvý brouk) se v barvách skoro neliší od původního: pravidlo bere jen vínové krovky dospělého. Vrstvy
  spolu sedí, výraznější barva mláďat by chtěla vlastní pravidlo pro béžovou kůži.
- **Roháč 2, 3:** obrys a tmavé oči mají v barvách slabý nádech kusadel (`lmin` 0,18). Při mrknutí se nemění.
- **Pterodaktyl Sopečný:** při šťastných očích chybí pár lávových žilek těsně pod okem (zdroj je nenakreslil). Oprava stejně jako u nágy.
- **Nága 4:** smutná má podle zdroje pootevřenou usměvavou pusu.
