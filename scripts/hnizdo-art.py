# Obrázky minihry Hnízdo (docs/OBRAZKY.md č. 560–1303, 1400–1442, 1450–1470, 1500–1526, 1530–1553, 1560–1567, 1570–1578 a 1980–1993, návrh hry docs/SOVICKA.md): branding/hnizdo/<název>.png → icons/hnizdo/<název>.webp
# Samolepky z generátoru (1024 × 1024, pozadí #2d3034, krémový okraj) se vyříznou jako ikony témat (scripts/topic-icons.py cut()):
# průhledné je pozadí souvislé s okrajem i uzavřené mezery lemované krémovým okrajem, na hranici se průhlednost dopočítá z barvy
# a barva se očistí od příměsi pozadí, takže okraj je hladký na světlém i tmavém pozadí.
#  - Sovy (hnizdo-<druh>-<fáze>.png a výrazy hnizdo-<druh>-<fáze>-<zavrene|stastne|smutne|velke>.png), vejce, praskliny a skořápky:
#    512 × 512 ve stejném rámu jako zdroj, nic se neořezává (hra mezi nimi prolíná). Jen se celé posunou svisle o celé pixely, aby
#    spodní kraj samolepky ležel v LINE výšky (nohy, resp. spodek vejce asi v 88 %, pod nimi krémový okraj); tělo a jeho výrazy mají
#    stejný posun. Výraz = vrstva jen se změněnýma očima (maska z rozdílu proti tělu s měkkým okrajem, jinde průhledná), kterou hra
#    vždy klade přes tělo (nest-ui.js): výsledek je pixel po pixelu tělo s jinýma očima a soubor má pár kB místo celé sovy (od 30. 11.
#    2026, kvůli super vzácným tvorům, docs/OBRAZKY.md oddíl 46). Praskliny a skořápky mají posun oválného vejce, na kterém vznikly.
#    Pootevřené jedno oko spící sovy (<tělo>-mrk.webp, hra ho klade přes zavřené oči): otevřené levé oko těla v masce zavřených očí,
#    oříznuté ostře v mezeře mezi očima (sloupec s nejmenší maskou mezi středy očí), takže druhé oko zůstane celé zavřené.
#  - Super vzácná vejce vejce-<téma>.png (docs/OBRAZKY.md oddíl 46, ve zdrojích každé vejce-*.png mimo EGGS a CRACKS): barevná, bez masek
#    přebarvení, jen obrázek a maska scény. Skořápky pro líhnutí (skorapka-<téma>-spodni a -vicko) se z nich vyříznou (themed_shells):
#    vejce se rozlomí zubatou čarou asi ve třetině výšky, spodní skořápka má nad přední hranou vidět vnitřek a zadní okraj, víčko je
#    vršek vejce; obě s tmavým obrysem a krémovým okrajem jako samolepka, ve stejném rámu a posunu jako vejce.
#    Přírodní vejce druhu (vejce-prirodni-<druh>, oddíl 91) potřebují navíc podklad pro nátěr na svém obrysu: po tomhle skriptu pusť
#    scripts/vejce-nater.py <druh>.
#  - Přebarvení vajec a skořápek (šedá skořápka, modrý vzor): ke každému vejce-<tvar>-<vzor> a skorapka-<část> dvě masky ve stejném rámu:
#    <název>-skorapka.webp (celá plocha skořápky uvnitř tmavého obrysu, i pod vzorem) a u vajec se vzorem <název>-vzor.webp (jen vzor).
#    Průhlednost masky = kolik se přebarví (0–1), barva masky = šedé stínování skořápky (128 = běžná plocha, tmavší = stín, světlejší =
#    odlesk), pod vzorem dopočítané z okolí. Hra přebarví jen CSS nebo plátnem, bez úpravy pixelů v JS (CSP style-src 'self' nevadí):
#      CSS (jako vlajka sovy, look-flags.js): přes vejce-….webp vrstva s background-color: var(--barva) (style.setProperty) a
#        mask-image: url(maska) (mask-size: 100 %), v ní ::after s background-image: url(maska) a mix-blend-mode: hard-light,
#        vrstva isolation: isolate. Nejdřív skořápka, nad ní vzor. Tmavý obrys, krémový okraj a praskliny zůstanou.
#      Plátno (jako robe-color.js tint → blob:): na pomocném plátně fillRect(barva), globalCompositeOperation 'hard-light' + drawImage(maska),
#        'destination-in' + drawImage(maska); výsledek nakreslit přes vejce (nejdřív skořápka, pak vzor).
#    Hard-light s šedí 128 dá přesně zvolenou barvu, tmavší šeď ji ztmaví (násobení), světlejší zesvětlí (screen), takže stínování zůstane.
#  - Praskliny vejce-praskliny-<1–3>.png → vejce-praskliny-<n>.webp (celé prasklé oválné vejce) a vejce-praskliny-<n>-vrstva.webp: jen
#    praskliny (rozdíl proti vejce-ovalne-hladke, barva očištěná od skořápky pod nimi), k položení přes libovolné vejce. Prasklé vejce
#    se nejdřív zarovná na oválné vejce (vejce-praskliny-3 je nakreslené o kousek větší), rozdíl se bere jen uvnitř obrysu a kousek od
#    něj (stopa obrysu prasklého vejce ani úlomky mimo vejce do vrstvy nepatří). Hra vrstvu natáhne na obrys každého vejce a ořízne ji
#    jeho maskou scény (nest-lihnuti-ui.js, docs/sovicka/76-praskani-a-lihnuti.md); vlastní maska scény vrstva nemá.
#  - Předměty a ikony (predmet-*, pomocnik-babicka-sova, pericko, pericka-hromadka, denni-balicek, darek-od-sovy, ikona-hnizdo,
#    ikona-trznice, mudrlant-vejce, ikona-fotak a ikony profilu ikona-<id> z PROFILE_ICONS): oříznuté a vycentrované ve čtverci 256 × 256
#    (jako ikony témat).
#  - Široké obrázky do scény (docs/OBRAZKY.md oddíl 52; WIDE): vlaječky přes celou dutinu (predmet-vlajecka, ozdoba v široké pozici
#    „nahore“) a nepořádek podle tvora a místa (neporadek-*, čtyři samostatné kousky v řadě): zdroj 16 : 9 se vyřízne jako předmět, ořízne
#    na obsah a zmenší na šířku WIDE_W px bez čtvercového rámu, aby ve scéně (object-contain v široké pozici) vyplnil celou šířku.
#  - Pozadí hnizdo-den|soumrak|noc, sovi-les a Vánoční krmítko krmitko-den|soumrak|noc (1536 × 2720, krmítko oříznuté podle CROPS):
#    neprůhledný WebP šířky 1080, kvalita co nejvyšší do BG_MAX bajtů. Ke krmítku navíc krmitko-<doba>-predek.webp (přední okraj ptačího
#    hnízda přes tvora: výřez hotového pozadí FRONT_BOX průhledný nad horní hranou sena, front()).
#  - Speciální domovy tvorů domov-<domov>-den|soumrak|noc (docs/OBRAZKY.md oddíl 87, zdroj branding/hnizdo/domovy/<domov>-<doba>.jpg
#    768 × 1376 z Gemini): výřez DOMOV_CROPS v rozlišení zdroje DOMOV_SIZE, WebP kvality 86, a přední vrstva domov-<domov>-<doba>-predek
#    (výřez téže scény ve 1080 × 1912, domov_box(), průhledný nad hranou DOMOV_EDGE, domov_front()). Jen domovy: python3 scripts/hnizdo-art.py domovy
#    (jen pozadí bez předních vrstev: domovy-pozadi)
#  - Přechod Hnízdo ↔ Sovi les (nest-ui.js trip): dub zvenku hnizdo-strom-den|soumrak|noc (1536 × 2720, dutina asi uprostřed šířky
#    ve 35–42 % výšky, přesně v nest-ui.js HOLLOW) jako ostatní pozadí; lesní cesta cesta-do-lesa (2720 × 1536, vlevo dub, vpravo Sovi les)
#    jako panorama šířky PANO_W do PANO_MAX bajtů.
#  - Okolí voliéry Sovího lesa sovi-les-siroky|-den|-noc (docs/OBRAZKY.md oddíl 49, složené scripts/sovi-les-siroky.py: čtverec
#    3072 × 3072, uprostřed na (768, 176) původní sovi-les*.png): WebP EXT_SIZE × EXT_SIZE ve stejném měřítku jako sovi-les*.webp
#    (původní obrázek přesně 1080 × 1912 na EXT_AT, nest-ui.js LES_EXT). Prostředek, který vždy zakryje voliéra (výřez 9 : 14
#    s rezervou, hrany v makroblocích 16 px), je jednolitá plocha v průměrné barvě obrázku, takže skoro nic neváží.
#  - Textury vzhledu obrazovek (textura-pergamen, textura-drevo, textura-mech; src/input.css .hn-*): z obrázku 1024 × 1024 se udělá
#    bezešvá dlaždice (posun o polovinu a prolnutí švů, seamless()), zmenší se s opakováním okrajů (wrap_resize) na TEXTURES px
#    a uloží jako neprůhledný WebP v kvalitě TEX_Q (pár desítek kB).
#  - Ozdoby (ozdoba-vetvicka, ozdoba-list): průhledné obrázky z generátoru oříznuté na obsah, delší strana DECOR_SIZE px.
#  - Masky pro scénu <název>-scena.webp (sovy hnizdo-<druh>-<fáze>, vejce a skořápky): ve scéně (Hnízdo, Sovi les) sova
#    a vejce nemají vypadat jako nalepená samolepka, proto se samolepka ořízne maskou bez krémového okraje (CSS mask-image, nest-ui.js
#    data-cut). Maska = plocha uvnitř vnějšího kraje tmavého obrysu (krémový okraj a mezery jím lemované jsou venku), zúžená o SCENE_INSET
#    pixelů zdroje (obrys je pak o kousek tenčí a na kraji masky je čistá barva obrysu bez příměsi krémové), s hladkým (vyhlazeným)
#    okrajem. Bílá barva, jen průhlednost; stejný rám a posun jako obrázek, takže sedí pixel po pixelu. Výrazy mají průhlednost těla,
#    proto jedna maska těla platí pro tělo i všechny výrazy (mrkání, šťastné oči). Vlastní obrázky bez okraje by zdvojnásobily velikost.
#    Vejce a skořápky mají kreslený obrys asi dvakrát silnější než sovy (ve scéně působil jako tmavý lem): jejich maska se zúží o tolik
#    navíc, jako by obrys měl jen EGG_RIM pixelů zdroje (tloušťku změří scene_alpha, parametr rim).
#    Druhy sov se berou ze zdrojů (každé branding/hnizdo/hnizdo-<druh>-<1–5>.png), nový druh stačí do zdrojů přidat.
#  - Sovy bez děr v peří (owl_cutout): uzavřené průhledné plochy, kolem kterých není krémový okraj samolepky (šedý závoj sýce rousného,
#    šedé peří puštíka bradatého s bílými lemy vypadá pro cut() jako mezera) se vyplní původní kresbou; mezery mezi nohama zůstanou.
#  - Protřepání křídel <tělo>-kridla.png (docs/OBRAZKY.md č. 930–981, fáze 2–5): generátor obrázek občas o pár pixelů posune nebo
#    pootočí, proto se nejdřív zarovná na tělo (afinní ECC podle obličeje, jen když to obličeji zřetelně pomůže). Pak se vezmou jen
#    velké souvislé změny (křídla; tenké čáry z drobného překreslení a oči s kořenem zobáku nikdy): <tělo>-kridla.webp je vrstva jen
#    s křídly přes tělo (jinde průhledná, takže pod ní dál fungují výrazy a mrkání) a <tělo>-kridla-scena.webp maska scény celé sovy
#    se zvednutými křídly (mimo křídla přesně maska těla). Hra při protřepání střídá vrstvu a masku natvrdo ve stejném okamžiku.
#  - Výjimečné vzory tvorů (docs/OBRAZKY.md oddíl 50, nest.js COLORS tier 'vzor'): zdroje branding/hnizdo/barvy/hnizdo-<druh>-5-<vzor>.png,
#    výrazy hnizdo-<druh>-5-<výraz>-<vzor>.png (úpravy hotového těla v generátoru) a křídla hnizdo-<druh>-5-kridla-<vzor>.png
#    (od 22. 12. 2026 přebarvený původní snímek křídel, ať křídla leží tam co u původního tvora a sedí na jeho masku scény) →
#    icons/hnizdo/barvy/ pod stejnými názvy jako přebarvené barvy (scripts/hnizdo-barvy.py), aby je hra brala stejně (Nest.owlArt).
#    Tělo vzoru se zarovná na původní tělo (afinní ECC podle obličeje, jako křídla) a dostane jeho průhlednost a posun: maska scény
#    zůstává z původního obrázku (Nest.maskArt) a sedí pixel po pixelu. Výrazy jsou vrstvy jen s očima proti tělu vzoru (zarovnané
#    stejně), pootevřené oko z těla vzoru, křídla vrstva se snímkem vzoru v masce křídel původního snímku. Vzor jen se zdrojem těla (beruška, mytičtí
#    tvorové od Antigravity) dostane výrazy a křídla z původních vrstev převedené do barev vzoru (pattern_map, od 21. 12. 2026).
# Do mezipaměti service workeru se při instalaci nepřidávají (minihra je volitelná, asi 3 MB): uloží se při prvním použití (networkFirst v sw.js).
#  - Výrazy složené z vlastního těla (kokatrice, beruška, salamandra a další z tabulky EYES): scripts/hnizdo-vyrazy.py a
#    docs/obrazky/103-vyrazy-opravy.md. S --vyrazy se zapíšou jen vrstvy výrazů a pootevřené oko (tělo, maska scény a křídla ne).
#    S --telo se zapíše tělo a výrazy bez masky scény a křídel, s --maska jen maska scény těla (po ní vždy scripts/hnizdo-mezery.py).
#    Tečky, čárky a zbytky pozadí na lemu samolepky uklidí při skládání samo (vyrazy.clean_rim, SMUDGES).
# Spuštění: python3 scripts/hnizdo-art.py [název …] [--vyrazy|--telo|--maska] [--preview=soubor.png]   (Pillow, numpy, opencv; bez názvů všechny obrázky)
import glob, importlib.util, io, os, re, sys
import numpy as np
import cv2
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'branding', 'hnizdo')
OUT = os.path.join(ROOT, 'icons', 'hnizdo')
spec = importlib.util.spec_from_file_location('topic_icons', os.path.join(ROOT, 'scripts', 'topic-icons.py'))
icons = importlib.util.module_from_spec(spec)
spec.loader.exec_module(icons)
spec = importlib.util.spec_from_file_location('hnizdo_vyrazy', os.path.join(ROOT, 'scripts', 'hnizdo-vyrazy.py'))
vyrazy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(vyrazy)
spec = importlib.util.spec_from_file_location('hnizdo_opravy', os.path.join(ROOT, 'scripts', 'hnizdo-opravy-zdroju.py'))
opravy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(opravy)
ONLY_EXPR = False   # --vyrazy: jen vrstvy výrazů a pootevřené oko, tělo, maska scény ani křídla se nezapisují
ONLY_BODY = False   # --telo: tělo a výrazy, maska scény ani křídla se nezapisují
ONLY_MASK = False   # --maska: jen maska scény těla

# Druhy sov: všechny hnizdo-<druh>-<fáze>.png ve zdrojích (i nově přidané)
SPECIES = sorted({m.group(1) for m in (re.match(r'^hnizdo-([a-z0-9-]+)-[1-5]\.png$', os.path.basename(p)) for p in glob.glob(os.path.join(SRC, 'hnizdo-*-*.png'))) if m})
PHASES = [1, 2, 3, 4, 5]
EXPRESSIONS = ['zavrene', 'stastne', 'smutne', 'velke']
# Snímek protřepání křídel (fáze 2–5; holátko má jen chmýří, protřepe se kódem)
WINGS = 'kridla'
# Pootevřené jedno oko (vrstva přes zavřené oči, z masky výrazu zavrene)
WINK = 'mrk'
EGGS = ['vejce-ovalne-hladke', 'vejce-ovalne-kropenate', 'vejce-ovalne-pruhovane', 'vejce-ovalne-mramorovane', 'vejce-kulate-hladke',
        'vejce-kulate-kropenate', 'vejce-velke-hladke', 'vejce-velke-kropenate', 'vejce-protahle-hladke',
        # dalších 16 vzácných vajec (schéma 84)
        'vejce-protahle-kropenate', 'vejce-kulate-pruhovane', 'vejce-velke-pruhovane', 'vejce-protahle-pruhovane', 'vejce-kulate-mramorovane', 'vejce-velke-mramorovane', 'vejce-protahle-mramorovane', 'vejce-ovalne-vlnkovane', 'vejce-kulate-puntikate', 'vejce-ovalne-klikate', 'vejce-ovalne-hvezdickove', 'vejce-ovalne-kvetinove', 'vejce-ovalne-listkove', 'vejce-ovalne-kosoctverne', 'vejce-ovalne-spiralove', 'vejce-velke-srdickove',
        # dalších 12 ozdobných vzácných vajec (schéma 85)
        'vejce-ovalne-krystalove', 'vejce-ovalne-mrazive', 'vejce-ovalne-perlove', 'vejce-ovalne-krajkove', 'vejce-ovalne-vitrazove', 'vejce-kulate-hvezdne', 'vejce-ovalne-pavi', 'vejce-velke-mandalove', 'vejce-ovalne-girlandove', 'vejce-ovalne-vejirove', 'vejce-protahle-plamenove', 'vejce-kulate-mesicni']
SHELLS = ['skorapka-spodni', 'skorapka-vicko']
CRACKS = ['vejce-praskliny-1', 'vejce-praskliny-2', 'vejce-praskliny-3']
# Super vzácná vejce (tematická a sváteční, nest.js SUPER_EGGS): každé vejce-*.png ve zdrojích, které není v EGGS ani v CRACKS
THEMED = sorted(n for n in (os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(SRC, 'vejce-*.png'))) if n not in EGGS + CRACKS)
# Zlom skořápky při líhnutí (themed_shells, stejná čísla má nest-nater.js LOM): výška středu oválného otvoru v podílu výšky vejce, prohnutí
# přední a zadní hrany a zuby [místo −1 až 1 přes otvor, posun v podílu výšky]. LOM_CRACKS = vlasové praskliny [podíl šířky vejce, kroky]
LOM_CUT, LOM_BOW = 0.27, 0.095
LOM_FRONT = [(-1, 0), (-.9, -.022), (-.8, .004), (-.71, -.004), (-.56, .052), (-.47, .012), (-.4, .02), (-.29, -.05), (-.2, -.034), (-.1, -.052), (.03, .03), (.09, .022),
             (.2, .062), (.33, -.008), (.42, .004), (.5, -.05), (.64, -.034), (.74, .024), (.83, .006), (.92, .012), (1, 0)]
LOM_BACK = [(-1, 0), (-.86, .012), (-.74, -.026), (-.58, -.012), (-.47, .02), (-.33, .008), (-.2, -.036), (-.04, -.016), (.08, .026), (.2, .012), (.36, -.03), (.52, -.018),
            (.62, .02), (.8, -.008), (.9, .01), (1, 0)]
LOM_CRACKS = [(.24, [(-.03, .05), (.02, .05), (-.02, .045)]), (.24, [(-.03, .05), (-.05, .03)]), (.415, [(.02, .06), (-.02, .035)]),
              (.595, [(.02, .055), (-.025, .05), (.02, .06), (-.015, .03)]), (.595, [(.02, .055), (.05, .03), (.02, .04)]), (.83, [(-.015, .045), (.02, .04)])]
ITEMS = ['pomocnik-babicka-sova', 'pericko', 'pericka-hromadka', 'denni-balicek', 'darek-od-sovy', 'ikona-hnizdo', 'ikona-trznice', 'mudrlant-vejce', 'ikona-fotak']
# Ikony profilu tvora a okna Víc (docs/OBRAZKY.md oddíl 62, č. 1980–1993): vlastnosti a talent, dlaždice Víc, akce profilu; zdroje
# jsou čtvrtiny listů 2 × 2 z generátoru vyříznuté do 1024 × 1024 na pozadí listu, dál stejně jako předměty (256 × 256)
PROFILE_ICONS = ['moudrost', 'odvaha', 'hravost', 'pouto', 'talent', 'sklad', 'album', 'vyzdoba', 'partak-strazce', 'za-partaka', 'za-strazce',
                 'prestehovat', 'do-lesa', 'do-hnizda']
ITEMS += [f'ikona-{n}' for n in PROFILE_ICONS]
# Široké obrázky do scény (vlaječky, nepořádek): oříznuté na obsah, šířka WIDE_W px (ve scéně asi polovina šířky pozadí, na telefonu
# s hustotou 3 asi 600 px)
# Nepořádek (docs/OBRAZKY.md oddíl 94, nest-neporadek-ui.js): pás se čtyřmi kousky pro každou skupinu tvorů (neporadek-tvor-*) a pro
# každé místo (neporadek-misto-*); nový pás stačí uložit do zdrojů
MESS = sorted(os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(SRC, 'neporadek-*.png')))
WIDE = ['predmet-vlajecka', 'predmet-hvezdicky', 'predmet-listi'] + MESS
WIDE_W = 640
BACKGROUNDS = ['hnizdo-den', 'hnizdo-soumrak', 'hnizdo-noc', 'sovi-les', 'sovi-les-den', 'sovi-les-noc', 'hnizdo-strom-den', 'hnizdo-strom-soumrak', 'hnizdo-strom-noc',
               'krmitko-den', 'krmitko-soumrak', 'krmitko-noc',
               # Další hnízda ze stavby (docs/OBRAZKY.md oddíl 54, docs/SOVICKA.md oddíl 25): dutina staré lípy u potoka a skalní výklenek;
               # mech, resp. vnitřek hnízda je jako v dubu uprostřed šířky v 60 % výšky, takže se neořezávají
               'lipa-den', 'lipa-soumrak', 'lipa-noc', 'skala-den', 'skala-soumrak', 'skala-noc',
               # Zasněžený dub, lípa a skála (docs/obrazky/153-zasnezena-hnizda.md), stejná kompozice
               'zima-hnizdo-den', 'zima-hnizdo-soumrak', 'zima-hnizdo-noc', 'zima-lipa-den', 'zima-lipa-soumrak', 'zima-lipa-noc',
               'zima-skala-den', 'zima-skala-soumrak', 'zima-skala-noc',
               # Prázdné místo bez hnízda pro okno Stavba hnízda (docs/OBRAZKY.md oddíl 71), jen den; stejná kompozice jako lipa-den a skala-den
               'lipa-prazdna', 'skala-prazdna']
# Šest etap stavby hnízda pro každé místo (docs/OBRAZKY.md oddíl 71, nest-stavba-ui.js): průhledné obrázky v původní velikosti
# (lípa 455 × 280, skála 473 × 307), všech šest jednoho místa ve stejném rámečku, takže leží přesně na sobě. Kvalita se snižuje,
# dokud soubor nemá nejvýš STAGE_MAX bajtů.
BUILD_STAGES = [f'stavba-{site}-{n}' for site in ('lipa', 'skala') for n in range(1, 7)]
STAGE_MAX = 60_000
# Vánoční krmítko (docs/OBRAZKY.md oddíl 48): generátor nakreslil krmítko menší, než scéna potřebuje, proto se ze všech tří denních dob
# (soumrak a noc jsou úpravy denního, stejná kompozice) vyřízne stejný výřez 80 % × 80 % (přiblížení 1,25×, pořád víc než 1080 px
# zdroje na šířku): x, y, šířka, výška v podílu obrázku. Tvor stojí v 60 % výšky jako sova na mechu v hnízdě.
# Výřez krmítka: ptačí hnízdo na prkénku (č. 1433–1435) je uprostřed výřezu. Na čáře 60 % výšky (nohy tvora, object-position
# 50 % 60 %, pozadí y 1147) leží vnitřek hnízda asi 43 px pozadí pod horní hranou sena předního okraje (y 0,0956 = 260 px zdroje):
# vejce má schovaných asi 18–25 % výšky (podle velikosti obrazovky: tvor se řídí výškou scény, pozadí šířkou), tvor sedí v hnízdě.
CROPS = {name: (0.06, 0.0956, 0.8, 0.8) for name in ('krmitko-den', 'krmitko-soumrak', 'krmitko-noc')}
# Přední okraj hnízda v krmítku přes tvora (nest-ui.js krmitkoFrontHtml): vrstva krmitko-<doba>-predek.webp = výřez pozadí FRONT_BOX
# (x0, y0, x1, y1 v pixelech hotového pozadí 1080 × 1912), průhledná nad horní hranou sena přední části hnízda. Hrana je ručně
# odečtená z obrázku (FRONT_EDGE: lomená čára v pixelech zdroje 1536 × 2720, zleva doprava: vnější kraj levé stěny, vršek levé stěny,
# přední okraj otvoru po stébla a pírka, která na něm leží, vršek pravé stěny a vnější kraj), proložená hladkou křivkou a uprostřed
# otvoru doladěná podle světlého sena proti tmavé dutině (front_edge). Všechny tři denní doby mají stejnou kompozici, hrana se hledá
# na denním obrázku. Pod hranou vrstva kryje celé sloupce až do spodního kraje FRONT_BOX (pod hnízdem je prkénko a jablko, tvor tam
# nesahá). Okraj je vyhlazený (jemné vzorkování, asi 1 px), ne rozmazaný.
FRONT = ['krmitko-den', 'krmitko-soumrak', 'krmitko-noc']
FRONT_EDGE = [(473, 1498), (502, 1464), (542, 1453), (573, 1466), (601, 1479), (638, 1502), (661, 1512), (684, 1513), (715, 1510), (737, 1504),
              (760, 1498), (786, 1483), (809, 1486), (847, 1484), (885, 1475), (919, 1458), (945, 1453), (968, 1481)]
FRONT_BOX = (330, 1029, 776, 1223)
FRONT_SNAP = (440, 565)   # úsek hrany (x v pixelech pozadí), který se doladí podle obrázku: přední okraj otvoru před tmavou dutinou (vpravo je za okrajem osvětlené seno, tam jen ruční křivka)
# Speciální domovy tvorů (docs/OBRAZKY.md oddíl 87): vlastní scéna pro plazy, savce, bájné tvory a super vzácné a legendární ptáky.
# Zdroj branding/hnizdo/domovy/<domov>-<doba>.jpg (Gemini, 768 × 1376, soumrak a noc jsou úpravy denního obrázku se stejnou kompozicí)
# → icons/hnizdo/domov-<domov>-<doba>.webp: výřez DOMOV_CROPS (x, y, šířka, výška v pixelech zdroje, poměr 1080 : 1912, jinak
# DOMOV_CROP) uložený v DOMOV_SIZE. Víc bodů zdroj nemá, zvětšení na 1080 × 1912 (do 23. 12. 2026) jen přidávalo bajty. Hra počítá
# všechny polohy dál v pixelech pozadí 1080 × 1912 (y 1147 a podobně), velikost souboru nečte.
# Pelíšek je uprostřed šířky, nohy tvora v 60 % výšky (y 1147) stojí v něm.
# Výřezy u devíti domovů posouvají a mírně přibližují obraz, aby pelíšek seděl pod nohama a byl asi v polovině šířky.
DOMOVY = ['pravek', 'jezirko', 'prales', 'zidka', 'dvorek', 'louka', 'dilna', 'hrad', 'sopka', 'sluj', 'oaza', 'laguna', 'kra', 'utes',
          'nebesa', 'lotos', 'nora', 'ohen', 'stit', 'horska', 'savana', 'potok', 'kmen', 'haj', 'usvit', 'vcelin', 'jezero', 'paseka',
          'svatyne', 'tun', 'tundra', 'zeland', 'koruna', 'bazina', 'sad', 'vodopad', 'mauricius', 'hvezdnykruh', 'pahorek', 'duny', 'ctyrlistky', 'obsidian', 'skaly', 'tajne', 'tunka']   # tajne = Tajemné hnízdo, kde se zahřívají vejce s předem daným druhem (docs/OBRAZKY.md oddíl 109), scéna jako domov; tunka = Tajemná tůňka pro vodní vejce (oddíl 130)
DOMOV_TODS = ['den', 'soumrak', 'noc']
DOMOV_SRC = os.path.join(SRC, 'domovy')
DOMOV_CROP = (0, 8, 768, 1360)
DOMOV_SIZE = (768, 1360)   # hotové pozadí domova, poměr stran ostatních pozadí (1080 : 1912)
DOMOV_MAX = 240_000        # nejvýš tolik bajtů (hlídá tests/hnizdo-art.test.js)
DOMOV_CROPS = {'nebesa': (0, 0, 1530, 2720),   # stuhy uvázané na sloupu (31. 12. 2026), stejné místo hnízda jako dřív
               'louka': (0, 0, 1536, 2720),    # bez oblohy (31. 12. 2026), list na bod na stejném místě jako dřív
               'utes': (13.8, 0.3, 710.5, 1257.8), 'oaza': (12.0, 136.3, 700.1, 1239.4), 'hrad': (25.3, 0, 701.4, 1241.7),
               'laguna': (17.6, 61.0, 742.7, 1314.9), 'dilna': (15.9, 0.1, 734.2, 1299.9), 'stit': (0, 56.3, 700.1, 1239.4),
               'jezirko': (38.0, 71.5, 730.0, 1292.4), 'prales': (19.7, 86.0, 728.7, 1290.0), 'savana': (9.4, 49.1, 749.3, 1326.5),
               'kmen': (66.6, 0, 628.9, 1113.3), 'haj': (38.7, 150.0, 692.5, 1226.0), 'tajne': (49.0, 172.0, 680.0, 1203.9),
               'usvit': (70, 0, 647, 1145.4), 'vcelin': (34, 0, 710, 1257),
               'jezero': (71.5, 0, 668, 1182.6), 'paseka': (48, 90, 669, 1184.4), 'svatyne': (84.0, 190.0, 668.0, 1182.6),
               'tun': (52, 36.4, 716, 1267.6),
               # Zdroje 1168 × 2064 bodů (oddíl 129), výřez je v bodech zdroje
               'tundra': (82, 84, 1086, 1922.6), 'zeland': (71, 125, 1061, 1878.4),
               # Hnízdo ve větvích (oddíl 133): výřez shora, aby byla miska uprostřed šířky a její dno asi v 60 % výšky
               'koruna': (44, 0, 1080, 1912),
               # Bažina u platanu (oddíl 135): skoro celý obraz, střed pelíšku uprostřed šířky
               'bazina': (28, 0, 1140, 2018),
               # Tři nové domovy (oddíl 137): sad, vodopád a pobřežní les, střed pelíšku uprostřed šířky
               'sad': (28, 31, 1140, 2018), 'vodopad': (22, 46, 1140, 2018), 'mauricius': (44, 74, 1124, 1990),
               # Hvězdný kruh (oddíl 139): kamenný kruh s mechem, obraz upravený přes DOMOV_ROWS
               'hvezdnykruh': (53, 38, 1080, 1912),
               # Domovy Velkého Kejhala a Cheprera (oddíl 139): pahorek v pravodách a důlek mezi dunami, střed pelíšku uprostřed šířky
               'pahorek': (40, 126, 1080, 1912), 'duny': (80, 98, 1080, 1912),
               # Čtyřlístková louka (oddíl 143): věnec z jetele, střed pelíšku uprostřed šířky, sloupky s lampiony zůstanou
               'ctyrlistky': (12, 17, 1156, 2046),
               # Obsidiánová jeskyně (oddíl 144): celý obraz, oválný pelíšek z oblázků je široký skoro přes celou scénu
               'obsidian': (2, 0, 1166, 2061),
               # Vyhřáté skály (oddíl 145): pískový pelíšek v kruhu z oblázků, střed pelíšku uprostřed šířky
               'skaly': (14, 0, 1152, 2039.5),
               'tunka': (1, 0, 1166, 2064)}
# Domov s pelíškem moc nízko, nahoře s něčím, co má být vidět (podvodní zahrada: lekníny na hladině). Místo většího výřezu se obraz
# svisle plynule přeskládá: dvojice (řádek zdroje, nový řádek), mezi nimi hladká křivka. Volná voda se o šestinu stáhne, pelíšek se
# nezmění a oblázky pod ním se o osminu protáhnou. DOMOV_CROPS se počítá až z takhle upraveného obrazu.
DOMOV_ROWS = {'tun': [(0, 0), (190, 190), (800, 685), (1045, 930), (1376, 1304)],
              # Novozélandský les: strom nad norou stažený asi o sedminu, nora a pelíšek beze změny, les pod nimi o desetinu protažený
              'zeland': [(0, 0), (880, 760), (1540, 1420), (2064, 2004)],
              # Tajemná tůňka: tůňka stažená asi o pětinu (pohled z menší výšky), mlha nad ní a mech pod ní o to protažené
              # Bažina: pelíšek ve zdroji nízko, krajina nad ním stažená o 7 %, voda pod ním o to protažená
              'bazina': [(0, 0), (1075, 1000), (1478, 1403), (2064, 2064)],
              # Vodopád: skály nad ostrůvkem stažené o desetinu, voda pod ním protažená. Pobřežní les: totéž o čtyři setiny
              'vodopad': [(0, 0), (1345, 1195), (1650, 1500), (2064, 2064)],
              'mauricius': [(0, 0), (1130, 1085), (1530, 1485), (2064, 2064)],
              # Hvězdný kruh: pelíšek ve zdroji nízko, volná obloha nad kameny stažená o čtvrtinu, kruh o desetinu, tráva pod ním protažená
              'hvezdnykruh': [(0, 0), (780, 575), (1300, 1070), (1524, 1274), (1620, 1368), (2064, 1950)],
              # Duny: důlek stažený asi o pětinu (pohled z menší výšky jako u ostatních domovů), krajina nad ním a písek pod ním o to protažené
              'duny': [(0, 0), (990, 1040), (1400, 1360), (2064, 2064)],
              # Obsidiánová jeskyně: pelíšek ve zdroji nízko a hluboký, klenba nad ním stažená o osminu, pelíšek o šestinu, zem pod ním protažená
              # Vyhřáté skály: krajina nad pelíškem stažená o dvacetinu, písek pod ním protažený
              'skaly': [(0, 0), (1020, 965), (1390, 1318), (1520, 1445), (2064, 2064)],
              'obsidian': [(0, 0), (1120, 985), (1560, 1345), (1700, 1500), (2064, 2064)],
              'tunka': [(0, 0), (480, 570), (850, 940), (1640, 1580), (2064, 2064)]}
# Pelíšek, který Gemini nakreslil moc široký a nízko (háj, věnec z listí): domov_bed() ho i se dnem zmenší a posune ještě ve zdroji
# (768 × 1376), uvolněnou zem doplní stejnou zemí. outline = obrys pelíšku i s konci listů, ground = kousek čisté země na doplnění
# (x0, y0, x1, y1), scale = zmenšení, at = střed pelíšku ve zdroji a kam přijde.
DOMOV_BED = {'haj': {'scale': 0.8, 'at': ((385, 930), (385, 893)), 'ground': (262, 872, 512, 940),
                     'outline': [(36, 955), (28, 925), (45, 885), (92, 850), (118, 838), (190, 812), (265, 803), (330, 795), (420, 790), (520, 795), (570, 805),
                                 (640, 828), (700, 862), (742, 905), (744, 950), (712, 985), (688, 1012), (640, 1030), (560, 1052), (480, 1064), (395, 1088),
                                 (345, 1078), (250, 1062), (130, 1030), (92, 1008), (66, 985)]}}
# Přední vrstva domova domov-<domov>-<doba>-predek.webp (jako u krmítka): výřez scény domov_box() (x0, y0, x1, y1 v pixelech
# pozadí 1080 × 1912), průhledný nad hranou. Hrana DOMOV_EDGE je ručně odečtená lomená čára v pixelech pozadí zleva doprava (první
# a poslední bod je vnější kraj pelíšku dole, mezi nimi vršek předního okraje pelíšku, po bocích stoupá k bočním okrajům), proložená
# monotónní kubickou křivkou; první číslo je šířka přechodu v px. U pelíšků s okrajem (seno, větvičky, kapradí, vřes, tráva, listí,
# mech, kameny, stužky, písek, mince) vede hrana po vršku předního okraje a tvor je usazený níž (nest-domovy-ui.js BED_PX), takže stojí
# uprostřed pelíšku a okraj mu kryje prsty asi 5–15 px nad nohama jako mech v dubu; měkký přechod (u vláknitých 8–10 px). Mechová
# větev má hranu těsně nad nohama bez usazení. Lotos má ostrou hranu po okraji dvou předních okvětních lístků (naga sedí v květu),
# horská louka po vršcích květů věnce. Rovné plochy (list lopuchu, leknín, kra, polštář) mají hranu až pod stínem tvora, na skutečném
# předním kraji plochy (ohyb listu, kraj leknínu, šev polštáře; kra v závěji asi 80 px pod nohama): hrana uprostřed souvislé plochy
# by stín pod nohama usekla rovnou čarou (přání hráče 21. 12. 2026, beruška na louce). Zídka má hranu po předním kraji horní desky
# a tvor stojí na desce (nest-domovy-ui.js BED_Y). Pod hranou vrstva kryje celé sloupce až do spodního kraje (DOMOV_BOTTOM, jinak
# 1260 px nebo nejnižší bod hrany: aspoň 100 px pod nohama usazeného tvora, spodní kraj rámečku tvora ve fázi 5, tvor s ocasem pod
# nohama sedí až o 0,2 rámečku níž).
DOMOV_EDGE = {
    'pravek': (8, [(190, 1300), (215, 1225), (260, 1168), (320, 1155), (350, 1170), (380, 1180), (420, 1184), (450, 1197), (490, 1222), (540, 1230),
               (580, 1227), (620, 1221), (660, 1214), (700, 1203), (740, 1192), (790, 1180), (840, 1170), (885, 1225), (900, 1300)]),
    'jezirko': (1, [(300, 1230), (306, 1182), (330, 1173), (380, 1172), (410, 1178), (440, 1205), (480, 1222), (540, 1233), (620, 1237), (700, 1231),
                (770, 1216), (825, 1196), (850, 1172), (862, 1230)]),
    'prales': (10, [(250, 1230), (275, 1165), (340, 1142), (540, 1140), (740, 1142), (805, 1165), (830, 1230)]),
    'zidka': (1, [(250, 1150), (278, 1078), (330, 1068), (400, 1068), (460, 1069), (500, 1066), (547, 1057), (600, 1049), (650, 1035), (700, 1025),
              (750, 1019), (800, 1021), (850, 1038), (895, 1045), (940, 1110)]),
    'dvorek': (10, [(250, 1270), (262, 1185), (300, 1150), (340, 1165), (380, 1175), (430, 1180), (480, 1185), (540, 1187), (600, 1185), (650, 1180),
               (700, 1168), (740, 1152), (770, 1150), (788, 1175), (795, 1270)]),
    'louka': (1, [(160, 1300), (190, 1258), (260, 1246), (540, 1245), (820, 1245), (900, 1252), (960, 1300)]),
    'dilna': (4, [(250, 1240), (262, 1176), (300, 1164), (350, 1177), (430, 1199), (490, 1215), (546, 1224), (600, 1222), (651, 1214), (700, 1203),
              (756, 1187), (790, 1173), (812, 1167), (826, 1192), (832, 1240)]),
    'hrad': (6, [(285, 1260), (290, 1180), (330, 1148), (400, 1141), (460, 1145), (540, 1147), (600, 1149), (650, 1145), (710, 1136), (760, 1122),
               (790, 1142), (800, 1230)]),
    'sopka': (5, [(300, 1250), (316, 1180), (340, 1150), (380, 1160), (420, 1165), (460, 1176), (485, 1196), (510, 1192), (540, 1190), (575, 1195),
               (600, 1186), (630, 1168), (670, 1160), (710, 1155), (745, 1150), (764, 1175), (780, 1250)]),
    'sluj': (6, [(240, 1260), (290, 1185), (380, 1165), (460, 1168), (540, 1172), (620, 1170), (700, 1168), (790, 1178), (845, 1250)]),
    'oaza': (8, [(210, 1240), (230, 1200), (280, 1185), (350, 1205), (420, 1228), (480, 1240), (540, 1238), (610, 1228), (680, 1210), (740, 1185),
               (800, 1160), (850, 1160), (870, 1200), (880, 1240)]),
    'laguna': (8, [(180, 1240), (230, 1180), (300, 1175), (360, 1195), (420, 1225), (480, 1238), (540, 1240), (600, 1236), (660, 1225), (720, 1205),
               (780, 1190), (830, 1180), (858, 1200), (865, 1240)]),
    'kra': (8, [(180, 1260), (230, 1236), (330, 1227), (540, 1225), (800, 1227), (860, 1236), (900, 1260)]),
    'utes': (10, [(290, 1220), (310, 1135), (360, 1112), (400, 1135), (450, 1143), (540, 1145), (660, 1145), (710, 1132), (750, 1112), (790, 1122),
               (810, 1220)]),
    'nebesa': (6, [(160, 1330), (185, 1225), (240, 1165), (290, 1150), (330, 1185), (370, 1205), (420, 1213), (480, 1214), (540, 1218), (600, 1219),
               (650, 1214), (700, 1200), (750, 1178), (800, 1155), (860, 1162), (915, 1225), (940, 1330)]),
    'lotos': (1.5, [(345, 1150), (355, 1105), (372, 1092), (420, 1087), (480, 1090), (528, 1098), (546, 1114), (562, 1100), (620, 1092), (690, 1081), (735, 1086), (752, 1110), (760, 1150)]),
    'nora': (10, [(170, 1300), (190, 1205), (240, 1140), (300, 1160), (360, 1178), (420, 1186), (480, 1190), (540, 1192), (600, 1190), (660, 1186),
               (720, 1178), (780, 1162), (840, 1140), (900, 1205), (910, 1300)]),
    'ohen': (10, [(200, 1330), (215, 1225), (260, 1155), (330, 1140), (540, 1135), (750, 1140), (850, 1155), (895, 1225), (905, 1330)]),
    'stit': (10, [(210, 1330), (230, 1205), (290, 1152), (335, 1165), (370, 1178), (410, 1186), (470, 1190), (540, 1190), (610, 1188), (650, 1180),
               (685, 1165), (720, 1155), (760, 1150), (800, 1155), (860, 1205), (875, 1330)]),
    'horska': (3, [(150, 1300), (178, 1190), (205, 1110), (225, 1082), (255, 1080), (268, 1098), (300, 1112), (340, 1110), (372, 1090), (395, 1080), (418, 1088), (440, 1105),
               (470, 1108), (500, 1103), (530, 1098), (560, 1102), (590, 1098), (622, 1080), (650, 1076), (685, 1072), (720, 1068), (750, 1074), (790, 1084), (830, 1098),
               (865, 1100), (905, 1150), (935, 1220), (950, 1300)]),
    'savana': (10, [(280, 1265), (292, 1185), (330, 1155), (380, 1158), (420, 1166), (480, 1175), (540, 1180), (600, 1180), (650, 1176), (700, 1166),
               (750, 1158), (798, 1185), (810, 1265)]),
    'potok': (8, [(330, 1255), (350, 1175), (385, 1148), (420, 1158), (470, 1163), (540, 1170), (600, 1173), (650, 1172), (690, 1160), (730, 1150),
               (770, 1150), (800, 1160), (850, 1255)]),
    'kmen': (2, [(183, 1300), (184, 1180), (195, 1162), (220, 1178), (250, 1191), (300, 1205), (350, 1213), (400, 1220), (450, 1224), (500, 1226),
               (550, 1222), (600, 1205), (650, 1199), (700, 1195), (750, 1188), (800, 1177), (850, 1160), (878, 1140), (892, 1180), (895, 1300)]),
    'haj': (8, [(130, 1350), (150, 1240), (200, 1212), (250, 1196), (290, 1200), (330, 1211), (380, 1224), (430, 1234), (480, 1239), (520, 1245), (560, 1240),
               (600, 1238), (640, 1232), (680, 1224), (720, 1221), (760, 1214), (800, 1203), (830, 1197), (880, 1210), (925, 1242), (945, 1350)]),
    'usvit': (10, [(160, 1350), (175, 1210), (215, 1140), (270, 1118), (315, 1150), (350, 1185), (400, 1203), (450, 1207), (500, 1219), (540, 1223), (590, 1213),
               (640, 1206), (700, 1190), (750, 1168), (795, 1140), (840, 1130), (890, 1150), (930, 1210), (945, 1350)]),
    'vcelin': (10, [(285, 1330), (290, 1220), (305, 1160), (330, 1140), (360, 1158), (400, 1180), (450, 1192), (500, 1199), (540, 1201), (580, 1199), (620, 1190),
               (660, 1178), (700, 1162), (745, 1140), (780, 1150), (800, 1210), (810, 1330)]),
    # Jezero dělá od 26. 12. 2026 scripts/hnizdo-tunka.py (skalní tůňka, průsvitná hladina přes tvora), tady je jen čára ponoru
    'jezero': (9, [(190, 1150), (540, 1150), (935, 1150)]),
    # Podvodní zahrada: pískové lůžko v kruhu z oblázků. Hrana vede po obrysu kamínků přední řady (po bocích jen po těch, které leží
    # před tvorem, zadní strana kruhu ho nekryje), ostrá jako kámen
    'tun': (2, [(238, 1350), (240, 1212), (246, 1198), (262, 1190), (284, 1193), (300, 1200), (311, 1207), (330, 1209), (347, 1214), (358, 1223),
               (365, 1212), (376, 1203), (395, 1199), (412, 1203), (422, 1213), (427, 1225), (440, 1219), (462, 1214), (485, 1218), (499, 1227), (507, 1239),
               (520, 1239), (533, 1243), (540, 1247), (548, 1240), (556, 1234), (570, 1229), (585, 1227), (600, 1230), (611, 1235), (617, 1237), (626, 1228), (640, 1222),
               (655, 1221), (672, 1223), (678, 1208), (690, 1198), (710, 1194), (729, 1197), (740, 1206), (746, 1218), (757, 1216), (772, 1215), (788, 1220),
               (795, 1210), (807, 1205), (827, 1203), (848, 1209), (859, 1219), (864, 1238), (866, 1350)]),
    'paseka': (3, [(225, 1350), (240, 1200), (262, 1160), (300, 1195), (340, 1225), (370, 1200), (400, 1185), (430, 1205), (455, 1235), (480, 1232),
               (500, 1218), (525, 1232), (550, 1246), (575, 1232), (600, 1216), (630, 1228), (660, 1232), (690, 1222), (730, 1205), (760, 1180),
               (800, 1150), (835, 1130), (860, 1180), (870, 1350)]),
    'svatyne': (10, [(168, 1350), (184, 1238), (231, 1155), (294, 1170), (351, 1200), (419, 1223), (488, 1235), (556, 1238), (624, 1231), (692, 1216),
                (760, 1193), (828, 1165), (891, 1155), (943, 1228), (960, 1350)]),
    # Severská tundra: mělký holý důlek na kopečku. Hrana vede po vnitřním kraji mechového okraje, tvor stojí na hlíně v důlku
    'tundra': (8, [(198, 1350), (205, 1097), (235, 1122), (262, 1142), (290, 1159), (330, 1174), (370, 1188), (400, 1194), (450, 1198), (500, 1200),
                  (540, 1200), (580, 1199), (610, 1195), (650, 1189), (690, 1185), (730, 1179), (755, 1169), (785, 1159), (805, 1148), (830, 1136),
                  (850, 1117), (870, 1096), (878, 1350)]),
    # Novozélandský les: rovná vrstva listí v kruhu z mechu a kapradí, hrana po mechovém okraji vpředu
    'zeland': (6, [(188, 1350), (196, 1140), (225, 1155), (250, 1172), (272, 1190), (300, 1200), (320, 1215), (345, 1219), (360, 1215), (378, 1218),
                  (395, 1229), (420, 1235), (450, 1239), (480, 1246), (510, 1245), (540, 1247), (570, 1245), (600, 1243), (625, 1242), (650, 1239),
                  (680, 1234), (705, 1229), (725, 1224), (740, 1219), (760, 1207), (780, 1200), (800, 1196), (830, 1187), (850, 1173), (870, 1164),
                  (890, 1150), (900, 1132), (908, 1350)]),
    # Hnízdo ve větvích: hluboká miska z větviček, hrana vede po vnitřním kraji předního okraje, kde končí suchá tráva
    'koruna': (10, [(196, 1350), (206, 1085), (232, 1120), (268, 1150), (305, 1172), (345, 1190), (390, 1203), (440, 1212), (500, 1218), (560, 1219),
                  (620, 1216), (680, 1207), (730, 1192), (775, 1174), (815, 1152), (850, 1124), (878, 1088), (888, 1350)]),
    # Bažina u platanu: rovný mech v rákosovém věnci, hrana vede po vnitřním kraji předního věnce
    'bazina': (8, [(110, 1350), (122, 1148), (180, 1140), (235, 1154), (270, 1179), (300, 1197), (330, 1212), (360, 1219), (400, 1227), (440, 1231), (480, 1236), (540, 1237), (600, 1234), (650, 1227), (690, 1219), (720, 1212), (760, 1204), (790, 1194), (820, 1181), (850, 1164), (872, 1144), (920, 1134), (965, 1148), (975, 1350)]),
    # Sad: tráva v proutěném věnci. Vodopád: mech v kruhu z oblázků. Pobřežní les: suchá tráva v palmovém pletenci
    'sad': (8, [(138, 1350), (150, 1160), (185, 1180), (230, 1195), (280, 1207), (330, 1217), (400, 1226), (470, 1231), (550, 1233), (630, 1229), (700, 1222), (760, 1210), (810, 1198), (860, 1184), (900, 1168), (930, 1350)]),
    'vodopad': (6, [(198, 1350), (212, 1172), (240, 1198), (270, 1213), (300, 1221), (340, 1225), (380, 1235), (440, 1240), (500, 1241), (560, 1241), (620, 1235), (690, 1227), (760, 1215), (820, 1200), (870, 1177), (885, 1350)]),
    'mauricius': (8, [(138, 1350), (150, 1162), (180, 1190), (230, 1215), (300, 1232), (380, 1242), (460, 1247), (550, 1247), (640, 1240), (720, 1228), (780, 1212), (830, 1195), (870, 1178), (910, 1155), (930, 1350)]),
    # Hvězdný kruh: mech v kruhu z velkých kamenů, ostrá hrana po vršcích kamenů přední řady
    'hvezdnykruh': (2, [(133, 1350), (138, 1190), (150, 1171), (170, 1166), (190, 1172), (210, 1184), (232, 1198), (245, 1201), (290, 1213), (320, 1223), (345, 1229), (380, 1232), (420, 1240), (440, 1249), (448, 1254), (458, 1251), (475, 1247), (510, 1244), (560, 1243), (615, 1244), (635, 1248), (645, 1253), (655, 1250), (690, 1238), (740, 1227), (780, 1221), (797, 1221), (815, 1212), (840, 1200), (870, 1189), (900, 1183), (918, 1184), (930, 1196), (938, 1350)]),
    # Vyhřáté skály: hrana vede po stéblech na vnitřní straně přední řady oblázků
    'skaly': (8, [(60, 1350), (72, 1130), (100, 1142), (150, 1158), (200, 1170), (250, 1181), (300, 1192), (350, 1202), (400, 1207), (450, 1210), (540, 1212), (600, 1210),
                  (650, 1205), (700, 1197), (750, 1187), (800, 1176), (850, 1163), (900, 1148), (950, 1132), (1000, 1112), (1020, 1100), (1030, 1350)]),
    # Obsidiánová jeskyně: hrana vede po horním kraji oblázků přední řady
    'obsidian': (6, [(96, 1350), (104, 1098), (125, 1116), (150, 1138), (200, 1163), (250, 1180), (300, 1192), (350, 1200), (400, 1207), (450, 1211), (500, 1213), (540, 1213), (600, 1211),
                     (650, 1206), (700, 1200), (750, 1192), (800, 1180), (850, 1166), (900, 1148), (950, 1120), (980, 1095), (988, 1350)]),
    'duny': (8, [(140, 1350), (148, 1160), (165, 1158), (200, 1172), (250, 1192), (300, 1212), (350, 1225), (400, 1233), (450, 1238), (500, 1241), (560, 1242), (620, 1240), (680, 1233), (740, 1222), (780, 1212), (820, 1200), (850, 1188), (880, 1172), (905, 1160), (915, 1350)]),
    'pahorek': (8, [(168, 1350), (174, 1215), (190, 1190), (215, 1198), (250, 1212), (300, 1228), (350, 1236), (400, 1241), (450, 1245), (500, 1247), (550, 1247), (600, 1247), (650, 1245), (700, 1240), (750, 1230), (800, 1214), (840, 1194), (870, 1176), (892, 1170), (904, 1190), (910, 1350)]),
    'ctyrlistky': (8, [(195, 1350), (208, 1180), (225, 1160), (255, 1162), (290, 1178), (330, 1203), (370, 1228), (420, 1247), (500, 1247), (600, 1247), (660, 1246), (710, 1236), (760, 1216), (800, 1196), (840, 1178), (870, 1168), (890, 1182), (905, 1350)]),
    'tajne': (8, [(160, 1350), (172, 1205), (205, 1153), (250, 1152), (290, 1168), (308, 1184), (350, 1188), (385, 1200), (415, 1213), (450, 1221),
               (490, 1215), (540, 1212), (600, 1216), (650, 1219), (680, 1206), (720, 1194), (748, 1189), (766, 1169), (800, 1159), (850, 1151), (890, 1190), (905, 1350)]),
    # Tajemná tůňka: přední vodní tráva kolem důlku s oblázky kryje spodek vejce, nad ní průsvitná hladina (DOMOV_WATER)
    'tunka': (14, [(290, 1300), (320, 1150), (360, 1165), (400, 1187), (450, 1200), (500, 1206), (548, 1207), (600, 1206), (650, 1200), (700, 1187),
                  (740, 1165), (780, 1150), (810, 1300)]),
}
# Průsvitná hladina přes spodek vejce: čára ponoru, měkkost, krytí u hladiny a v hloubce, hloubka plného krytí a měkké boky (px pozadí)
DOMOV_WATER = {'tunka': (1125, 12, 0.35, 0.62, 60, 40)}
# Zvlnění hrany u vláknitých a sypkých pelíšků (seno, větvičky, mech, tráva, vřes, mince, písek, sníh): amplituda v px, ať tvor
# nemá nohy useknuté rovnou čarou (součet tří sinusovek s pevnou fází podle názvu domova)
DOMOV_WOBBLE = {'pravek': 3, 'prales': 3, 'dvorek': 3, 'hrad': 2, 'sopka': 2, 'sluj': 3, 'oaza': 2, 'laguna': 2, 'kra': 2, 'utes': 3, 'nora': 3,
                'ohen': 3, 'stit': 3, 'savana': 3, 'potok': 3, 'haj': 3, 'tajne': 3, 'usvit': 3, 'vcelin': 3, 'jezero': 3, 'svatyne': 3, 'tundra': 3, 'zeland': 2, 'koruna': 4, 'bazina': 3, 'sad': 3, 'vodopad': 2, 'mauricius': 3, 'ctyrlistky': 4, 'skaly': 4}
DOMOV_BOTTOM = {'pravek': 1330, 'dvorek': 1295, 'sopka': 1300, 'sluj': 1280, 'oaza': 1350, 'laguna': 1350, 'utes': 1270, 'ohen': 1330, 'savana': 1290,
                'potok': 1280, 'haj': 1350, 'tajne': 1350, 'usvit': 1350, 'vcelin': 1330, 'jezero': 1350, 'paseka': 1350, 'svatyne': 1350, 'tun': 1350, 'tundra': 1350, 'zeland': 1350, 'koruna': 1350, 'bazina': 1350, 'sad': 1350, 'vodopad': 1350, 'mauricius': 1350, 'hvezdnykruh': 1350, 'pahorek': 1350, 'duny': 1350, 'ctyrlistky': 1350, 'obsidian': 1350, 'skaly': 1350, 'tunka': 1300}   # spodní kraj vrstvy (px pozadí), jinak 1260 nebo nejnižší bod hrany
PANORAMAS = ['cesta-do-lesa', 'cesta-do-lesa-den', 'cesta-do-lesa-noc']
# Okolí voliéry Sovího lesa (dokreslené do stran, nahoru i dolů): původní obrázek na EXT_AT, zakrytý prostředek EXT_HOLE (x0, y0, x1, y1)
EXTENDED = ['sovi-les-siroky', 'sovi-les-siroky-den', 'sovi-les-siroky-noc']
EXT_SIZE = 2160
EXT_AT = (540, 124)
EXT_HOLE = (560, 256, 1600, 1904)
EXT_MAX = 340_000
# Popředí přechodu hnízdo ↔ les: kmen těsně před kamerou (průhledné okolí), rozmazaný jako mimo zaostření a ztmavený
FOREGROUNDS = ['prechod-kmen']
# Textury panelů a tlačítek (bezešvé dlaždice) a malé ozdoby (src/input.css .hn-*): název → strana dlaždice v px
TEXTURES = {'textura-pergamen': 512, 'textura-drevo': 512, 'textura-mech': 256}
TEX_Q = 74
DECOR = ['ozdoba-vetvicka', 'ozdoba-list']
DECOR_SIZE = 192
SIZE = 512        # sovy, vejce, praskliny, skořápky
ITEM_SIZE = 256   # předměty a ikony
BG_W = 1080
BG_MAX = 250_000
PANO_W = 1800
PANO_MAX = 300_000
SCENE_REACH = 19   # kam nejdál od průhledného okolí sahá krémový okraj (zdroj 1024)
# Tenký obrys (jednorožec ve fázi 4, asi 5 px, achátové vejce asi 6 px): výplň s plným dosahem ho drobnou mezerou u kopyt obešla a obrys zmizel
# Křídla cetie ve fázi 2 mají krémový okraj samolepky dvojnásobně široký
SCENE_REACH_OF = {
                  # Žluva, špaček a střízlík: šířka krémového okraje se liší podle fáze (oddíl 158)
                  **{f'hnizdo-{n}{k}': v for n, v in {'zluva-1': 26, 'zluva-2': 28, 'spacek-1': 23, 'spacek-2': 26, 'strizlik-1': 34, 'strizlik-2': 34, 'strizlik-3': 30, 'strizlik-4': 34, 'strizlik-5': 28,
                                                       **{f'{n}-{i}': 15 for n in ('kane', 'orel', 'leguan') for i in range(1, 6)}}.items() for k in ('', '-kridla')},
                  'hnizdo-jednorozec-4': 14, 'hnizdo-cetie-2-kridla': 36, 'vejce-achatove': 14,
                  'hnizdo-koi-1': 13, 'hnizdo-koi-2': 13, 'hnizdo-koi-3': 13, 'hnizdo-koi-4': 15, 'hnizdo-koi-5': 13,
                  'hnizdo-ohnivak-1': 30, 'hnizdo-ohnivak-2': 30, 'hnizdo-ohnivak-2-kridla': 30,
                  # Pchan-ku a brouk ve fázích 1 až 4 mají okraj samolepky o polovinu širší (oddíl 139)
                  **{f'hnizdo-{n}': 30 for n in ('pchanku-1', 'pchanku-2', 'pchanku-3', 'pchanku-4', 'cheprer-1', 'cheprer-2', 'cheprer-3', 'cheprer-4', 'cheprer-4-kridla')},
                  'hnizdo-dudek-2': 12, 'hnizdo-dudek-2-kridla': 12,
                  'hnizdo-modrinka-1': 12, 'hnizdo-modrinka-2': 12, 'hnizdo-modrinka-3': 12, 'hnizdo-modrinka-4': 12, 'hnizdo-modrinka-5': 12,
                  'hnizdo-modrinka-2-kridla': 12, 'hnizdo-modrinka-3-kridla': 12, 'hnizdo-modrinka-4-kridla': 12, 'hnizdo-modrinka-5-kridla': 12}
SCENE_INSET = 2.5   # o kolik pixelů zdroje (1024) se maska scény zúží od vnějšího kraje tmavého obrysu (obrys má asi 9 px)
# Druhy s hustými dlouhými bodlinami (krtník ve fázi 4 a 5, docs/OBRAZKY.md oddíl 73): krémový okraj samolepky vyplní mezery mezi
# bodlinami hlouběji než SCENE_REACH od průhledného okolí a ve scéně by mezi trny zůstaly krémové zbytky. U nich se k okolí přidá
# i všechno krémové, co s okolím souvisí přes krémové pixely (do těla se tak nedostane: tělo od okraje dělí tmavý obrys)
# Kokatrice: vějíř zvednutého křídla ve fázi 5 má mezi špičkami per krémové zátoky hlubší než SCENE_REACH.
# Wyverna a amfisbaina (21. 12. 2026): krémové zálivy mezi zvednutým křídlem a krkem a mezi bříškem a nohama jsou hlubší.
# Bezobratlí (22. 12. 2026): krémové klíny mezi tenkýma nohama, mezi tykadly a pod bříškem. Goliáš jen ve fázích 2–4: ve fázi 5
# by výplň prošla bílými pruhy štítu (stejná barva jako okraj samolepky) a vyřízla je.
SCENE_CREAM_FLOOD = ('krtnik', 'tukan', 'plamenak', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna',
                     'papuchalk', 'kivi', 'pav', 'husa', 'labut', 'pelikan', 'ara', 'kokatrice', 'wyverna', 'amfisbaena',
                     'vazka', 'svetluska', 'tarantule', 'rohac', 'snek', 'rumenice', 'tesarik', 'golias-2', 'golias-3', 'golias-4',
                     'cervenka', 'stehlik', 'sojka', 'strakapoud', 'straka', 'holub', 'brhlik', 'postolka',  # běžní ptáci (22. 12. 2026): mezery u nohou a pod ocasem
                     'uzovka', 'varan', 'jezura',  # smyčky hada, mezera mezi nohama a ocasem varana, bodliny ježury (22. 12. 2026)
                     'kralici', 'virginsky', 'brylaty', 'americky',  # krémové mezery mezi nohama a pod ocasem čtyř nových sov (22. 12. 2026)
                     'havran', 'krkavec', 'kareta', 'chobotnice',  # 4 realističtí tvorové (24. 12. 2026)
                     'garuda', 'aruna', 'cikavac',  # bájní ptáci (25. 12. 2026)
                     'alkoun', 'tlustozoby', 'kvesal', 'mandelik', 'mandarinka', 'drozd', 'cetie', 'emu', 'tinama', 'sokol', 'kulik', 'vlhovec', 'penkava',  # 8 ptáků s pestrými vejci (25. 12. 2026) a pěnkava
                     'konik', 'mlok', 'yatagarasu', 'strasna', 'dvoubarva', 'barvirska', 'trojbarva', 'rohatka', 'rosnicka',  # 8 nových tvorů (27. 12. 2026), rosnička (1. 1. 2027)
                     'stegosaurus', 'brachiosaurus', 'archaeopteryx', 'krevetka',  # docs/obrazky/126-ryba-kreveta-dinosauri.md, ověřit na prvních obrázcích
                     'dudek', 'vlha',  # ptáci z ČR (29. 12. 2026)
                     'hydra',  # krémové klíny mezi krky (29. 12. 2026)
                     'gekon', 'agama',  # mezi nohama, u ocasu a mezi trny (30. 12. 2026, docs/obrazky/145-gekon-agama.md)
                     'dodo', 'bennu')  # chocholka z proužků, nohy a prsty (29. 12. 2026)
# Bazilišek tu není: smetanové břicho má barvu blízkou okraji samolepky, mezery řeší hnizdo-mezery.py.
# Lochneska a jednorožec tu nejsou: výplň by prošla slonovinovým rohem, kopyty a bílou srstí (barva okraje samolepky), mezery
# mezi nohama, u ploutví a v oblouku ocasu řeší scripts/hnizdo-mezery.py. Triceratops (slonovinové rohy) a kapr koi (bílé tělo)
# tu nejsou ze stejného důvodu
# Výjimky (26. 12. 2026): světlá hruď a podšívka vzdáleného křídla mají barvu okraje samolepky a výplň do nich mezerou v obrysu protekla
# (cetie ve fázi 2 měla ve scéně díru v hrudi). Mezery u nohou těchto snímků řeší scripts/hnizdo-mezery.py
SCENE_FLOOD_OFF = ('hnizdo-bennu-3-kridla', 'hnizdo-cetie-2', 'hnizdo-cetie-2-kridla', 'hnizdo-alkoun-2-kridla', 'hnizdo-alkoun-4-kridla', 'hnizdo-sokol-2-kridla', 'hnizdo-dudek-2', 'hnizdo-dudek-2-kridla')
cream_flood = lambda name: name not in SCENE_FLOOD_OFF and any(f'-{sp}-' in f'{name}-' for sp in SCENE_CREAM_FLOOD)
EGG_RIM = 12        # vejce a skořápky mají kreslený obrys asi dvakrát silnější než sovy (asi 20 px zdroje): ve scéně se ztenčí na tolik
# Vejce s krémovým okrajem samolepky širším než SCENE_REACH: výplň krémovou plochou až k obrysu, jinak kolem obrysu zbyl světlý proužek
EGG_CREAM = {'vejce-prirodni-uzovka', 'vejce-vodni', 'vejce-ricni', 'vejce-prirodni-koi'}
# Skutečná tloušťka obrysu (px zdroje) u super vajec: měření počítá k obrysu i tmavé čáry a plochy motivu a scéna by pak uřízla celý obrys
EGG_LINE = {'vejce-bodlinkove': 16, 'vejce-ricni': 13, 'vejce-supinate': 17, 'vejce-ohnive': 17, 'vejce-kovove': 16,
            'vejce-otisky': 17, 'vejce-nebeske': 17, 'vejce-balvanove': 16, 'vejce-vanocni': 14, 'vejce-velikonocni': 17,
            'vejce-halloweenske': 16, 'vejce-novorocni': 16, 'vejce-perite': 14, 'vejce-dvojhlave': 11, 'vejce-ledove': 14,
            'vejce-zkamenele': 15, 'vejce-nefritove': 21, 'vejce-erbovni': 13, 'vejce-magmaticke': 16, 'vejce-prirodni-emu': 14,
            'vejce-ametystove': 12, 'vejce-achatove': 6}
# Prskavka dospělé želvičky (docs/OBRAZKY.md oddíl 51, docs/SOVICKA.md oddíl 21): statické paprsky a jiskry se ze zdroje (tělo,
# výrazy, pootevřené oko, masky scény; barevné varianty z hotových obrázků v scripts/hnizdo-barvy.py) odstraní, zůstane tyčinka
# a malá teplá záře na hrotu; jiskry animuje hra (nest.js SPARKLER, nest-ui.js). Souřadnice v pixelech zdroje 1024²:
# center, r = kruh, ve kterém jiskry jsou; edge = vnější kraj krémového okraje hlavy (lomená čára zhora dolů, vlevo od ní se nic
# nemění); tip, hand = hrot a spodek tyčinky, stick = polovina šířky tyčinky s tmavým obrysem; rim, rim_from = do jaké vzdálenosti
# od osy a od kolika px pod hrotem patří k tyčince krémový okraj; glow, glow_r = střed a poloměr záře.
SPARKLERS = {
    'hnizdo-zelvicka-5': {'center': (845, 358), 'r': 125, 'tip': (837, 374), 'hand': (762, 640), 'stick': 13, 'rim': 30, 'rim_from': 28,
                          'glow': (840, 366), 'glow_r': 15,
                          'edge': [(735, 225), (743, 240), (760, 257), (773, 273), (785, 300), (792, 330), (793, 360), (791, 387), (785, 413),
                                   (777, 433), (770, 447), (755, 470), (740, 490)]},
}
LINE = 0.90       # spodní kraj samolepky (krémového okraje) v podílu výšky; nohy sov a spodek vajec jsou asi v 88 %
# Jiskry kolem předmětu mimo krémový okraj by na světlém pozadí nechaly tmavé lemy: vně okraje zmizí vše (topic-icons.py STICKER)
icons.STICKER |= {'pericko', 'darek-od-sovy', 'denni-balicek', 'ikona-trznice', 'predmet-zlaty-pamlsek', 'predmet-boruvky', 'predmet-koprivy', 'predmet-krevetky', 'predmet-orisky',
                 'predmet-kukurice', 'predmet-mrkev', 'predmet-rasy', 'predmet-maliny', 'predmet-kastany', 'predmet-mak'}
# Oddíl 52: plamínek u špičky papričky a záře s jiskrami kolem otazníku nad knihou nemají krémový okraj (na světlém pozadí by zůstal
# tmavý lem); písková koupel a koště ne (zrnka a stébla mimo okraj jsou malá a čistá, režim STICKER by ubral i samostatná stébla)
icons.STICKER |= {'predmet-papricka', 'predmet-otazka'}
# Oddíl 62: zlatá tlapka Talentu má kolem krémového okraje měkkou záři (na pergamenu by zůstal tmavý lem)
icons.STICKER |= {'ikona-talent'}


def items():
    return sorted(n for n in (os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(SRC, 'predmet-*.png'))) if n not in WIDE) + ITEMS


def src(name):
    path = os.path.join(SRC, name + '.png')
    if name in opravy.OPRAVY and os.path.exists(path): return fixed_src(name)
    base = next((b for b in SPARKLERS if name == b or name.startswith(b + '-')), None)
    return sparkler_src(name, base, path) if base and os.path.exists(path) else path


def fixed_src(name):
    """Zdroj s opravenou kresbou (scripts/hnizdo-opravy-zdroju.py) v dočasné složce, originál v branding/ zůstává."""
    if name not in _SPARKLER_CACHE:
        read = lambda n: np.asarray(Image.open(os.path.join(SRC, n + '.png')).convert('RGB')).astype(np.float32)
        out = os.path.join(_tmp_dir(), name.replace('/', '_') + '.png')
        Image.fromarray(opravy.fix(name, read).round().clip(0, 255).astype(np.uint8)).save(out)
        _SPARKLER_CACHE[name] = out
    return _SPARKLER_CACHE[name]


_SPARKLER_CACHE = {}


def sparkler_zone(spec, shape):
    """Oblast prskavky (zdroj 1024²): zone = kruh kolem jisker vpravo od hlavy (bool), keep = co v ní zůstane (0–1: tyčinka,
    její krémový okraj níž na tyčince a malá záře na hrotu), glow = jen záře mimo tyčinku (0–1)."""
    h, w = shape
    yy, xx = np.mgrid[:h, :w].astype(np.float32)
    cx, cy = spec['center']
    ey, ex = zip(*[(p[1], p[0]) for p in spec['edge']])
    edge = np.interp(yy, ey, ex, left=w, right=w)
    zone = ((xx - cx) ** 2 + (yy - cy) ** 2 < spec['r'] ** 2) & (xx > edge + 1)
    tip, hand = np.array(spec['tip'], np.float32), np.array(spec['hand'], np.float32)
    d = hand - tip
    length = float(np.hypot(*d))
    u = d / length
    t = (xx - tip[0]) * u[0] + (yy - tip[1]) * u[1]
    dist = np.abs((xx - tip[0]) * u[1] - (yy - tip[1]) * u[0])
    stick = (t >= 0) & (t <= length) & (dist < spec['stick'])
    gx, gy = spec['glow']
    gd = np.hypot(xx - gx, yy - gy)
    glow = np.clip((spec['glow_r'] - gd) / 6 + 1, 0, 1) * ~stick
    return zone, stick, glow, t, dist


def sparkler_src(name, base, path):
    """Zdroj bez statických paprsků a jisker prskavky (docs/OBRAZKY.md oddíl 51): v oblasti jisker se vše kromě tyčinky (s krémovým
    okrajem níž na tyčince) a malé záře na hrotu přebarví na pozadí samolepky, takže je cut() odřízne. Výrazy mají oblast z těla
    (generátor jiskry v každém výrazu nakreslil trochu jinak a rozdíl by se jinak vzal jako změna očí). Upravený zdroj se uloží
    do dočasné složky a dál se pracuje s ním (raw, cut, maska scény, výrazy)."""
    if name in _SPARKLER_CACHE: return _SPARKLER_CACHE[name]
    spec = SPARKLERS[base]
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    if name != base:
        body = np.asarray(Image.open(src(base)).convert('RGB')).astype(np.float32)
        zone = sparkler_zone(spec, a.shape[:2])[0]
        zone = cv2.dilate(zone.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        a[zone] = body[zone]
    else:
        zone, stick, glow, t, dist = sparkler_zone(spec, a.shape[:2])
        border = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
        bg = np.median(border, axis=0)
        # Krémový okraj tyčinky (níž, kam záře nesahá): světlé, teplé, málo syté pixely u tyčinky (žluté paprsky mají modrou složku nízko)
        cream = (a.min(axis=2) > 175) & (a[..., 0] >= a[..., 2]) & (t > spec['rim_from']) & (dist < spec['rim'])
        cream = cv2.dilate(cream.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        solid = (stick | cream | (glow > 0)).astype(np.uint8)
        count, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
        solid = np.isin(labels, [i for i in range(1, count) if stats[i, cv2.CC_STAT_AREA] >= 300])   # odlétlé kousky jisker pryč
        keep = np.maximum(solid.astype(np.float32), glow)
        keep = np.where(zone, cv2.GaussianBlur(keep, (0, 0), 0.8), 1.0)
        # Mezi krémovým okrajem hlavy a ručně odečtenou čarou zbyde tmavé pozadí prosvícené září: kousek vlevo od čáry se na pozadí
        # přebarví vše, co není krémové (krémový okraj je asi 11 px široký, k tmavému obrysu hlavy se tak nedojde)
        near = sparkler_zone(dict(spec, edge=[(x - 8, y) for x, y in spec['edge']]), a.shape[:2])[0] & ~zone
        keep[near & ~((a.min(axis=2) > 150) & (a[..., 0] >= a[..., 2]))] = 0
        keep = keep[..., None]
        a = a * keep + bg * (1 - keep)
    out = os.path.join(_tmp_dir(), name.replace('/', '_') + '.png')
    Image.fromarray(a.round().clip(0, 255).astype(np.uint8)).save(out)
    _SPARKLER_CACHE[name] = out
    return out


def _tmp_dir():
    import tempfile
    if 'dir' not in _SPARKLER_CACHE: _SPARKLER_CACHE['dir'] = tempfile.mkdtemp(prefix='hnizdo-prskavka-')
    return _SPARKLER_CACHE['dir']


def sparkler_glow(name, arr):
    """Záře na hrotu jako průsvitná vrstva: barva se odečte od pozadí (α = jak moc je jasnější než pozadí, barva odmíchaná),
    jinak by cut() z tmavého pozadí prosvíceného září udělal neprůhledný tmavě oranžový kotouč."""
    base = next((b for b in SPARKLERS if name == b or name.startswith(b + '-')), None)
    if not base: return arr
    spec = SPARKLERS[base]
    a = raw(name)
    zone, stick, glow, _, _ = sparkler_zone(spec, a.shape[:2])
    border = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    region = zone & (glow > 0)
    alpha = np.clip(((a - bg) / (255 - bg)).max(axis=2), 0, 1)
    # Měkký okraj: průsvitnost plynule ubývá ke kraji kruhu záře (jinak by byl vidět jeho ostrý obvod)
    yy, xx = np.mgrid[:a.shape[0], :a.shape[1]].astype(np.float32)
    gd = np.hypot(xx - spec['glow'][0], yy - spec['glow'][1]) / (spec['glow_r'] + 6)
    fade = np.clip(1 - gd ** 2, 0, 1) ** 1.5
    rgb = np.clip((a - bg * (1 - alpha[..., None])) / np.maximum(alpha[..., None], 1e-3), 0, 255)
    arr = arr.copy()
    arr[region, :3] = rgb[region]
    arr[region, 3] = (alpha * fade)[region] * 255
    return arr


def raw(name):
    return np.asarray(Image.open(src(name)).convert('RGB')).astype(np.float32)


# Tvorové se svítící částí nakreslení i se září do pozadí (světluška): za krémovým okrajem po výřezu zůstal tmavě zelený zubatý
# půlměsíc. SPECKS = stopy tahů v krémové mezeře (obdélníky ve zdroji), které se zakryjí krémovou.
GLOW_SPILL = tuple(f'hnizdo-svetluska-{p}' for p in (2, 3, 4, 5))
SPECKS = {'hnizdo-svetluska-4': [(430, 686, 472, 718), (702, 560, 716, 574), (424, 726, 438, 740)], 'hnizdo-svetluska-5': [(430, 686, 472, 718)]}


def no_spill(name, arr):
    """Samolepka končí krémovým okrajem: co je za ním (záře v pozadí), zprůhlední a hrana okraje se v tom místě vyhladí."""
    a = raw(name)
    cream = (a.min(axis=2) > 165) & (a[..., 0] >= a[..., 1] - 3) & (a[..., 1] >= a[..., 2])
    rim = np.median(a[cream], axis=0)
    arr = arr.copy()
    for x0, y0, x1, y1 in SPECKS.get(name, []):
        # Jen samostatná stopa uvnitř obdélníku, ne noha nebo zadeček, které do něj zasahují
        count, labels, stats, _ = cv2.connectedComponentsWithStats((a[y0:y1, x0:x1].min(axis=2) < 185).astype(np.uint8), connectivity=8)
        own = [i for i in range(1, count) if stats[i][0] > 0 and stats[i][1] > 0 and stats[i][0] + stats[i][2] < x1 - x0 and stats[i][1] + stats[i][3] < y1 - y0]
        arr[y0:y1, x0:x1, :3][cv2.dilate(np.isin(labels, own).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0] = rim
    outside = flood_outside(cv2.morphologyEx(cream.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)) > 0)
    core = cv2.morphologyEx((outside & (arr[..., 3] > 127)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    near = cv2.dilate(core, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (181, 181))) > 0
    solid = cv2.morphologyEx((~outside).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    soft = cv2.GaussianBlur((cv2.erode(solid, np.ones((3, 3), np.uint8))).astype(np.float32), (0, 0), 1.2) * 255
    edge = near & (cv2.erode(solid, np.ones((5, 5), np.uint8)) == 0) & (arr[..., 3] > 0)
    arr[edge, :3] = rim
    arr[near, 3] = np.minimum(arr[near, 3], soft[near])
    return arr


def cutout(name):
    """RGBA (float 0–255) ve stejném rámu jako zdroj."""
    arr = np.asarray(icons.cut(src(name), name, crop=False)).astype(np.float32)
    return no_spill(name, arr) if name in GLOW_SPILL else arr


# Ptáci s ocasem delším než nohy (vlaštovka): na čáru se staví spodní kraj samolepky pod nohama (řádek ve zdrojovém obrázku), ne konec
# ocasu, jinak by tvor visel nad hnízdem. Ocas pak přesahuje přes okraj hnízda.
FEET_BOTTOM = {'hnizdo-vlastovka-1': 875, 'hnizdo-vlastovka-2': 864, 'hnizdo-vlastovka-3': 845, 'hnizdo-vlastovka-4': 735, 'hnizdo-vlastovka-5': 723,
               # osm běžných ptáků (22. 12. 2026, docs/obrazky/99-novi-bezni-ptaci.md)
               'hnizdo-cervenka-2': 843, 'hnizdo-cervenka-5': 883, 'hnizdo-stehlik-1': 925, 'hnizdo-stehlik-2': 874, 'hnizdo-stehlik-4': 875,
               'hnizdo-stehlik-5': 879, 'hnizdo-sojka-3': 859, 'hnizdo-sojka-5': 864, 'hnizdo-strakapoud-3': 890, 'hnizdo-strakapoud-4': 777,
               'hnizdo-strakapoud-5': 856, 'hnizdo-straka-4': 869, 'hnizdo-straka-5': 850, 'hnizdo-holub-4': 843, 'hnizdo-holub-5': 872,
               'hnizdo-brhlik-2': 833, 'hnizdo-brhlik-3': 873, 'hnizdo-postolka-1': 868, 'hnizdo-postolka-3': 858, 'hnizdo-postolka-4': 818,
               'hnizdo-postolka-5': 856}


def line_shift(alpha):
    """Svislý posun (celé pixely), aby spodní kraj samolepky ležel v LINE výšky."""
    rows = np.nonzero((alpha > 127).any(axis=1))[0]
    return int(round(LINE * (alpha.shape[0] - 1) - rows.max()))


def shifted(arr, dy):
    out = np.zeros_like(arr)
    if dy >= 0: out[dy:] = arr[:arr.shape[0] - dy]
    else: out[:dy] = arr[-dy:]
    return out


def save(arr, name, dy=0, size=SIZE, **opts):
    # method 4 místo 6: s průhledností 0,03 s místo 2–3 s procesoru na soubor, velikost v rámci pár procent stejná
    im = Image.fromarray(shifted(arr, dy).round().clip(0, 255).astype(np.uint8), 'RGBA').resize((size, size), Image.LANCZOS)
    path = os.path.join(OUT, name + '.webp')
    # method 4: stejná velikost (rozdíl do 1 %) a kvalita jako method 6, ten ale průhlednost zkouší asi stokrát déle
    # Maska scény (bílá plocha, nese jen průhlednost) bezztrátově: stejná bod po bodu a asi o šestinu menší
    if name.endswith('-scena'): opts = {'lossless': True, 'quality': 100}
    im.save(path, 'WEBP', **({'quality': 86, 'alpha_quality': 100, 'method': 4} | opts))
    return path


def report(path):
    print(f'{os.path.relpath(path, ROOT)}  {os.path.getsize(path) / 1024:.0f} kB')


def eye_mask(body, expr, alpha):
    """Měkká maska změněných očí (1024²): rozdíl proti tělu, uzavřený, bez drobností, vyplněný a rozmazaný."""
    d = np.abs(expr - body).max(axis=2)
    m = ((d > 40) & (alpha > 200)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    count, labels, stats, cents = cv2.connectedComponentsWithStats(m)
    big = [i for i in range(1, count) if stats[i, cv2.CC_STAT_AREA] >= 120]
    # Druhé oko z profilu (hýl, tučňák) je malé a v tmavém peří změní jen pár pixelů: drobné změny (od 25 px) ve stejné výšce jako
    # velké oko a nejvýš 300 px od něj se berou taky a rozšíří se víc, ať zakryjí celé otevřené oko těla (jinak zůstane jedno oko otevřené)
    near = [i for i in range(1, count) if 25 <= stats[i, cv2.CC_STAT_AREA] < 120 and any(
        abs(cents[i][1] - cents[j][1]) < 70 and abs(cents[i][0] - cents[j][0]) < 300 for j in big)]
    small = cv2.dilate(np.isin(labels, near).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    m = np.isin(labels, big).astype(np.uint8)
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21))) | small
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    filled = np.zeros_like(m)
    contours, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(filled, contours, -1, 1, -1)
    return cv2.GaussianBlur(filled.astype(np.float32), (0, 0), 4) * (alpha / 255)


# Ptáci z profilu (od 20. 12. 2026): je vidět jedno oko, takže řez napůl by na zavřené oko položil půlku otevřeného. Pootevřené je
# u nich vždy celé největší (nejbližší) oko, ostatní zůstane zavřené. Starší tvorové mají původní řez (obrázky se nemění).
# Mytičtí tvorové (20. 12. 2026) po fázích (<druh>-<fáze>): z profilu je vidět jedno oko a řez napůl (nebo mezi okem a změnou
# u hřebínku či na druhé hlavě) nechal pootevřené oko zavřené. WINK_ONE_PART: obě oči a pusa v jednom celku, řez jen v něm (od
# 22. 12. 2026 prázdné, salamandra ve fázi 1 má zavřené oči bez pusy, scripts/hnizdo-vyrazy.py).
WINK_MAIN_EYE = ('papuchalk', 'kivi', 'pav', 'kolibrik', 'husa', 'labut', 'pelikan', 'kakadu', 'ara',
                 'salamandra-2', 'salamandra-4', 'salamandra-5', 'kokatrice-3', 'kokatrice-4', 'kokatrice-5',
                 'wyverna-2', 'wyverna-3', 'wyverna-4', 'wyverna-5', 'amfisbaena-2', 'amfisbaena-3', 'amfisbaena-4', 'amfisbaena-5',
                 'tukan', 'plamenak', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna',
                 'rumenice-2', 'rumenice-3', 'rumenice-4', 'rumenice-5', 'golias-3', 'golias-4', 'golias-5', 'tesarik-4', 'tesarik-5',  # bezobratlí z profilu (22. 12. 2026)
                 'cervenka', 'stehlik', 'sojka', 'strakapoud', 'straka', 'holub', 'brhlik', 'postolka',
                 'uzovka-4', 'varan-3', 'varan-4', 'varan-5', 'lednacek-5',
                 'havran', 'krkavec', 'kareta', 'chobotnice-4', 'chobotnice-5',
                 'garuda', 'aruna', 'cikavac', 'lochneska', 'jednorozec',
                 'alkoun', 'tlustozoby', 'kvesal', 'mandelik', 'mandarinka', 'drozd', 'cetie', 'emu', 'tinama', 'sokol', 'kulik', 'vlhovec',
                 'konik', 'mlok', 'yatagarasu', 'strasna', 'dvoubarva', 'barvirska', 'trojbarva', 'rohatka', 'rosnicka',
                 'triceratops', 'stegosaurus', 'brachiosaurus', 'archaeopteryx', 'koi', 'krevetka', 'dudek', 'vlha', 'modrinka', 'penkava', 'parukarka', 'mlynarik', 'zvonek', 'cizek', 'dlask', 'krivka', 'brkoslav', 'kralicek', 'kane', 'orel', 'leguan', 'zluva', 'spacek', 'strizlik', 'rosnicka',
                 'hydra', 'bazilisek', 'ohnivak', 'cinskydrak', 'bennu', 'dodo', 'origami', 'pchanku', 'kejhal', 'cheprer', 'motyl', 'gekon', 'agama')   # hydra: pootevře oko jedna hlava, ostatní spí
WINK_ONE_PART = ()
# Pootevřené oko bez pusy: nága ve fázi 4 má v zavřených očích otevřenou pusu s jazykem a maska očí i pusy je jeden celek; pootevřené
# oko bere jen řádky nad touto hranicí (px zdroje 1024), pusa zůstane z vrstvy zavřených očí
WINK_ABOVE = {'hnizdo-naga-4': 372}
# Vzdálené oko z profilu na okraji hlavy (21. a 22. 12. 2026): na těle je otevřené (tmavé vyboulení obrysu s odleskem) a zdroj
# zavřených očí ho nechal otevřené (amfisbaena 2, malá hlava na ocase amfisbainy 4, wyverna 3), u amfisbainy 4 a wyverny 3
# i šťastný výraz (maska očí drobnou změnu na okraji hlavy nevzala). U wyverny ve fázi 2 a 4 ho zdroj zavřel, maska očí ho ale
# spojila s blízkým okem v jeden celek a pootevřené oko (mrk) by ho otevřelo taky: kruh s False ho z pootevřeného oka vyřadí.
# Střed a poloměr (px zdroje 1024) a výrazy, do jejichž vrstvy kruh celý patří (nikdy do pootevřeného oka): True = oko se zakryje
# kůží (far_cover: obrys podél krémového okraje zůstane ve stejné tloušťce, zbytek oka dostane barvu okolní kůže, jako u blízkého
# oka zavřeného víčkem), False = zůstane kresba zdroje výrazu (šťastná amfisbaena má vzdálené oko zavřené obloučkem jako blízké).
# 'kridla': True = snímek křídel kreslí hlavu u oka jako tělo i s otevřeným okem, ve vrstvě křídel je tam průhledno (wing_layer).
# U amfisbainy 4 leží oko při protřepání pod křídlem, vrstva křídel zůstane celá.
FAR_EYE = {'hnizdo-amfisbaena-2': ((772, 214), 23, {'zavrene': True, 'stastne': False, 'kridla': True}),
           'hnizdo-amfisbaena-4': ((330, 336), 9, {'zavrene': True, 'stastne': True}),
           'hnizdo-wyverna-2': ((302, 290), 22, {'zavrene': False, 'stastne': False}),
           'hnizdo-wyverna-3': ((808, 360), 19, {'zavrene': True, 'stastne': True, 'kridla': True}),
           'hnizdo-wyverna-4': ((300, 289), 18, {'zavrene': False, 'stastne': False})}
# Oko v tmavé hlavě (22. 12. 2026): vínová zornice ruměnice a roháče se od tmavě šedé hlavy liší méně, než bere maska výrazu (40),
# takže by kolem obloučku zavřených a šťastných očí prosvítal spodek otevřeného oka těla. Celý kruh oka (střed a poloměr v px
# zdroje 1024) patří do masky výrazu.
EYE_DISK = {'hnizdo-rumenice-2-stastne': ((675, 472), 30), 'hnizdo-rumenice-3-zavrene': ((695, 469), 30),
            'hnizdo-rumenice-3-stastne': ((695, 469), 30), 'hnizdo-rumenice-5-zavrene': ((697, 472), 24),
            'hnizdo-rumenice-5-stastne': ((697, 472), 24), 'hnizdo-rohac-4-stastne': ((665, 470), 29)}


def far_eye(base, shape, grow=0):
    """Měkký kruh vzdáleného oka z FAR_EYE (0–1, 1024²), nebo None."""
    if base not in FAR_EYE: return None
    (cx, cy), r, _ = FAR_EYE[base]
    disk = np.zeros(shape, np.uint8)
    cv2.circle(disk, (cx, cy), r + grow, 1, -1)
    return cv2.GaussianBlur(disk.astype(np.float32), (0, 0), 3)


def sticker_outside(a):
    """Pozadí zdroje (bool, 1024²): barva pozadí souvislá s okrajem obrázku. Tmavý obrys uvnitř samolepky má skoro barvu pozadí
    (#2d3034), od okraje ho ale dělí krémový okraj samolepky."""
    bg = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)]), axis=0)
    count, labels, _, _ = cv2.connectedComponentsWithStats((np.abs(a - bg).max(axis=2) <= 40).astype(np.uint8))
    edge = set(labels[0]) | set(labels[-1]) | set(labels[:, 0]) | set(labels[:, -1])
    return np.isin(labels, [i for i in edge if i])


def far_cover(a, base):
    """Vzdálené oko z FAR_EYE zakryté kůží (zdroj výrazu 1024², RGB float). Obrys hlavy se v kruhu nakreslí znovu podél krémového
    okraje samolepky v tloušťce a barvě obrysu kolem kruhu, dál od okraje je kůže: barva okolní kůže rozprostřená normovaným
    rozmazáním (oko, zornice ani odlesk nezůstanou)."""
    (cx, cy), r, _ = FAR_EYE[base]
    L = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    # krémový okraj samolepky = největší celek skoro krémových pixelů (světlé šupiny na hlavě ne)
    cream = cv2.morphologyEx(((L > 200) & (a.max(axis=2) - a.min(axis=2) < 60)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(cream)
    cream = (labels == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    dist = cv2.distanceTransform(1 - cream, cv2.DIST_L2, 5)
    inside = ~sticker_outside(a) & (cream == 0)
    yy, xx = np.mgrid[:L.shape[0], :L.shape[1]]
    rr = np.hypot(xx - cx, yy - cy)
    # tloušťka a barva obrysu z mezikruží kolem oka
    dark = inside & (rr > r + 4) & (rr < r + 30) & (dist < 16) & (L < 70)
    thick = float(np.percentile(dist[dark], 90))
    line = np.median(a[dark & (dist > 2) & (dist <= thick)], axis=0)
    skin = (inside & (rr > r + 2) & (rr < r + 40) & (dist > thick + 3) & (L > 90) & (L < 200)).astype(np.float32)
    sigma = 7
    while True:
        den = cv2.GaussianBlur(skin, (0, 0), sigma)[..., None]
        if (den[rr <= r] > 0.02).all() or sigma > 60: break
        sigma *= 1.6
    fill = cv2.GaussianBlur(a * skin[..., None], (0, 0), sigma) / np.maximum(den, 1e-4)
    k = np.clip(dist - thick + 0.5, 0, 1)[..., None]  # 0 = obrys, 1 = kůže
    new = np.where(((dist <= 2) | ~inside)[..., None], a, line * (1 - k) + fill * k)  # vyhlazený přechod do krému zůstane
    w = np.clip((r + 4 - rr) / 3, 0, 1)[..., None]
    return a * (1 - w) + new * w


def expr_src(base, expr):
    """Zdroj výrazu (stejný rám, liší se jen oči); vzdálené oko z FAR_EYE zakryté kůží, má-li se u výrazu zakrýt."""
    a = raw(f'{base}-{vyrazy.source_of(base, expr)}')
    if FAR_EYE.get(base, (0, 0, {}))[2].get(expr): a = far_cover(a, base)
    return vyrazy.source(base, expr, a, raw)


def wink_main(species, phase):
    return species in WINK_MAIN_EYE or f'{species}-{phase}' in WINK_MAIN_EYE


def one_eye(m, main=False, one_part=False, soft=False):
    """Maska jen levého oka (na obrázku) z masky zavřených očí: ostrý svislý řez ve sloupci s nejmenší maskou mezi středy očí.
    Oči z profilu nebo blízko sebe můžou mít masku spojenou v jeden celek: pak se hledá mezi 30 a 70 % jeho šířky.
    S main=True (WINK_MAIN_EYE) se vezme celé největší oko s měkkým okrajem a nic se neřeže. S one_part=True (WINK_ONE_PART) se řeže
    jen největší celek (obě oči spojené pusou), drobné změny vedle něj (žábry) se neberou. S soft=True (tvorové z hnizdo-vyrazy.py)
    je řez měkký 5 px: ostrá hrana při zmenšení na 512 px nechávala na kůži mezi očima světlou svislou linku."""
    count, labels, stats, cents = cv2.connectedComponentsWithStats((m > 0.5).astype(np.uint8))
    if main:
        big = max(range(1, count), key=lambda i: stats[i, cv2.CC_STAT_AREA])
        keep = cv2.dilate((labels == big).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
        return m * keep
    comps = sorted((i for i in range(1, count) if stats[i, cv2.CC_STAT_AREA] >= 200), key=lambda i: cents[i][0])
    if one_part:
        big = max(comps, key=lambda i: stats[i, cv2.CC_STAT_AREA])
        comps = [big]
        m = m * cv2.dilate((labels == big).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
    if len(comps) >= 2: lo, hi = int(cents[comps[0]][0]), int(cents[comps[1]][0])
    else:
        x, w = stats[comps[0], cv2.CC_STAT_LEFT], stats[comps[0], cv2.CC_STAT_WIDTH]
        lo, hi = int(x + 0.3 * w), int(x + 0.7 * w)
    split = lo + int(np.argmin(m.sum(axis=0)[lo:hi + 1]))
    if soft: return m * np.clip((split - np.arange(m.shape[1], dtype=np.float32)) / 5 + 0.5, 0, 1)[None, :]
    out = m.copy()
    out[:, split:] = 0
    return out


HEAD_HOLE_FILL = ('papuchalk', 'kivi', 'pav', 'kolibrik', 'husa', 'labut', 'pelikan', 'kakadu', 'ara',
                  'salamandra', 'kokatrice', 'wyverna', 'amfisbaena',
                  'cervenka', 'stehlik', 'sojka', 'strakapoud', 'straka', 'holub', 'brhlik', 'postolka',
                  'vazka', 'svetluska', 'tarantule', 'rohac', 'snek', 'rumenice', 'tesarik', 'golias', 'uzovka', 'varan', 'jezura',
                  'havran', 'krkavec', 'kareta', 'chobotnice', 'garuda', 'aruna', 'cikavac', 'lochneska', 'jednorozec',  # oči ve světlých skvrnách se nesmí vyříznout
                  'alkoun', 'tlustozoby', 'kvesal', 'mandelik', 'mandarinka', 'drozd', 'cetie', 'emu', 'tinama', 'sokol', 'kulik', 'vlhovec',
                  'konik', 'mlok', 'yatagarasu', 'strasna', 'dvoubarva', 'barvirska', 'trojbarva', 'rohatka', 'rosnicka',
                  'triceratops', 'stegosaurus', 'brachiosaurus', 'archaeopteryx', 'koi', 'krevetka', 'dudek', 'vlha', 'modrinka', 'penkava', 'parukarka', 'mlynarik', 'zvonek', 'cizek', 'dlask', 'krivka', 'brkoslav', 'kralicek', 'kane', 'orel', 'leguan', 'zluva', 'spacek', 'strizlik', 'rosnicka',
                  'hydra', 'bazilisek', 'ohnivak', 'cinskydrak', 'bennu', 'dodo', 'origami', 'pchanku', 'kejhal', 'cheprer', 'motyl', 'gekon', 'agama')
# Větší uzavřená plocha v horní polovině, která je kresba (px² obdélníku zdroje 1024): tmavý pruh mezi bílými pruhy štítu goliáše
# ve fázi 5 vypadá jako mezera lemovaná krémovou barvou, černý pruh od zobáku k rameni mladého strakapouda má barvu pozadí
HEAD_HOLE_MAX = {'hnizdo-golias-5': 12000, 'hnizdo-strakapoud-2-kridla': 34000}
HOLE_CREAM = 0.8  # skutečná mezera (mezi nohama) má kolem sebe celý krémový okraj samolepky; díra v peří ne


def real_gap(a, comp, x, y, ww, hh):
    """Skutečná mezera v horní polovině tvora (smyčka ocasu amfisbainy, mezera mezi zvednutým křídlem a tělem): uvnitř barva pozadí
    (#2d3034), kolem dokola krémový okraj samolepky (prstenec 1–6 px) a za ním tmavý obrys (12–27 px). Chřípí ary nebo oko
    v bílé skvrně má kolem sebe bílé peří bez obrysu, tmavá zornice v krémovém peří nemá celý krémový prstenec."""
    h, w = comp.shape
    y0, y1, x0, x1 = max(0, y - 30), min(h, y + hh + 30), max(0, x - 30), min(w, x + ww + 30)
    c = comp[y0:y1, x0:x1].astype(np.uint8)
    px = a[y0:y1, x0:x1]
    grow = lambda k: cv2.dilate(c, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))) > 0
    ring = grow(13) & ~(cv2.dilate(c, np.ones((3, 3), np.uint8)) > 0)
    bg = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)]), axis=0)
    inside = float(np.median(np.abs(px[c > 0] - bg).max(axis=1)))
    dark = float((px[grow(55) & ~grow(25)].mean(axis=1) < 90).mean())
    return cream_ratio(px[ring]) >= 0.95 and inside <= 16 and dark >= 0.25


def owl_cutout(name):
    """Vyříznutá sova bez děr v peří: cut() z topic-icons.py dělá průhledné uzavřené plochy barvy pozadí lemované krémovou
    barvou (mezera mezi nohama), jenže šedý závoj sýce rousného a šedé peří puštíka bradatého s bílými lemy vypadá podobně.
    Uzavřená díra, kolem které není (skoro) celý krémový okraj (prstenec 1–6 px), se proto vyplní původní kresbou; skutečné
    mezery mezi nohama (krémový lem kolem dokola) zůstanou průhledné."""
    arr = cutout(name)
    alpha = arr[..., 3]
    clear = (alpha < 128).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(clear, connectivity=4)
    h, w = alpha.shape
    a = raw(name)
    holes = []
    rows = np.nonzero((alpha > 127).any(axis=1))[0]
    top, bottom = rows.min(), rows.max()
    for i in range(1, count):
        x, y, ww, hh, _ = stats[i]
        if x == 0 or y == 0 or x + ww >= w or y + hh >= h: continue
        # Oko ve světlé skvrně (papuchalk, kakadu) má kolem sebe krémovou barvu jako mezera mezi nohama: malá uzavřená plocha
        # v horní polovině tvora je oko nebo kresba na hlavě a vyplní se; průhledná zůstane jen skutečná mezera (real_gap)
        if any(f'-{sp}-' in name for sp in HEAD_HOLE_FILL) and y + hh / 2 < top + 0.5 * (bottom - top) and ww * hh < HEAD_HOLE_MAX.get(name, 9000):
            if not real_gap(a, labels == i, x, y, ww, hh): holes.append(i)
            continue
        y0, y1, x0, x1 = max(0, y - 8), min(h, y + hh + 8), max(0, x - 8), min(w, x + ww + 8)
        comp = (labels[y0:y1, x0:x1] == i).astype(np.uint8)
        ring = (cv2.dilate(comp, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))) > 0) & (cv2.dilate(comp, np.ones((3, 3), np.uint8)) == 0)
        if not ring.any() or cream_ratio(a[y0:y1, x0:x1][ring]) < HOLE_CREAM: holes.append(i)
    if holes:
        filled = np.isin(labels, holes)
        fill = cv2.dilate(filled.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        # Měkký okraj díry sahá dál: zbyl by poloprůhledný kroužek (zornice sojky a holuba ve fázi 3) a zavřenýma očima by jím
        # prosvítalo oko těla. Dorovná se i on, kromě pruhu u skutečného okolí
        near = cv2.dilate(((clear > 0) & ~filled).astype(np.uint8), np.ones((13, 13), np.uint8)) > 0
        fill |= (cv2.dilate(filled.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0) & (alpha >= 128) & ~near
        arr = arr.copy()
        arr[fill] = np.dstack([raw(name), np.full(alpha.shape, 255, np.float32)])[fill]
    return clean_sticker(name, sparkler_glow(name, arr))


# Šmouhy za okrajem samolepky (23. 12. 2026): želvičce 5 zbyly tečky z prosvíceného pozadí mezi hlavou a prskavkou, světlušce 2
# slabý závoj záře nad zadečkem (zbytek její záře odstraňuje no_spill). V obdélníku (px zdroje) zůstane jen krémový lem a to, co je uvnitř něj: tmavé a poloprůhledné body
# dosažitelné zvenku zmizí.
SMUDGES = {'hnizdo-svetluska-2': (60, 380, 340, 900), 'hnizdo-zelvicka-5': (735, 230, 812, 560)}


# Přerušený obrys ve zdroji těla (px zdroje): mnohoúhelník se vyplní barvou obrysu. Sýček králičí 3 měl mezi bříškem a ocasem místo
# čáry tři tmavé zuby (23. 12. 2026).
RETOUCH = {'hnizdo-kralici-3': [(684, 718), (700, 706.5), (715, 695), (728, 683.5), (738, 686), (722, 702), (706, 715), (690, 725)]}

# Proužek pozadí uprostřed úzké mezery mezi nohama (px zdroje): je tak úzký, že ho výřez nechá neprůhledný, a v albu na světlém
# pozadí svítil jako tmavá čárka. Obdélník se vyplní krémovou barvou okraje, ve scéně mezeru celou vyřízne maska (28. 12. 2026).
SLIVERS = {'hnizdo-archaeopteryx-1': (475, 855, 507, 868), 'hnizdo-brachiosaurus-2': (320, 848, 343, 860),
           'hnizdo-brachiosaurus-4': (588, 783, 605, 870), 'hnizdo-triceratops-4': (535, 812, 549, 850)}


def clean_sticker(name, arr):
    """Tělo bez šmouh za lemem (SMUDGES) a bez osamělých teček a čárek na lemu (vyrazy.clean_rim). Snímku křídel se netýká."""
    if not re.match(r'hnizdo-[a-z]+-[1-5]$', name): return arr
    arr = arr.copy()
    if name in RETOUCH:
        big = np.zeros((arr.shape[0] * 4, arr.shape[1] * 4), np.uint8)
        cv2.fillPoly(big, [np.round(np.array(RETOUCH[name]) * 4 + 1.5).astype(np.int32)], 255)
        m = cv2.GaussianBlur(cv2.resize(big, arr.shape[1::-1], interpolation=cv2.INTER_AREA).astype(np.float32) / 255, (0, 0), 0.6)[..., None]
        ink = np.median(arr[..., :3][(m[..., 0] > 0.9) & (arr[..., :3].max(axis=2) < 110)], axis=0)
        arr[..., :3] = arr[..., :3] * (1 - m) + ink * m
    if name in SLIVERS:
        x0, y0, x1, y1 = SLIVERS[name]
        part = arr[y0:y1, x0:x1]
        cream = np.median(part[..., :3][part[..., :3].min(axis=2) > 190], axis=0)
        m = cv2.GaussianBlur(cv2.dilate((part[..., :3].min(axis=2) < 205).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 0.6)[..., None]
        part[..., :3] = part[..., :3] * (1 - m) + cream * m
        part[..., 3] = 255
    if name in SMUDGES:
        x0, y0, x1, y1 = SMUDGES[name]
        rgb, alpha = arr[y0:y1, x0:x1, :3], arr[y0:y1, x0:x1, 3]
        cream = (rgb.min(axis=2) > 165) & (rgb[..., 0] >= rgb[..., 2]) & (alpha > 128)
        cream = cv2.morphologyEx(cream.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) > 0
        count, labels = cv2.connectedComponents((~cream).astype(np.uint8), connectivity=4)
        out = np.isin(labels, list(set(np.unique(labels[alpha < 8])) - {0}))
        soft = cv2.GaussianBlur((~out).astype(np.float32), (0, 0), 0.9)
        arr[y0:y1, x0:x1, 3] = np.where(cv2.dilate(out.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0, np.minimum(alpha, 255 * np.clip(soft * 2 - 1, 0, 1)), alpha)
    arr[..., :3], _ = vyrazy.clean_rim(arr[..., :3], arr[..., 3], name, line_shift(arr[..., 3]))
    return arr


# Výrazy s nižším víčkem nebo bez řasy, než má tělo: maska scény je z těla, takže nad víčkem svítil krémový okraj samolepky výrazu
# (docs/obrazky/103-vyrazy-opravy.md)
KEEP_EDGE = {'hnizdo-raptor-1': ('smutne',), 'hnizdo-raptor-2': ('smutne', 'zavrene'), 'hnizdo-raptor-3': ('smutne',),
             'hnizdo-raptor-4': ('smutne',), 'hnizdo-pterodaktyl-3': ('stastne',), 'hnizdo-zelvicka-4': ('smutne', 'zavrene'),
             'hnizdo-pstros-1': ('zavrene', 'stastne', 'smutne'), 'hnizdo-pstros-3': ('zavrene', 'stastne', 'smutne'),
             'hnizdo-pstros-4': ('zavrene', 'stastne', 'smutne'), 'hnizdo-pstros-5': ('zavrene', 'stastne', 'smutne')}

KEEP_DARK = ('hnizdo-raptor-1', 'hnizdo-raptor-3')   # tenké proužky kůže mezi oběma obrysy vyplní barva obrysu


def keep_edge(rgb, m, base, expr, expr_rgb, alpha):
    """Vrstva výrazu (RGB, maska) bez okraje samolepky výrazu tam, kde tělo ještě kreslí (nadočnicový oblouk raptora, řasy pštrosa):
    zůstane tělo."""
    if expr not in KEEP_EDGE.get(base, ()): return rgb, m
    look = dict(cream=cream_flood(base), dark_any=base in DARK_OUTLINE, pockets=CREAM_POCKETS.get(base, ()),
                seals=OUTLINE_SEALS.get(base, ()), limit=LIGHT_OUTLINE.get(base, 120))
    keep = (scene_alpha(raw(base), alpha, **look) > 0.02) & (scene_alpha(expr_rgb, alpha, **look) < 0.5) & (m > 0.01)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(keep.astype(np.uint8), connectivity=8)
    keep = np.isin(labels, [i for i in range(1, n) if stats[i, 4] >= 12])
    keep = cv2.dilate(keep.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    soft = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 1)
    m = m * (1 - soft)
    if base in KEEP_DARK:
        skin = cv2.dilate(((keep > 0) & ~outline(raw(base)) & (cv2.distanceTransform((alpha > 128).astype(np.uint8), cv2.DIST_L2, 5) > 16)).astype(np.uint8),
                          cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
        a = cv2.GaussianBlur(skin.astype(np.float32), (0, 0), 1)
        line = np.median(raw(base)[(keep > 0) & outline(raw(base))], axis=0)   # barva obrysu na tomtéž místě
        rgb = rgb * (1 - a[..., None]) + line * a[..., None]
        m = np.maximum(m, a * (alpha / 255))
    return rgb, m


def owls(species, phase, wanted):
    base = f'hnizdo-{species}-{phase}'
    names = [base] + [f'{base}-{e}' for e in EXPRESSIONS if os.path.exists(src(f'{base}-{e}'))]
    wings = f'{base}-{WINGS}' if os.path.exists(src(f'{base}-{WINGS}')) else ''
    wink = f'{base}-{WINK}'
    if wanted and not any(n in wanted for n in names + [f'{base}-scena', wink] + ([wings, f'{wings}-scena'] if wings else [])): return []
    body = owl_cutout(base)
    dy = line_shift(body[..., 3])
    if base in FEET_BOTTOM:
        rows = np.nonzero((body[..., 3] > 127).any(axis=1))[0]
        # nejvýš tak, aby se konec ocasu ještě vešel do obrázku
        dy = min(int(round(LINE * (body.shape[0] - 1) - FEET_BOTTOM[base])), body.shape[0] - 1 - int(rows.max()))
    paths = []
    if ONLY_MASK: return [save_scene(body[..., :3], body[..., 3], base, dy)]
    if ONLY_EXPR or ONLY_BODY: wings = ''
    if not ONLY_EXPR and (not wanted or any(n in wanted for n in names + [f'{base}-scena'])):
        paths.append(save(body, base, dy))
        if not ONLY_BODY: paths.append(save_scene(body[..., :3], body[..., 3], base, dy))
    # Snímek křídel závisí na těle (průhlednost, maska scény mimo křídla): s tělem se dělá znovu i on
    if wings and (not wanted or any(n in wanted for n in [base, f'{base}-scena', wings, f'{wings}-scena'])):
        paths += wing_frame(base, body, dy)
    if wanted and not any(n in wanted for n in names + [wink]): return paths
    for name in names[1:]:
        if wanted and name not in wanted and not (name.endswith('-zavrene') and wink in wanted) and base not in wanted: continue
        closed = name.endswith('-zavrene')
        expr = name[len(base) + 1:]
        expr_rgb = expr_src(base, expr)
        m = eye_mask(raw(base), expr_rgb, body[..., 3])
        far = far_eye(base, m.shape, grow=4) if expr in FAR_EYE.get(base, (0, 0, {}))[2] else None
        if far is not None:
            # Celé vzdálené oko do masky (i u kraje kruhu, kde oko ještě je), jen uvnitř samolepky výrazu (krémový okraj kolem
            # vyboulení oka na těle zůstane z těla). Pozadí jen souvislé s okrajem obrázku: tmavý obrys u oka má skoro barvu pozadí
            # a musí do masky patřit (malá hlava amfisbainy ve fázi 4 má odlesk vzdáleného oka přímo v obrysu)
            m = np.maximum(m, far * ~sticker_outside(expr_rgb) * (body[..., 3] / 255))
        if name in EYE_DISK:
            (cx, cy), r = EYE_DISK[name]
            disk = np.zeros(m.shape, np.uint8)
            cv2.circle(disk, (cx, cy), r, 1, -1)
            m = np.maximum(m, cv2.GaussianBlur(disk.astype(np.float32), (0, 0), 3) * (body[..., 3] / 255))
        # Oči složené z těla, zdroj omezený na oči (scripts/hnizdo-vyrazy.py); u ostatních tvorů prosté vložení zdroje do masky
        rgb, m = vyrazy.layer(base, expr, body[..., :3], expr_rgb, m)
        m = np.minimum(m, body[..., 3] / 255)
        m = no_backdrop(m, body[..., :3], expr_rgb, body[..., 3], sticker_outside(expr_rgb))
        whole = m
        rgb, m = keep_edge(rgb, m, base, expr, expr_rgb, body[..., 3])
        rgb, m = vyrazy.clean_layer(name, body[..., :3], body[..., 3], rgb, m, dy)
        if closed and (not wanted or wink in wanted or name in wanted or base in wanted):
            # Pootevřené levé oko: tělo (otevřené oči) jen v masce levého zavřeného oka
            # (podle celé masky: řasa vynechaná v keep_edge by se počítala za oko a řez by vedl vedle něj)
            w = one_eye(np.maximum(whole, m), wink_main(species, phase), f'{species}-{phase}' in WINK_ONE_PART, soft=vyrazy.own_spec(base))
            if far is not None: w = w * (1 - far_eye(base, m.shape, grow=6))
            if base in WINK_ABOVE:
                w = w * np.clip((WINK_ABOVE[base] - np.arange(m.shape[0], dtype=np.float32)) / 8 + 0.5, 0, 1)[:, None]
            paths.append(save(np.dstack([body[..., :3], w * body[..., 3]]), wink, dy, quality=84))
        if wanted and name not in wanted and base not in wanted: continue
        # Vrstva jen s očima (přes tělo dá totéž co tělo s vloženýma očima); barva mimo oči z těla, ať okraj masky nemá lem.
        # Používá se raw(name), ne owl_cutout(name), jinak by vyříznutá díra v tmavém oku vyrobila červený/růžový okraj při alpha-unpremultiply.
        paths.append(save(np.dstack([rgb, m * body[..., 3]]), name, dy, quality=84))
    return paths


PATTERN = re.compile(r'^hnizdo-([a-z]+)-5-([a-z]+)\.png$')


def no_backdrop(mask, body_rgb, expr_rgb, alpha, outside=None):
    """Maska výrazu bez pozadí zdroje na okraji nálepky (22. 12. 2026): zdroj výrazu z Gemini mívá obrys o pár pixelů jinde než
    tělo vzoru, takže maska očí u kraje hlavy brala tmavé pozadí (#2d3034) přes krémový okraj (pštros Žirafí, raptor Bažantí,
    Kostlivý dráček). Do 16 px od kraje těla se pixel zdroje v barvě pozadí nad světlým tělem nepřevezme (zůstane tělo).
    outside = pozadí souvislé s okrajem obrázku (sticker_outside): tmavé řasy na lemu se pak za pozadí nepovažují."""
    edge = cv2.distanceTransform((alpha > 128).astype(np.uint8), cv2.DIST_L2, 3) < 16
    bg = (np.abs(expr_rgb - np.array([45, 48, 52])).max(axis=2) < 34) & (body_rgb.min(axis=2) > 110) & edge
    if outside is not None: bg &= outside
    bg = cv2.dilate(bg.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    return mask * (1 - cv2.GaussianBlur(bg.astype(np.float32), (0, 0), 1.5))


def patterns(wanted):
    """Výjimečné vzory: tělo, výrazy, pootevřené oko a křídla do icons/hnizdo/barvy (viz hlavička)."""
    paths = []
    for path in sorted(glob.glob(os.path.join(SRC, 'barvy', 'hnizdo-*-5-*.png'))):
        m = PATTERN.match(os.path.basename(path))
        if not m or m.group(2) in EXPRESSIONS + [WINGS, WINK]: continue
        sp, vzor = m.groups()
        orig = f'hnizdo-{sp}-5'
        name = f'barvy/{orig}-{vzor}'
        exprs = [e for e in EXPRESSIONS if os.path.exists(src(f'barvy/{orig}-{e}-{vzor}'))]
        wings = os.path.exists(src(f'barvy/{orig}-{WINGS}-{vzor}'))
        if wanted and not any(n in wanted for n in [name, sp, vzor]): continue
        body0 = owl_cutout(orig)
        alpha = body0[..., 3]
        dy = line_shift(alpha)
        orig_rgb = raw(orig)
        face = eye_region(orig_rgb, orig)
        warp = align_frame(orig_rgb, raw(name), face)
        move = (lambda a: cv2.warpAffine(a, warp, a.shape[1::-1], flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)) if warp is not None else (lambda a: a)
        if warp is not None: print(f'  {name}: zarovnání {np.round(warp, 3).tolist()}')
        pat_rgb = move(raw(name))
        # Krajní 2 body siluety (barva pozadí zdroje vzoru, na světlém podkladu tenká šedá linka) mají barvu těla, které je už bez halo
        rim = alpha - cv2.erode(alpha, np.ones((5, 5), np.uint8)) if alpha.dtype == np.uint8 else np.clip(alpha - cv2.erode(alpha, np.ones((5, 5), np.uint8)), 0, 255)
        rim = np.where(alpha > 0, np.maximum(rim, 255 - alpha), 0).astype(np.float32)[..., None] / 255
        body = np.dstack([pat_rgb * (1 - rim) + body0[..., :3] * rim, alpha])
        if ONLY_EXPR: wings = False
        else: paths.append(save(body, name, dy))
        for e in exprs:
            ename = f'barvy/{orig}-{e}-{vzor}'
            e_rgb = move(raw(ename))
            mask = no_backdrop(eye_mask(pat_rgb, e_rgb, alpha), pat_rgb, e_rgb, alpha)
            shut = mask
            rgb, mask = vyrazy.layer(orig, e, pat_rgb, e_rgb, mask, vzor)
            if e == 'zavrene':
                # Pootevřené oko podle masky zavřeného oka, které se opravdu uloží: zdroj vzoru složený z těla mívá starší tvar víčka
                if e in (vyrazy.spec_of(orig, vzor) or {}).get('make', ()): shut = mask
                paths.append(save(np.dstack([pat_rgb, one_eye(shut, wink_main(sp, 5), f'{sp}-5' in WINK_ONE_PART) * alpha]), f'barvy/{orig}-{WINK}-{vzor}', dy, quality=84))
            paths.append(save(np.dstack([rgb, mask * alpha]), ename, dy, quality=84))
        if not exprs:
            # Vzor jen se zdrojem těla: výrazy, pootevřené oko a křídla z původních vrstev převedené do barev vzoru
            paths += pattern_layers(sp, vzor, body0, pat_rgb, dy, wings=not wings and not ONLY_EXPR)
        if wings:
            wname = f'barvy/{orig}-{WINGS}-{vzor}'
            frame_rgb = raw(wname)
            frame = owl_cutout(wname)
            w2 = align_frame(pat_rgb, frame_rgb, face)
            if w2 is not None:
                mv = lambda a, border: cv2.warpAffine(a, w2, a.shape[1::-1], flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=border)
                frame_rgb, frame = mv(frame_rgb, cv2.BORDER_REPLICATE), mv(frame, cv2.BORDER_CONSTANT)
            # Snímek vzoru je přebarvený původní snímek křídel: maska křídel z původního snímku (wing_layer), ne rozdíl vzoru proti
            # vzoru. Ten nechával okraj masky napříč křídly a ocasem, kde se průsvitně překrylo tělo a snímek (rozmazaná špička
            # ocasu pterodaktyla, 22. 12. 2026); takhle vrstva kryje přesně totéž co původní a sedí na jeho masku scény (Nest.maskArt)
            wm = wing_layer(orig, body0)[3]
            # Mezera mezi krkem a křídlem, kterou má původní snímek průhlednou, zůstala u vzoru vyplněná pozadím zdroje (archaeopteryx)
            n, holes = cv2.connectedComponents((owl_cutout(f'{orig}-{WINGS}')[..., 3] < 128).astype(np.uint8), connectivity=4)
            back = np.abs(frame_rgb.astype(np.float32) - np.median(frame_rgb[:8].reshape(-1, 3), axis=0)).max(axis=2) < 40
            for i in range(1, n):
                hole = holes == i
                if hole[0].any() or hole[:, 0].any() or hole.sum() < 200 or back[hole].mean() < 0.8: continue
                wm = wm * (1 - np.clip(cv2.GaussianBlur(cv2.dilate(hole.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 0.8), 0, 1))
            paths.append(save(np.dstack([frame[..., :3], frame[..., 3] * wm]), wname, dy, quality=82))
    return paths


def pattern_map(B, P, E, alpha, region, place=0.04, skip=None):
    """Barvy původní vrstvy převedené na vzor podle těla (RGB 0–255, 1024²): B = původní tělo, P = tělo vzoru (zarovnané),
    E = původní výraz nebo snímek křídel. Kde se E od B neliší, je výsledek P (i s kresbou vzoru). Jinde barva E (Lab, s polohou
    váženou place na pixel, ať víčko bere kůži z okolí) najde 16 nejbližších pixelů těla v okolí oblasti region a vezme průměr
    jejich barev ve vzoru, jas E proti nim zůstane (stín víčka). Barva, kterou tělo v okolí nemá (slza, ruměnec, jiskry v oku),
    a tmavě vínové čáry (řasy, obrys) zůstanou z E. Body těla ve skip (otevřené oko pod zavřeným víčkem) barvu nedávají."""
    from scipy.spatial import cKDTree
    ys, xs = np.nonzero(region)
    h, w = region.shape
    y0, y1, x0, x1 = max(0, ys.min() - 80), min(h, ys.max() + 81), max(0, xs.min() - 80), min(w, xs.max() + 81)
    lab = lambda a: cv2.cvtColor((a[y0:y1, x0:x1] / 255).astype(np.float32), cv2.COLOR_RGB2Lab)
    Bl, Pl, El = lab(B), lab(P), lab(E)
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32) * place
    pos = np.dstack([yy, xx])
    solid = alpha[y0:y1, x0:x1] > 200
    if skip is not None: solid = solid & ~(skip[y0:y1, x0:x1] & (np.abs(E - B).max(axis=2)[y0:y1, x0:x1] > 24))
    solid = np.flatnonzero(solid.ravel())
    pick = np.random.default_rng(0).choice(solid, min(len(solid), 60000), replace=False)
    keys = np.hstack([Bl.reshape(-1, 3)[pick], pos.reshape(-1, 2)[pick]])
    vals = Pl.reshape(-1, 3)[pick]
    diff = np.abs(E[y0:y1, x0:x1] - B[y0:y1, x0:x1]).max(axis=2)
    work = region[y0:y1, x0:x1] & (diff > 6)
    q = np.hstack([El[work], pos[work]])
    d, nb = cKDTree(keys).query(q, k=16)
    wt = 1 / (d + 2)
    wt /= wt.sum(axis=1, keepdims=True)
    mB = (keys[nb, :3] * wt[..., None]).sum(axis=1)
    mP = (vals[nb] * wt[..., None]).sum(axis=1)
    mapped = mP + (q[:, :3] - mB) * np.array([1, 0.5, 0.5], np.float32)
    novel = np.zeros(work.shape, np.float32)
    novel[work] = np.clip((d[:, 0] - 12) / 12, 0, 1)
    # Tmavě vínové čáry (řasy, víčko, obrys) zůstanou vždy z E: u černé salamandry je kůže skoro stejně tmavá jako čára
    novel = np.maximum(novel, outline(E[y0:y1, x0:x1]).astype(np.float32))
    novel = cv2.GaussianBlur(novel, (0, 0), 1)[work][:, None]
    out = Pl.copy()
    out[work] = mapped * (1 - novel) + q[:, :3] * novel
    rgb = cv2.cvtColor(out, cv2.COLOR_Lab2RGB) * 255
    c = np.clip((diff - 6) / 24, 0, 1)[..., None]
    res = P.copy()
    res[y0:y1, x0:x1] = P[y0:y1, x0:x1] * (1 - c) + rgb * c
    return res.clip(0, 255)


def pattern_layers(sp, vzor, body0, pat_rgb, dy, wings=True):
    """Výrazy, pootevřené oko a křídla vzoru bez vlastních zdrojů (21. 12. 2026): stejné masky jako původní vrstvy (owls,
    wing_layer), barvy z pattern_map. Dřív to byly kopie původních barev (hlava astrální wyverny při mrknutí tyrkysová).
    wings=False: vzor má vlastní snímek křídel (přebarvený původní, super vzácní tvorové od 22. 12. 2026), křídla dělá patterns."""
    orig = f'hnizdo-{sp}-5'
    alpha = body0[..., 3]
    B = raw(orig)
    paths = []
    for e in EXPRESSIONS:
        if not os.path.exists(src(f'{orig}-{e}')): continue
        E = expr_src(orig, e)
        m = eye_mask(B, E, alpha)
        # Zavřené a šťastné oči: barvy vzoru jen z kůže, ne z otevřeného oka těla (jinak zbyl v oblouku kus duhovky)
        eye = m > 0.5 if e in ('zavrene', 'stastne') else None
        rgb, m = vyrazy.layer(orig, e, pat_rgb, pattern_map(B, pat_rgb, E, alpha, m > 0.01, skip=eye), m, vzor)
        m = np.minimum(m, alpha / 255)
        if e == 'zavrene':
            w = one_eye(m, wink_main(sp, 5), f'{sp}-5' in WINK_ONE_PART, soft=vyrazy.own_spec(orig))
            if orig in WINK_ABOVE:
                w = w * np.clip((WINK_ABOVE[orig] - np.arange(m.shape[0], dtype=np.float32)) / 8 + 0.5, 0, 1)[:, None]
            paths.append(save(np.dstack([pat_rgb, w * alpha]), f'barvy/{orig}-{WINK}-{vzor}', dy, quality=84))
        paths.append(save(np.dstack([rgb, m * alpha]), f'barvy/{orig}-{e}-{vzor}', dy, quality=84))
    if wings and os.path.exists(src(f'{orig}-{WINGS}')):
        frame_rgb, walpha, _, _ = wing_layer(orig, body0)
        rgb = pattern_map(B, pat_rgb, frame_rgb, alpha, walpha > 2.5, place=0)
        paths.append(save(np.dstack([rgb, walpha]), f'barvy/{orig}-{WINGS}-{vzor}', dy, quality=82))
    return paths


def eye_region(body_rgb, base):
    """Oči a kořen zobáku (1024², bool): rozdíl těla proti zavřeným očím, konvexní obal rozšířený o pár pixelů."""
    closed = raw(f'{base}-zavrene')
    eyes = (np.abs(closed - body_rgb).max(axis=2) > 40).astype(np.uint8)
    eyes = cv2.morphologyEx(eyes, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    hull = np.zeros_like(eyes)
    if any(f'-{sp}-' in f'{base}-' for sp in EYE_GROUPS):
        # Dvě hlavy (amfisbaena): obal zvlášť pro oči každé hlavy, jinak by pruh mezi hlavami vyřízl křídla, která jím vedou
        count, labels = cv2.connectedComponents(cv2.dilate(eyes, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (121, 121))))
        groups = [cv2.findNonZero(((labels == i) & (eyes > 0)).astype(np.uint8)) for i in range(1, count)]
    else:
        if any(f'-{sp}-' in f'{base}-' for sp in WING_FOLDS):
            # Pár pixelů odlišných daleko od očí (labuť 3 na křídle, kakadu 4 na chocholce) by obal protáhlo přes křídla
            _, labels = cv2.connectedComponents(cv2.dilate(eyes, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))))
            size = np.bincount(labels[eyes > 0], minlength=2)
            eyes = eyes * (size[labels] >= size.max() * 0.08)
        groups = [cv2.findNonZero(eyes)]
    for pts in groups:
        if pts is not None: cv2.fillConvexPoly(hull, cv2.convexHull(pts), 1)
    return cv2.dilate(hull, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))) > 0


# Šťastné oči mění i místo mimo oči (obočí slepice, žlutý koutek zobáku papuchalka): vrstva křídel ho tam nesmí překreslit tělem, protože
# protřepání jde vždy se šťastnýma očima
WING_SMILE = ('hnizdo-slepice-3', 'hnizdo-papuchalk-4')
# Totéž pro jedno místo: čára brady velké hlavy amfisbaeny 3, kterou trochu mění i zavřené oči. Kruhy (x, y, poloměr) ve zdroji 1024²
WING_FACE = {'hnizdo-kane-2': [(592, 552, 46)], 'hnizdo-amfisbaena-3': [(323, 538, 14)], 'hnizdo-parukarka-5': [(534, 232, 34), (534, 286, 36)],
             'hnizdo-mlynarik-2': [(620, 570, 22)], 'hnizdo-mlynarik-5': [(648, 480, 26)]}


def smile_region(body_rgb, base):
    """Místa hlavy, která mění výraz stastne (1024², bool), s okrajem."""
    d = (np.abs(expr_src(base, 'stastne') - body_rgb).max(axis=2) > 40).astype(np.uint8)
    d = cv2.morphologyEx(d, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    return cv2.dilate(d, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))) > 0


# Tvorové s víc hlavami, jejichž oči se berou po skupinách (eye_region)
EYE_GROUPS = ('amfisbaena',)


def align_frame(body_rgb, frame_rgb, face):
    """Afinní posun snímku křídel na tělo podle obličeje (ECC). Generátor občas celý obrázek o pár pixelů posune nebo zvětší;
    použije se jen tehdy, když tím obličej sedí zřetelně lépe (jinak by interpolace zbytečně rozmazala)."""
    gray = lambda a: cv2.GaussianBlur(cv2.cvtColor(a, cv2.COLOR_RGB2GRAY) / 255, (0, 0), 2)
    ys, xs = np.nonzero(face)
    zone = np.zeros(face.shape, np.uint8)
    zone[max(0, ys.min() - 80):ys.max() + 80, max(0, xs.min() - 80):xs.max() + 80] = 1
    warp = np.eye(2, 3, dtype=np.float32)
    try:
        _, warp = cv2.findTransformECC(gray(body_rgb), gray(frame_rgb), warp, cv2.MOTION_AFFINE,
                                       (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), zone, 5)
    except cv2.error:
        return None
    moved = cv2.warpAffine(frame_rgb, warp, frame_rgb.shape[1::-1], flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    before = np.abs(body_rgb - frame_rgb).max(axis=2)[zone > 0].mean()
    after = np.abs(body_rgb - moved).max(axis=2)[zone > 0].mean()
    return warp if before > 8 and after < before * 0.75 else None


# Vrstvy křídel, ve kterých nová pera leží přes podobně zbarvené složené křídlo těla (rozdíl barvy pod prahem wing_mask, takže
# by tam zůstalo vidět tělo): mnohoúhelník v pixelech zdroje (1024²), který do masky křídel patří vždy.
# Snímky křídel, ve kterých krémový okraj samolepky vede přes tělo (krk amfisbaeny se oproti tělu posunul): na kartě se
# vrstva kreslí přes tělo bez masky a krémový pruh by přes krk zůstal (docs/obrazky/86-myticti-tvorove.md)
WING_BODY_SHOWS = ()
# Složená křídla těla, která přesahují obrys tvora ve snímku s roztaženými křídly (docs/obrazky/104-wyverna-slozena-kridla.md
# a 107-kridla-tvoru.md): v masce křídel platí snímek celý, i s krémovým okrajem samolepky a průhledným pozadím. Složené křídlo těla schová
# ve scéně i na kartě maska -kridla-scena (nest-card.js, wingedBody).
WING_FOLDS = ('brylaty-5', 'virginsky-5', 'americky-5', 'wyverna', 'amfisbaena', 'kokatrice', 'husa', 'dracek', 'kolibrik', 'cap', 'papuchalk', 'tukan', 'kos', 'labut', 'kakadu', 'pelikan', 'slepice', 'pterodaktyl', 'albatros', 'hipogryf', 'vazka', 'vlastovka', 'plamenak', 'sykora', 'vrabec', 'kachna', 'lednacek', 'ara', 'pav', 'havran', 'krkavec', 'garuda', 'aruna', 'cikavac', 'alkoun', 'tlustozoby', 'kvesal', 'mandelik', 'mandarinka', 'drozd', 'cetie', 'tinama', 'sokol', 'kulik', 'vlhovec', 'yatagarasu', 'archaeopteryx', 'dudek', 'vlha', 'modrinka', 'penkava', 'parukarka', 'mlynarik', 'zvonek', 'cizek', 'dlask', 'krivka', 'brkoslav', 'kralicek', 'kane', 'orel', 'zluva', 'spacek', 'strizlik', 'ohnivak', 'bennu', 'kejhal', 'cheprer', 'motyl')
# Zdroje křídel, které jsou už usazené přesně na těle (docs/obrazky/111): dorovnání podle obličeje by je jen posunulo, protože
# roztažené křídlo za zobákem měření mate (havran a krkavec ve fázi 5 měli dvojí chodidla)
WING_SEATED = ('brylaty-5', 'virginsky-5', 'americky-5', 'alkoun-3', 'alkoun-4', 'havran', 'krkavec', 'garuda', 'aruna', 'cikavac', 'sokol-5', 'drozd-5', 'kulik-4', 'tinama-3', 'cetie-3', 'yatagarasu', 'dudek', 'vlha', 'modrinka', 'penkava', 'parukarka', 'mlynarik', 'zvonek', 'cizek', 'dlask', 'krivka', 'brkoslav', 'kralicek', 'kane', 'orel', 'zluva', 'spacek', 'strizlik', 'ohnivak', 'bennu', 'kejhal', 'cheprer', 'motyl')
# Křídlo těsně za okem: vyhlazený kraj obrysu hlavy (průhlednost nad 85 %) patří ještě hlavě, jinak by vrstva křídel sahala na kraj oka
WING_EYE = ('hnizdo-vazka-4',)
# Snímky křídel nakreslené znovu na stejné tělo (docs/obrazky/107-kridla-tvoru.md): do masky křídel patří i malé rozdíly barvy, takže ze
# složeného křídla těla nic neprosvítá a mnohoúhelník ve WING_FORCE není potřeba. Kreslí se s neutrálním tmavým obrysem (dark_any).
WING_FINE = ('brylaty-5', 'virginsky-5', 'americky-5', 'amfisbaena', 'kokatrice', 'husa', 'dracek', 'kolibrik', 'cap', 'papuchalk', 'tukan', 'kos', 'labut', 'kakadu', 'pelikan', 'slepice', 'pterodaktyl', 'albatros', 'hipogryf', 'vazka', 'vlastovka', 'plamenak', 'sykora', 'vrabec', 'kachna', 'lednacek', 'ara', 'pav', 'havran', 'krkavec', 'garuda', 'aruna', 'cikavac', 'alkoun', 'tlustozoby', 'kvesal', 'mandelik', 'mandarinka', 'drozd', 'cetie', 'tinama', 'sokol', 'kulik', 'vlhovec', 'yatagarasu', 'archaeopteryx', 'dudek', 'vlha', 'modrinka', 'penkava', 'parukarka', 'mlynarik', 'zvonek', 'cizek', 'dlask', 'krivka', 'brkoslav', 'kralicek', 'kane', 'orel', 'zluva', 'spacek', 'strizlik', 'ohnivak', 'bennu', 'kejhal', 'cheprer', 'motyl')
# Wyverna: celé složené křídlo těla (kosti a blána jsou podobně tmavé jako bok pod nimi, jinak by z křídla zůstal dráp a spodní hrana).
# Holub ve fázi 4: bílý proužek letek složeného křídla nad kořenem ocasu (docs/obrazky/99-novi-bezni-ptaci.md).
WING_FORCE = {'hnizdo-holub-4-kridla': [(240, 630), (430, 630), (430, 695), (330, 725), (235, 750)],
              'hnizdo-wyverna-2-kridla': [(372, 520), (372, 610), (398, 632), (455, 642), (540, 700), (630, 712), (690, 700), (830, 640), (830, 605),
                                          (760, 575), (724, 520), (620, 468), (570, 440), (515, 445), (470, 500), (410, 514)],
              'hnizdo-wyverna-3-kridla': [(660, 570), (655, 612), (630, 640), (590, 636), (530, 655), (492, 690), (440, 708), (240, 690), (225, 655),
                                          (290, 615), (285, 575), (400, 512), (535, 490), (590, 500)],
              'hnizdo-wyverna-4-kridla': [(366, 486), (358, 540), (378, 578), (418, 578), (460, 612), (500, 628), (545, 616), (590, 660), (655, 680),
                                          (712, 714), (840, 735), (955, 735), (960, 690), (870, 660), (800, 625), (740, 560), (670, 520), (590, 480),
                                          (505, 452), (455, 446)],
              'hnizdo-wyverna-5-kridla': [(682, 450), (660, 430), (600, 420), (548, 444), (425, 470), (318, 560), (265, 650), (200, 695), (205, 730),
                                          (330, 732), (370, 716), (410, 690), (470, 702), (520, 672), (535, 630), (600, 595), (612, 545), (680, 515)]}


def wing_mask(body_rgb, frame_rgb, body_alpha, frame_alpha, face, force=None, head=None, fine=False):
    """Měkká maska změněných křídel (0–1, 1024²): velké souvislé změny barvy nebo obrysu (tenké čáry z drobného překreslení pryč),
    nikdy oči a kořen zobáku (výrazy pod křídly zůstanou vidět). force = mnohoúhelník z WING_FORCE, který patří do masky vždy. head = maska scény těla
    (WING_FOLDS): oči se vynechají jen uvnitř obrysu, vzdálené křídlo těsně za hlavou zůstane celé. fine = i malé rozdíly (WING_FINE)."""
    blur = lambda a: cv2.GaussianBlur(a, (0, 0), 1.5)
    d = np.abs(blur(body_rgb) - blur(frame_rgb)).max(axis=2)
    da = np.abs(body_alpha - frame_alpha)
    ch = ((d > (24 if fine else 45)) & ((body_alpha > 128) | (frame_alpha > 128)) | (da > 128)).astype(np.uint8)
    ch = cv2.morphologyEx(ch, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7) if fine else (11, 11)))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(ch)
    m = np.isin(labels, [i for i in range(1, count) if stats[i, cv2.CC_STAT_AREA] >= (300 if fine else 1500)]).astype(np.uint8)
    if fine:
        # Slabé, ale souvislé rozdíly (vínový obrys složeného křídla na černém peří, bílé křídlo na bílém břiše)
        soft4 = lambda a: cv2.GaussianBlur(a.astype(np.float32), (0, 0), 4)
        weak = (np.abs(soft4(body_rgb) - soft4(frame_rgb)).max(axis=2) > 9) & (body_alpha > 128) & (frame_alpha > 128)
        count, labels, stats, _ = cv2.connectedComponentsWithStats(weak.astype(np.uint8))
        m |= np.isin(labels, [i for i in range(1, count) if stats[i, cv2.CC_STAT_AREA] >= 300]).astype(np.uint8)
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    if force: cv2.fillPoly(m, [np.array(force, np.int32)], 1)
    filled = np.zeros_like(m)
    contours, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(filled, contours, -1, 1, -1)
    soft = lambda a: cv2.GaussianBlur(a.astype(np.float32), (0, 0), 5)
    if head is not None: return soft(filled) * (1 - np.clip(2 * soft(cv2.dilate(face.astype(np.uint8), np.ones((9, 9), np.uint8))), 0, 1) * head)
    filled[face] = 0
    return soft(filled)


def wing_frame(base, body, dy):
    name = f'{base}-{WINGS}'
    frame_rgb, alpha, scene, _ = wing_layer(base, body)
    white = lambda a: np.dstack([np.full_like(a, 255)] * 3 + [a * 255])
    for q in (82, 74, 66):  # vrstva křídel do 40 kB (hlídá tests/hnizdo-art.test.js), velká křídla o stupeň úsporněji
        layer = save(np.dstack([frame_rgb, alpha]), name, dy, quality=q)
        if os.path.getsize(layer) < 39000: break
    paths = [layer, save(white(scene), f'{name}-scena', dy, quality=80)]
    return paths


def wing_layer(base, body):
    """Snímek protřepání (<tělo>-kridla.png, docs/OBRAZKY.md č. 930–981): vrstva jen se změněnými křídly přes tělo (jinde průhledná)
    a vlastní maska scény celé sovy s křídly (křídla sahají za obrys těla). Mimo křídla je maska scény přesně maska těla, takže
    při protřepání se mimo křídla nic nepohne ani o pixel; oči a výrazy zůstanou z těla. Čtvrtá hodnota je maska křídel (0–1),
    podle které se dělá i snímek křídel vzoru (patterns)."""
    name = f'{base}-{WINGS}'
    body_rgb = raw(base)
    frame_rgb = raw(name)
    frame = owl_cutout(name)
    face = eye_region(body_rgb, base)
    warp = None if any(f'-{sp}-' in f'{base}-' for sp in WING_SEATED) else align_frame(body_rgb, frame_rgb, face)
    if warp is not None:
        move = lambda arr, border: cv2.warpAffine(arr, warp, arr.shape[1::-1], flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=border)
        frame_rgb = move(frame_rgb, cv2.BORDER_REPLICATE)
        frame = move(frame, cv2.BORDER_CONSTANT)
        print(f'  {name}: zarovnání {np.round(warp, 3).tolist()}')
    if base in WING_SMILE: face = face | smile_region(body_rgb, base)
    # Stejné vyplnění krémových mezer jako u masky těla (save_scene), jinak by se maska mimo křídla lišila od těla
    cream = cream_flood(base)
    da = base in DARK_OUTLINE
    fine = any(f'-{sp}-' in f'{base}-' for sp in WING_FINE)
    scene_b = scene_alpha(body[..., :3], body[..., 3], cream=cream, dark_any=da, pockets=CREAM_POCKETS.get(base, ()), seals=OUTLINE_SEALS.get(base, ()),
                          limit=LIGHT_OUTLINE.get(base, 120), dosah=SCENE_REACH_OF.get(base, SCENE_REACH))   # vyčištěné tělo, stejně jako save_scene
    scene_f = scene_alpha(frame_rgb, frame[..., 3], cream=cream_flood(name), dark_any=da or fine, pockets=CREAM_POCKETS.get(base, ()), seals=OUTLINE_SEALS.get(f'{base}-kridla', OUTLINE_SEALS.get(base, ())), limit=LIGHT_OUTLINE.get(base, 120), dosah=SCENE_REACH_OF.get(name, SCENE_REACH))
    folds = any(f'-{sp}-' in f'{base}-' for sp in WING_FOLDS)
    m = wing_mask(body_rgb, frame_rgb, body[..., 3], frame[..., 3], face, WING_FORCE.get(name),
                  np.minimum(scene_b * 1.18, 1) if base in WING_EYE else scene_b if folds else None, fine)
    for x, y, r in WING_FACE.get(base, []):
        spot = cv2.circle(np.zeros(m.shape, np.float32), (x, y), r, 1, -1)
        m = m * (1 - cv2.GaussianBlur(spot, (0, 0), 3))
    if any(f'-{sp}-' in f'{base}-' for sp in WING_BODY_SHOWS):
        # Krémový okraj samolepky a pozadí snímku (mimo obrys křídel) přes tělo i jeho krémový okraj: vrstva je tam průhledná
        # a ukáže se tělo
        keep = 1 - cv2.GaussianBlur((1 - scene_f) * (body[..., 3] / 255), (0, 0), 1)
        # Velké plochy barvy pozadí (#2d3034), které výřez nechal (mezera mezi krkem a křídlem bez celého krémového lemu); tenké
        # tmavé stíny mezi pery zúžení smaže
        bg = (np.abs(frame_rgb - np.array([45, 48, 52])).max(axis=2) < 14).astype(np.uint8)
        bg = cv2.morphologyEx(bg, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
        count, labels, stats, _ = cv2.connectedComponentsWithStats(bg)
        bg = np.isin(labels, [i for i in range(1, count) if stats[i, cv2.CC_STAT_AREA] >= 400]).astype(np.uint8)
        keep = keep * (1 - cv2.GaussianBlur(cv2.dilate(bg, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1))
        # Kde je vrstva průhledná, je vidět tělo (nebo nic): maska scény tam patří tělu, jinak by scéna svítila v mezeře bez peří
        scene_f = scene_f * keep + scene_b * (1 - keep)
    else: keep = 1
    layer = m * keep
    alpha = frame[..., 3] * layer
    if FAR_EYE.get(base, (0, 0, {}))[2].get('kridla'):
        # Protřepání křídel jde vždy se šťastnýma očima (nest-pece-ui.js, reakce kridla), vzdálené oko zakryté ve stastne kůží
        # (FAR_EYE) nesmí snímek křídel znovu otevřít: v kruhu oka je vrstva průhledná tam, kde snímek kreslí hlavu jako tělo
        # (ukáže se výraz pod ní). Křídlo, které ve snímku leží před hlavou nebo za ní, zůstane (liší se od těla)
        blur = lambda a: cv2.GaussianBlur(a, (0, 0), 1.5)
        same = (np.abs(blur(body_rgb) - blur(frame_rgb)).max(axis=2) < 45).astype(np.float32)
        show = 1 - far_eye(base, alpha.shape, grow=6) * cv2.GaussianBlur(same, (0, 0), 2)
        alpha = alpha * show
    return frame[..., :3], alpha, scene_b * (1 - m) + scene_f * m, layer


def flood_outside(barrier):
    im = Image.fromarray(((~barrier) * 255).astype(np.uint8)).copy()
    ImageDraw.floodfill(im, (3, 3), 128)
    return np.asarray(im) == 128


def outline(a, limit=120):
    """Tmavě vínový obrys a čáry kresby (pozadí #2d3034 je také tmavé, ale není do červena; modrý vzor má jasnou modrou složku)."""
    return (a.max(axis=2) < limit) & (a[..., 0] - a[..., 1] > 20)


# Druhy/fáze se studeným tmavým obrysem (kolibrik-2 má obrys ~[76, 82, 85], R - G = -7, takže ho vínová podmínka nezachytí)
DARK_OUTLINE = ('hnizdo-kolibrik-2', 'hnizdo-kolibrik-3', 'hnizdo-kolibrik-4', 'hnizdo-kolibrik-5', 'hnizdo-straka-5', 'hnizdo-strakapoud-5',
                'hnizdo-virginsky-5', 'hnizdo-amfisbaena-5', 'hnizdo-kokatrice-5',
                # 23. 12. 2026: maska scény ukousla obrys, který je skoro šedý (páv 2 měl otrhaný ocas a chocholku, amfisbaena 2 až 4
                # malou hlavu na ocase bez obrysu čenichu, krtník 4 a ara holé špičky bodlin a peří)
                'hnizdo-pav-1', 'hnizdo-pav-2', 'hnizdo-amfisbaena-2', 'hnizdo-amfisbaena-3', 'hnizdo-amfisbaena-4', 'hnizdo-ara-1',
                'hnizdo-ara-2', 'hnizdo-krtnik-4', 'hnizdo-papuchalk-1', 'hnizdo-pelikan-1', 'hnizdo-vazka-2', 'hnizdo-vazka-3',
                'hnizdo-labut-1', 'hnizdo-labut-3', 'hnizdo-naga-4', 'hnizdo-golias-4', 'hnizdo-tesarik-5', 'hnizdo-vazka-4',
                'hnizdo-kokatrice-2',
                # 24. 12. 2026: černí ptáci mají obrys i peří skoro šedé, maska jim okusovala prsty, ocas a zobák
                'hnizdo-havran-1', 'hnizdo-havran-2', 'hnizdo-havran-3', 'hnizdo-havran-4', 'hnizdo-havran-5',
                'hnizdo-krkavec-1', 'hnizdo-krkavec-2', 'hnizdo-krkavec-3', 'hnizdo-krkavec-4', 'hnizdo-krkavec-5',
                'hnizdo-cikavac-1', 'hnizdo-cikavac-2', 'hnizdo-cikavac-3', 'hnizdo-cikavac-4', 'hnizdo-cikavac-5',
                'hnizdo-penkava-1', 'hnizdo-penkava-2', 'hnizdo-penkava-3', 'hnizdo-penkava-4', 'hnizdo-penkava-5',
                'hnizdo-parukarka-1', 'hnizdo-parukarka-2', 'hnizdo-parukarka-3', 'hnizdo-parukarka-4', 'hnizdo-parukarka-5',
                'hnizdo-mlynarik-1', 'hnizdo-mlynarik-2', 'hnizdo-mlynarik-3', 'hnizdo-mlynarik-4', 'hnizdo-mlynarik-5',
                'hnizdo-zvonek-1', 'hnizdo-zvonek-2', 'hnizdo-zvonek-3', 'hnizdo-zvonek-4', 'hnizdo-zvonek-5',
                'hnizdo-cizek-1', 'hnizdo-cizek-2', 'hnizdo-cizek-3', 'hnizdo-cizek-4', 'hnizdo-cizek-5',
                'hnizdo-dlask-1', 'hnizdo-dlask-2', 'hnizdo-dlask-3', 'hnizdo-dlask-4', 'hnizdo-dlask-5',
                'hnizdo-krivka-1', 'hnizdo-krivka-2', 'hnizdo-krivka-3', 'hnizdo-krivka-4', 'hnizdo-krivka-5',
                'hnizdo-brkoslav-1', 'hnizdo-brkoslav-2', 'hnizdo-brkoslav-3', 'hnizdo-brkoslav-4', 'hnizdo-brkoslav-5',
                'hnizdo-kralicek-1', 'hnizdo-kralicek-2', 'hnizdo-kralicek-3', 'hnizdo-kralicek-4', 'hnizdo-kralicek-5',
                'hnizdo-zluva-1', 'hnizdo-zluva-2', 'hnizdo-zluva-3', 'hnizdo-zluva-4', 'hnizdo-zluva-5',
                'hnizdo-spacek-1', 'hnizdo-spacek-2', 'hnizdo-spacek-3', 'hnizdo-spacek-4', 'hnizdo-spacek-5',
                'hnizdo-strizlik-1', 'hnizdo-strizlik-2', 'hnizdo-strizlik-3', 'hnizdo-strizlik-4', 'hnizdo-strizlik-5',
                # 25. 12. 2026: Lochneska má obrys tmavě zelenošedý
                'hnizdo-lochneska-1', 'hnizdo-lochneska-3', 'hnizdo-lochneska-4',
                # 25. 12. 2026: tmavé peří a studený obrys nových ptáků
                'hnizdo-alkoun-1', 'hnizdo-alkoun-2', 'hnizdo-alkoun-3', 'hnizdo-alkoun-4', 'hnizdo-alkoun-5',
                'hnizdo-drozd-4', 'hnizdo-drozd-5', 'hnizdo-emu-3', 'hnizdo-emu-4', 'hnizdo-emu-5',
                'hnizdo-sokol-3', 'hnizdo-sokol-4', 'hnizdo-sokol-5', 'hnizdo-kulik-4', 'hnizdo-kulik-5',
                'hnizdo-vlhovec-4', 'hnizdo-vlhovec-5',
                # 27. 12. 2026: tmavý obrys yatagarasu, mloka a pralesničky barvířské
                'hnizdo-yatagarasu-1', 'hnizdo-yatagarasu-2', 'hnizdo-yatagarasu-3', 'hnizdo-yatagarasu-4', 'hnizdo-yatagarasu-5',
                'hnizdo-mlok-2', 'hnizdo-mlok-3', 'hnizdo-mlok-4', 'hnizdo-mlok-5',
                'hnizdo-barvirska-1', 'hnizdo-barvirska-2', 'hnizdo-barvirska-3', 'hnizdo-barvirska-4', 'hnizdo-barvirska-5')
# Světlejší obrys, než bere podmínka (největší složka barvy do 120): růžový obrys ploutve axolotla a hlava dospělé želvičky
# prosvícená prskavkou, u achátového vejce obrys vedle odlesku. Hodnota = nová mez pro druh a fázi
LIGHT_OUTLINE = {**{f'hnizdo-{n}-{i}': 170 for n in ('kane', 'orel', 'leguan') for i in range(1, 6)},
                 'hnizdo-axolotl-1': 195, 'hnizdo-axolotl-2': 195, 'hnizdo-axolotl-3': 195, 'hnizdo-axolotl-4': 195, 'hnizdo-axolotl-5': 195, 'hnizdo-zelvicka-5': 160, 'vejce-achatove': 160,
                 # kapr koi: ploutve mají obrys světlejší, hnědorůžový, a tenký, maska je bez toho okousala
                 'hnizdo-koi-1': 205, 'hnizdo-koi-2': 205, 'hnizdo-koi-3': 205, 'hnizdo-koi-4': 225, 'hnizdo-koi-5': 205,
                 # zvonek, čížek a dlask (30. 12. 2026): teplý hnědavý obrys světlejší než 120
                 'hnizdo-zvonek-1': 170, 'hnizdo-zvonek-2': 170, 'hnizdo-zvonek-3': 170, 'hnizdo-zvonek-4': 170, 'hnizdo-zvonek-5': 170,
                 'hnizdo-cizek-1': 170, 'hnizdo-cizek-2': 170, 'hnizdo-cizek-3': 170, 'hnizdo-cizek-4': 170, 'hnizdo-cizek-5': 170,
                 'hnizdo-dlask-1': 190, 'hnizdo-dlask-2': 190, 'hnizdo-dlask-3': 190, 'hnizdo-dlask-4': 190, 'hnizdo-dlask-5': 190,
                 # křivka, brkoslav a králíček (30. 12. 2026): teplý hnědavý obrys světlejší než 120
                 'hnizdo-krivka-1': 170, 'hnizdo-krivka-2': 170, 'hnizdo-krivka-3': 170, 'hnizdo-krivka-4': 170, 'hnizdo-krivka-5': 170,
                 'hnizdo-brkoslav-1': 170, 'hnizdo-brkoslav-2': 170, 'hnizdo-brkoslav-3': 170, 'hnizdo-brkoslav-4': 170, 'hnizdo-brkoslav-5': 170,
                 'hnizdo-kralicek-1': 170, 'hnizdo-kralicek-2': 170, 'hnizdo-kralicek-3': 170, 'hnizdo-kralicek-4': 170, 'hnizdo-kralicek-5': 170,
                 # žluva, špaček a střízlík (31. 12. 2026): vínový obrys místy světlejší než 120
                 'hnizdo-zluva-1': 170, 'hnizdo-zluva-2': 170, 'hnizdo-zluva-3': 170, 'hnizdo-zluva-4': 170, 'hnizdo-zluva-5': 170,
                 'hnizdo-spacek-1': 170, 'hnizdo-spacek-2': 170, 'hnizdo-spacek-3': 170, 'hnizdo-spacek-4': 170, 'hnizdo-spacek-5': 170,
                 'hnizdo-strizlik-1': 170, 'hnizdo-strizlik-2': 170, 'hnizdo-strizlik-3': 170, 'hnizdo-strizlik-4': 170, 'hnizdo-strizlik-5': 170}


# Krémová mezera mezi nohama uzavřená obrysem ze všech stran a bez průhledné díry (prsty zadní nohy se dotýkají přední): bod uvnitř mezery
# ve zdroji (px 1024), stejný pro tělo i křídla fáze. Maska scény mezeru vyřízne celou (docs/obrazky/99-novi-bezni-ptaci.md)
CREAM_POCKETS = {'hnizdo-stehlik-2': [(540, 795)], 'hnizdo-stehlik-3': [(550, 797)], 'hnizdo-sojka-3': [(537, 769)], 'hnizdo-strakapoud-2': [(545, 787)],
                 'hnizdo-strakapoud-3': [(563, 787)], 'hnizdo-holub-2': [(503, 820)], 'hnizdo-holub-3': [(537, 842)], 'hnizdo-holub-4': [(521, 752)],
                 'hnizdo-brhlik-3': [(533, 778)], 'hnizdo-postolka-2': [(548, 806)], 'hnizdo-postolka-3': [(563, 768)],
                 'hnizdo-postolka-4': [(540, 715)], 'hnizdo-stehlik-1': [(537, 832)], 'hnizdo-strakapoud-4': [(560, 692)],
                 'hnizdo-penkava-2': [(500, 817)], 'hnizdo-penkava-3': [(520, 793)], 'hnizdo-penkava-4': [(480, 785)], 'hnizdo-penkava-5': [(516, 777)]}

# Mezery v obrysu, kudy by krémový okraj protekl do těla (chomáče prachového peří poštolky ve fázi 3 mají mezi špičkami přerušenou linku
# a bílá hruď má barvu okraje; bílá pera vzdáleného křídla strakapouda ve fázi 5 jdou u špičky až k okraji): úsečky ve zdroji
# (px 1024), které obrys pro masku scény dotáhnou (kresba se nemění). Jméno fáze platí pro tělo i křídla, jméno s -kridla jen pro křídla
OUTLINE_SEALS = {
    # Čínský drak 4 (30. 12. 2026): vous u tlamy má v obrysu mezírku, maska jím protekla a smazala ho
    'hnizdo-cinskydrak-4': [((865, 515), (871, 526)), ((871, 526), (873, 540)), ((870, 510), (877, 518)), ((877, 518), (881, 532)), ((931, 612), (934, 625)), ((934, 625), (931, 642))],'hnizdo-postolka-3': [((423, 200), (434, 199)), ((418, 222), (415, 228)), ((645, 147), (650, 147)), ((668, 132), (663, 155)), ((787, 483), (766, 484))],
                 'hnizdo-strakapoud-5-kridla': [((618, 674), (642, 678))],
                 'hnizdo-kvesal-4': [((530, 823), (552, 825))], 'hnizdo-mandelik-4': [((752, 556), (760, 549)), ((760, 549), (765, 530))]}


def scene_alpha(a, alpha, rim=None, cream=False, dark_any=False, hole_cream=True, pockets=(), seals=(), line=None, limit=120, dosah=SCENE_REACH):
    """Průhlednost pro scénu (0–1, 1024²): uvnitř vnějšího kraje tmavého obrysu, bez krémového okraje, zúžená o SCENE_INSET a vyhlazená.
    a = zdroj (RGB), alpha = průhlednost vyříznuté samolepky (díry v ní zůstanou průhledné). rim = cílová tloušťka obrysu (px zdroje):
    silnější obrys se zúžením masky ztenčí (vejce, skořápky), jinak zůstane celý. cream = krémové mezery mezi bodlinami (SCENE_CREAM_FLOOD)
    patří k okolí, i když jsou hlouběji než SCENE_REACH. pockets = uzavřené mezery z CREAM_POCKETS (jen s cream),
    seals = úsečky, které dotáhnou přerušený obrys (OUTLINE_SEALS), line = známá tloušťka obrysu místo měřené (EGG_LINE),
    limit = mez světlosti obrysu (LIGHT_OUTLINE)."""
    dark = ((a.max(axis=2) < limit) & (alpha > 128)) if dark_any else outline(a, limit)
    if seals:
        seal = np.zeros(dark.shape, np.uint8)
        for p, q in seals: cv2.line(seal, p, q, 1, 3)
        dark = dark | (seal > 0)
    # Krémový okraj je asi 11 px široký, za ním obrys asi 9 px: výplň od okraje smí jen do SCENE_REACH pixelů od průhledného okolí,
    # takže mezerou v obrysu (bývá u peří) do těla neproteče
    reach = cv2.distanceTransform((alpha > 128).astype(np.uint8), cv2.DIST_L2, 5) > dosah
    barrier = dark | reach
    outside = flood_outside(barrier)
    if cream:
        # Krémová plocha (světlá, teplá: R ≥ G, G ≥ B; mátové bříško má G nad R) spojená s okolím přes krémové pixely. Okolí je
        # i průhledná díra (hole_cream, od 21. 12. 2026): krémový lem mezery mezi křídlem a krkem amfisbainy vede k ní, ne ven
        R, G, B = a[..., 0], a[..., 1], a[..., 2]
        warm = ((a.min(axis=2) > 150) & (R >= G - 4) & (G >= B)).astype(np.uint8)
        if seals: warm[seal > 0] = 0
        count, labels = cv2.connectedComponents(warm, connectivity=8)
        near = (outside | (alpha < 128)) if hole_cream else outside
        touch = np.unique(labels[(cv2.dilate(near.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & (warm > 0)])
        outside |= np.isin(labels, touch[touch > 0])
        for x, y in pockets:
            # Nejbližší krémový pixel u bodu (do 14 px): celá jeho plocha je mezera
            yy, xx = np.nonzero(labels[y - 14:y + 15, x - 14:x + 15])
            if not len(yy): continue
            i = np.argmin((yy - 14) ** 2 + (xx - 14) ** 2)
            hole = (labels == labels[y - 14 + yy[i], x - 14 + xx[i]]).astype(np.uint8)
            # Drobná mezera (stehlík ve fázi 1, 16 x 7 px) je skoro celá z měkkého okraje, který by zůstal svítit: vyřízne se i s ním
            if hole.sum() < 90: hole = cv2.dilate(hole, np.ones((7, 7), np.uint8))
            outside |= hole > 0
    # Uzavřené mezery mezi obrysy (mezi nohama, pod křídlem): krémový lem kolem průhledné díry, nebo krémový záliv okraje, který
    # rozšířená bariéra odřízla od venku (od venku ho dělí jen pár pixelů, ne celý obrys)
    count, labels, stats, _ = cv2.connectedComponentsWithStats((~barrier & ~outside).astype(np.uint8), connectivity=4)
    clear = alpha < 128
    near_out = cv2.dilate(outside.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    for i in range(1, count):
        x, y, w, h, area = stats[i]
        comp = labels[y:y + h, x:x + w] == i
        if clear[y:y + h, x:x + w][comp].mean() > 0.15 or (area < 6000 and cream_ratio(a[y:y + h, x:x + w][comp]) > 0.5 and near_out[y:y + h, x:x + w][comp].any()):
            outside[y:y + h, x:x + w] |= comp
    # Drobné výběžky pryč
    solid = cv2.morphologyEx((~outside).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    inner = cv2.distanceTransform(solid, cv2.DIST_L2, 5)
    inset = SCENE_INSET
    if rim:
        # Průměrná tloušťka obrysu = tmavé pixely v pásu podél kraje / délka kraje
        contours, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        length = sum(cv2.arcLength(c, True) for c in contours)
        width = line or (dark & (inner > 0) & (inner < 40)).sum() / max(length, 1)
        inset += max(0.0, width - rim)
        print(f'  obrys {width:.1f} px, maska zúžená o {inset:.1f} px')
    soft = cv2.GaussianBlur((inner > inset).astype(np.float32), (0, 0), 1.1)
    return soft * (alpha / 255)


def cream_ratio(px):
    """Podíl skoro krémových pixelů (světlé, teplé, málo syté) – krémový okraj samolepky."""
    return ((px.min(axis=1) > 175) & (px[:, 0] >= px[:, 2])).mean()


def save_scene(a, alpha, name, dy, rim=None):
    """Maska scény: bílá s průhledností scene_alpha (jen průhlednost se používá)."""
    m = scene_alpha(a, alpha, rim, cream=name in EGG_CREAM or (name not in SCENE_FLOOD_OFF and any(f'-{sp}-' in name for sp in SCENE_CREAM_FLOOD)), dark_any=name in DARK_OUTLINE,
                    pockets=CREAM_POCKETS.get(name, ()), seals=OUTLINE_SEALS.get(name, ()), line=EGG_LINE.get(name),
                    limit=LIGHT_OUTLINE.get(name, 120), dosah=SCENE_REACH_OF.get(name, SCENE_REACH)) * 255
    base = SPARKLERS.get(name)
    if base:
        # Záře na hrotu prskavky leží mimo obrys, ve scéně se ale oříznout nemá
        # a tyčinka bez krémového okraje u hrotu (výplň od okraje by do ní vtekla hrotem): celá tyčinka zúžená o SCENE_INSET
        zone, stick, glow, _, dist = sparkler_zone(base, alpha.shape)
        stick = cv2.GaussianBlur((stick & (dist < base['stick'] - SCENE_INSET)).astype(np.float32), (0, 0), 1.1)
        m = np.where(zone & (glow > 0), np.maximum(m, alpha), m)
        m = np.maximum(m, stick * alpha)
    return save(np.dstack([np.full_like(m, 255)] * 3 + [m]), f'{name}-scena', dy, quality=80)


def recolor_masks(a):
    """Maska skořápky a vzoru (váha 0–1) a šedé stínování (128 = běžná plocha skořápky) z obrázku šedého vejce s modrým vzorem."""
    mx = a.max(axis=2)
    dark = outline(a)
    inside = ~flood_outside(cv2.dilate(dark.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & ~dark
    inside = cv2.morphologyEx(inside.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
    rim = cv2.GaussianBlur(inside.astype(np.float32), (0, 0), 0.8)
    shell = rim * np.clip((mx - 100) / 60, 0, 1)
    blue = a[..., 2] - (a[..., 0] + a[..., 1]) / 2
    has_pattern = (blue[inside] > 45).mean() > 0.005
    if has_pattern:
        top = np.percentile(blue[inside & (blue > 45)], 90)
        pattern = np.clip((blue - 18) / (top - 18), 0, 1) * shell
    else:
        pattern = np.zeros_like(shell)
    lum = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    # Holá skořápka: uvnitř obrysu, bez vzoru a ne tmavá čára. Stinná ploška (krystalové vejce vpravo dole, jas asi 157) je pořád
    # skořápka: s přísnější mezí ji výpočet bral jako díru a dopočítal z okolí, takže na obarveném vejci byla šedá skvrna
    core = (rim > 0.95) & (mx > 142) & (pattern < 0.02)
    ref = np.median(lum[core])
    shade = np.clip(128 * lum / ref, 0, 255).astype(np.uint8)
    holes = (~core & inside) | (cv2.dilate((pattern > 0.02).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0)
    shade = cv2.inpaint(shade, holes.astype(np.uint8), 6, cv2.INPAINT_TELEA).astype(np.float32)
    return shell, (pattern if has_pattern else None), shade


def eggs(wanted):
    paths = []
    # Obecná skořápka (vejce bez vlastní kresby) se vyřízne z hladkého oválného vejce stejně jako ostatní
    if not wanted or any(n in wanted or f'{n}-scena' in wanted for n in SHELLS):
        oval = egg_cutout('vejce-ovalne-hladke')
        paths += themed_shells('vejce-ovalne-hladke', raw('vejce-ovalne-hladke'), oval, line_shift(oval[..., 3]), base='skorapka')
    for name in EGGS:
        if wanted and name not in wanted and f'{name}-scena' not in wanted: continue
        img = cutout(name)
        dy = line_shift(img[..., 3])
        paths.append(save_scene(raw(name), img[..., 3], name, dy, EGG_RIM))
        if wanted and name not in wanted: continue
        paths.append(save(img, name, dy))
        shell, pattern, shade = recolor_masks(raw(name))
        # Vzor u obrysu nechává tmavé klíny, protože stínování pod ním se dopočítává z okolí, kde je jen obrys. Stínování skořápky
        # nikdy nespadne pod 90 (128 = běžná plocha), takže se přebarvená vejce u okraje nezačernají (od 23. 12. 2026 i prvních devět)
        shade = np.maximum(shade, 90)
        for suffix, weight in (('skorapka', shell), ('vzor', pattern)):
            if weight is None: continue
            paths.append(save(np.dstack([shade, shade, shade, weight * 255]), f'{name}-{suffix}', dy, quality=90))
    return paths


def egg_cutout(name):
    """Vyříznuté vejce bez děr: vejce nemá žádnou skutečnou mezeru, ale cut() z topic-icons.py udělá průhledné každé uzavřené
    místo barvy pozadí (šedé kamínky na Vejci s otisky, tmavé tečky Vánočního vejce, šrouby kovového vejce). Každá uzavřená
    průhledná plocha uvnitř obrysu se proto vyplní původní kresbou (i se skořápkami, které se z vejce vyřezávají)."""
    arr = cutout(name)
    alpha = arr[..., 3]
    clear = (alpha < 250).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(clear, connectivity=4)
    h, w = alpha.shape
    holes = [i for i in range(1, count) if not (stats[i, 0] == 0 or stats[i, 1] == 0 or stats[i, 0] + stats[i, 2] >= w or stats[i, 1] + stats[i, 3] >= h)]
    if not holes: return arr
    fill = cv2.dilate(np.isin(labels, holes).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    inside = np.zeros((h, w), np.uint8)
    contours, _ = cv2.findContours((alpha >= 128).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(inside, contours, -1, 1, -1)
    fill &= inside > 0
    arr = arr.copy()
    arr[fill] = np.dstack([raw(name), np.full(alpha.shape, 255, np.float32)])[fill]
    return arr


def themed_eggs(wanted):
    paths = []
    for name in THEMED:
        shells = [f'skorapka-{name[len("vejce-"):]}-{part}' for part in ('spodni', 'vicko')]
        if wanted and not any(n in wanted for n in [name, f'{name}-scena'] + shells): continue
        img = egg_cutout(name)
        dy = line_shift(img[..., 3])
        a = raw(name)
        paths += [save(img, name, dy), save_scene(a, img[..., 3], name, dy, EGG_RIM)]
        paths += themed_shells(name, a, img, dy)
    return paths


def lom(half, x0, x1, y0, y1, w, jag, bow):
    """Hrana zlomu skořápky v každém sloupci (px zdroje): kraj otvoru je ovál (bow > 0 přední část, bow < 0 zadní) s nepravidelnými zuby.
    half = poloviční šířka vejce ve výšce LOM_CUT v podílu šířky vejce. Stejně počítá nátěr nest-nater.js lomOf."""
    u = ((np.arange(w) - x0) / (x1 - x0) - 0.5) / half
    v = LOM_CUT + bow * np.sqrt(np.clip(1 - u * u, 0, 1)) + np.interp(u, [k[0] for k in jag], [k[1] for k in jag])
    return (y0 + v * (y1 - y0)).astype(np.float32)


def lom_cracks(shape, front, x0, x1, eh, up=False):
    """Vlasové praskliny od zubů zlomu dál do skořápky: maska tmavé čáry a světlé hrany vedle ní."""
    h, w = shape
    dark, light = (Image.new('L', (w * 2, h * 2), 0) for _ in range(2))
    for u, steps in LOM_CRACKS:
        x = x0 + (x1 - x0) * u
        y = float(front[int(x)])
        pts = [(x, y)]
        for dx, dy in steps: pts.append((pts[-1][0] + dx * eh, pts[-1][1] + (-0.6 if up else 1) * dy * eh))
        for im, off in ((light, 2.6), (dark, 0)):
            d = ImageDraw.Draw(im)
            for k in range(len(pts) - 1):
                d.line([((px + off) * 2, (py + off * 0.6) * 2) for px, py in pts[k:k + 2]], fill=int(235 - 60 * k), width=max(3, 9 - 2 * k), joint='curve')
    return [np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255 for im in (dark, light)]


def themed_shells(name, a, egg, dy, base=None):
    """Skořápky vejce pro líhnutí (nest-lihnuti-ui.js shellHtml): spodní a víčko ze samotného vejce. Otvor je ovál s nepravidelnými zuby:
    přední hrana dole, zadní nahoře, mezi nimi vnitřek s blánou. Zlomená hrana ukazuje tloušťku skořápky a od zubů běží vlasové
    praskliny. Hrany mají tmavý obrys (barva obrysu vejce) a vně krémový okraj jako samolepka. base = název obecné skořápky."""
    h, w = egg.shape[:2]
    alpha = egg[..., 3] / 255
    scene = scene_alpha(a, egg[..., 3], EGG_RIM, name in EGG_CREAM, line=EGG_LINE.get(name),
                        limit=LIGHT_OUTLINE.get(name, 120), dosah=SCENE_REACH_OF.get(name, SCENE_REACH))
    ys, xs = np.nonzero(alpha > 0.5)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    eh = y1 - y0
    row = np.nonzero(alpha[int(y0 + LOM_CUT * eh)] > 0.5)[0]
    half = (row.max() - row.min()) / 2 / (x1 - x0)
    front = lom(half, x0, x1, y0, y1, w, LOM_FRONT, LOM_BOW)
    back = lom(half, x0, x1, y0, y1, w, LOM_BACK, -LOM_BOW)
    Y = np.arange(h, dtype=np.float32)[:, None]
    X = np.arange(w, dtype=np.float32)[None, :]
    dark = outline(a)
    pts = a[dark & (alpha > 0.9)]
    if not len(pts): pts = a[(a.max(axis=2) < 55) & (alpha > 0.9)]
    line_rgb = np.median(pts, axis=0) if len(pts) else np.array([40, 24, 26], np.float32)
    ring = a[(alpha > 0.9) & (scene < 0.05) & ~dark]
    light = ring[ring.min(axis=1) > 175]
    cream = np.median(light, axis=0) if len(light) else np.array([246, 236, 214], np.float32)
    inside = scene > 0.5
    shell_rgb = np.median(a[inside], axis=0)
    rim, border, thick = 7.0, 11.0, 13.0    # obrys hrany, krémový okraj, tloušťka zlomené skořápky (px zdroje)
    soft = lambda d: np.clip(d + 0.5, 0, 1)
    mix = lambda out, m, rgb: out * (1 - m[..., None]) + rgb * m[..., None]
    oval = lambda bow: (y0 + (LOM_CUT + bow * np.sqrt(np.clip(1 - (((np.arange(w) - x0) / (x1 - x0) - 0.5) / half) ** 2, 0, 1))) * eh).astype(np.float32)
    # Skutečná vzdálenost od hrany (kladná pod ní): obrys i okraj jsou všude stejně široké i u ostrých zubů
    def dist(region):
        m = region.astype(np.uint8)
        far = lambda x: cv2.distanceTransform(x, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
        return np.where(m > 0, far(m) - 0.5, 0.5 - far(1 - m))
    below_front, below_back = dist(Y > front), dist(Y > back)
    edge_rgb = cream * 0.72 + shell_rgb * 0.16 + 255 * 0.12
    # --- Spodní skořápka ---
    body = soft(below_front)
    wall = soft(below_back) * (1 - body) * inside
    # Vnitřek: světlý jako u skutečných vajec, jen s nádechem skořápky. Nejtmavší je v hloubce za přední hranou a u levého kraje
    pale = cream * 0.62 + shell_rgb * 0.3 + 255 * 0.08
    deep = np.clip((Y - oval(-LOM_BOW)) / np.maximum(oval(LOM_BOW) - oval(-LOM_BOW), 1), 0, 1)
    side = np.clip(np.abs(X - (x0 + x1) / 2) / (half * (x1 - x0)), 0, 1)
    shade = 0.10 + 0.40 * deep ** 1.4 + 0.10 * side ** 3
    inner = pale * (1 - shade[..., None]) + (line_rgb * 0.75 + pale * 0.1) * shade[..., None]
    # Blána: průsvitný okraj potrhaný do vlnek pod zadní hranou
    veil = oval(-LOM_BOW) + eh * (0.06 + 0.016 * np.sin(np.arange(w) / eh * 23 + 1) + 0.010 * np.sin(np.arange(w) / eh * 57))
    film = soft((veil - Y) / 2) * 0.42
    inner = inner * (1 - film[..., None]) + (cream * 0.35 + 255 * 0.65) * film[..., None]
    lip = np.exp(-((Y - veil) / 3.0) ** 2) * 0.35
    inner = inner * (1 - lip[..., None]) + 255 * lip[..., None]
    out = mix(a.copy(), wall, inner)
    # Praskliny na skořápce, světlá zlomená hrana a stín pod ní
    crack, glint = lom_cracks((h, w), front, x0, x1, eh)
    on = body * inside
    out = mix(out, glint * on * 0.45, np.array([255, 250, 240], np.float32))
    out = mix(out, crack * on * 0.92, line_rgb)
    under = np.clip(1 - np.abs(below_front - thick - 5) / 6, 0, 1) * on * 0.28
    out = mix(out, under, line_rgb)
    out = mix(out, soft(thick - below_front) * on, edge_rgb)
    out = mix(out, soft(thick * 0.6 - below_back) * wall, edge_rgb * 0.96)
    for stroke in (soft(rim / 2 - np.abs(below_back)) * inside * (1 - body), soft(rim / 2 - np.abs(below_front)) * (alpha > 0.5)):
        out = mix(out, stroke, line_rgb)
    # Vnější kraj spodní skořápky: kde je zadní hrana nad přední, platí zadní (u boků se potkají)
    top = dist((Y > front) | (Y > back))
    out = mix(out, soft(top + rim / 2 + border) * (1 - soft(top + rim / 2)) * (alpha > 0.5), cream)
    a_b = alpha * soft(top + rim / 2 + border)
    # --- Víčko ---
    above = -below_front
    crack, glint = lom_cracks((h, w), front, x0, x1, eh, up=True)
    out_t = mix(a.copy(), glint * inside * 0.45, np.array([255, 250, 240], np.float32))
    out_t = mix(out_t, crack * inside * 0.92, line_rgb)
    out_t = mix(out_t, soft(thick - above) * inside, edge_rgb)
    out_t = mix(out_t, soft(rim / 2 - np.abs(above)) * (alpha > 0.5), line_rgb)
    out_t = mix(out_t, soft(above + rim / 2 + border) * (1 - soft(above + rim / 2)) * (alpha > 0.5), cream)
    a_t = alpha * soft(above + rim / 2 + border)
    # Maska scény: uvnitř obrysu vejce a uvnitř hran (krémový okraj venku)
    scene_b = scene * soft(top + rim * 0.25)
    scene_t = scene * soft(above + rim * 0.25)
    generic, base = base, base or f'skorapka-{name[len("vejce-"):]}'
    white = lambda m: np.dstack([np.full_like(m, 255)] * 3 + [m * 255])
    paths = []
    for part, img, al, sc, paint in (('spodni', out, a_b, scene_b, on * soft(below_front - thick)), ('vicko', out_t, a_t, scene_t, inside * soft(above - thick))):
        paths += [save(np.dstack([img, al * 255]), f'{base}-{part}', dy), save(white(sc), f'{base}-{part}-scena', dy, quality=80)]
        if generic:   # maska pro přebarvení (.hn-tint): stínování vejce jako u -skorapka, vlasové praskliny a zlomená hrana zůstanou
            core, _, shade = recolor_masks(a)
            shade = np.maximum(shade, 90)
            hair = lom_cracks((h, w), front, x0, x1, eh, up=part == 'vicko')[0]
            paths.append(save(np.dstack([shade] * 3 + [np.clip(paint * core * (1 - hair), 0, 1) * 255]), f'{base}-{part}-skorapka', dy, quality=90))
    return paths


def interior(a):
    """Vnitřek vejce bez tmavého obrysu (i s tmavými prasklinami a dírou uvnitř)."""
    dark = outline(a)
    inside = ~flood_outside(cv2.dilate(dark.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0)
    # Obrys = tmavé pixely souvislé s vnějškem; vnitřek = zbytek (tmavé praskliny uvnitř zůstanou), o kousek zúžený
    rim = Image.fromarray(((dark | ~inside) * 255).astype(np.uint8)).copy()
    ImageDraw.floodfill(rim, (3, 3), 128)
    inner = (np.asarray(rim) != 128).astype(np.uint8)
    return cv2.erode(inner, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 0


def cracks(wanted):
    paths = []
    egg = raw('vejce-ovalne-hladke')
    egg_alpha = cutout('vejce-ovalne-hladke')[..., 3]
    dy = line_shift(egg_alpha)
    for name in CRACKS:
        if wanted and name not in wanted: continue
        img = cutout(name)
        # Prasklé vejce 3 je nakreslené o něco větší: obrys se zarovná na oválné vejce (afinní ECC podle průhlednosti)
        warp = np.eye(2, 3, dtype=np.float32)
        blur = lambda m: cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 3)
        _, warp = cv2.findTransformECC(blur(egg_alpha), blur(img[..., 3]), warp, cv2.MOTION_AFFINE,
                                       (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), None, 5)
        aligned = lambda arr: cv2.warpAffine(arr, warp, arr.shape[1::-1], flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
        print(f'  {name}: zarovnání {np.round(warp, 3).tolist()}')
        img = aligned(img)
        paths.append(save(img, name, dy))
        a = aligned(raw(name))
        d = cv2.GaussianBlur(np.abs(a - egg).max(axis=2), (0, 0), 0.6)
        # Jen uvnitř tmavého obrysu obou vajec (prasklé vejce 3 je nahoře o kousek nižší, jeho obrys do vrstvy nepatří) a kousek od něj:
        # obrys prasklého vejce 3 leží po zarovnání asi 42 px zdroje od kraje oválného vejce (těsně uvnitř jeho obrysu) a ve vrstvě by
        # zůstal jako tenký oblouk, který na jiném tvaru vejce (hra vrstvu natáhne na každé vejce) kreslí čáru uvnitř vejce. Praskliny
        # proto končí asi 48 px zdroje od kraje vejce (kousek před obrysem). Odlétající úlomky mimo vejce do vrstvy nepatří: hra vrstvu
        # ořízne maskou vejce, na kterém leží (nest-lihnuti-ui.js), a úlomky při líhnutí kreslí sama v barvě vejce.
        edge = cv2.distanceTransform((egg_alpha > 128).astype(np.uint8), cv2.DIST_L2, 5)
        alpha = np.clip((d - 22) / 45, 0, 1) * (interior(egg) & interior(a)) * np.clip((edge - 44) / 4, 0, 1)
        keep = (alpha > 0.5).astype(np.uint8)
        count, labels, stats, _ = cv2.connectedComponentsWithStats(keep)
        big = np.isin(labels, [i for i in range(1, count) if stats[i, cv2.CC_STAT_AREA] >= 40]).astype(np.uint8)
        alpha *= cv2.dilate(big, np.ones((5, 5), np.uint8)) > 0
        # Barva prasklin bez skořápky pod nimi: c = (p − (1 − α) · vejce) / α
        rgb = a.copy()
        m = alpha > 0.05
        rgb[m] = np.clip((a[m] - (1 - alpha[m])[:, None] * egg[m]) / alpha[m][:, None], 0, 255)
        paths.append(save(np.dstack([rgb, alpha * 255]), f'{name}-vrstva', dy))
    return paths


def item(name):
    im = icons.cut(src(name), name)
    inner = ITEM_SIZE - 8
    scale = inner / max(im.size)
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (ITEM_SIZE, ITEM_SIZE), (0, 0, 0, 0))
    canvas.paste(im, ((ITEM_SIZE - im.width) // 2, (ITEM_SIZE - im.height) // 2), im)
    path = os.path.join(OUT, name + '.webp')
    canvas.save(path, 'WEBP', quality=88, alpha_quality=100, method=6)
    return path


def wide(name):
    """Široký obrázek do scény (WIDE): vyříznutý jako předmět, oříznutý na obsah, šířka WIDE_W px, bez čtvercového rámu.
    Generátor dává 16 : 9 jako 1360 × 768 a první sloupec pixelů je světlý (okraj ze zmenšení), takže by se obrázek neořízl na obsah:
    z každé strany se nejdřív odřízne pár sloupců (je tam jen pozadí)."""
    source = Image.open(src(name)).convert('RGB')
    buf = io.BytesIO()
    source.crop((4, 0, source.width - 4, source.height)).save(buf, 'PNG')
    buf.seek(0)
    im = icons.cut(buf, name)
    im = im.resize((WIDE_W, max(1, round(im.height * WIDE_W / im.width))), Image.LANCZOS)
    path = os.path.join(OUT, name + '.webp')
    im.save(path, 'WEBP', quality=88, alpha_quality=100, method=6)
    return path


def crop_box(name, size):
    """Výřez zdroje podle CROPS (x0, y0, x1, y1 v pixelech zdroje), bez výřezu celý obrázek."""
    if name not in CROPS: return (0, 0) + tuple(size)
    x, y, w, h = CROPS[name]
    return (round(x * size[0]), round(y * size[1]), round((x + w) * size[0]), round((y + h) * size[1]))


def background(name, width=BG_W, limit=BG_MAX):
    im = Image.open(src(name)).convert('RGB')
    im = im.crop(crop_box(name, im.size))
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path = os.path.join(OUT, name + '.webp')
    for quality in range(86, 40, -3):
        im.save(path, 'WEBP', quality=quality, method=6)
        if os.path.getsize(path) <= limit: break
    print(f'  {name}: kvalita {quality}')
    return path


def build_stage(name, limit=STAGE_MAX):
    """Etapa stavby hnízda: průhledný WebP v původní velikosti, kvalita od 90 dolů, dokud se nevejde do limitu."""
    im = Image.open(src(name)).convert('RGBA')
    path = os.path.join(OUT, name + '.webp')
    for quality in range(90, 40, -4):
        im.save(path, 'WEBP', quality=quality, alpha_quality=90, method=6)
        if os.path.getsize(path) <= limit: break
    print(f'  {name}: kvalita {quality}')
    return path


def catmull_rom(points, steps=24):
    """Hladká křivka (Catmull–Rom) přes body; vrací hustě vzorkované body."""
    p = np.array(points, np.float64)
    p = np.vstack([p[0] * 2 - p[1], p, p[-1] * 2 - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for t in np.linspace(0, 1, steps, endpoint=False):
            out.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out.append(p[-2])
    return np.array(out)


def front_edge():
    """Horní hrana sena přední části hnízda v krmítku: y (float, pixely pozadí) pro každý sloupec FRONT_BOX, NaN mimo hnízdo."""
    im = Image.open(src(FRONT[0])).convert('RGB')
    x0, y0, x1, y1 = crop_box(FRONT[0], im.size)
    sx, sy = BG_W / (x1 - x0), round((y1 - y0) * BG_W / (x1 - x0)) / (y1 - y0)
    curve = catmull_rom([((x - x0) * sx, (y - y0) * sy) for x, y in FRONT_EDGE])
    curve = curve[np.argsort(curve[:, 0])]
    bx0, by0, bx1, by1 = FRONT_BOX
    cols = np.arange(bx0, bx1) + 0.5
    edge = np.interp(cols, curve[:, 0], curve[:, 1], left=np.nan, right=np.nan)
    # Doladění podle obrázku (přední okraj otvoru): v okolí ±6 px křivky první řádek, kde tmavá dutina přejde ve světlé seno
    lum = np.asarray(Image.open(os.path.join(OUT, FRONT[0] + '.webp')).convert('L'), np.float64)
    a, b = FRONT_SNAP
    shift = np.zeros_like(edge)
    for i, x in enumerate(cols):
        if not a <= x < b or np.isnan(edge[i]): continue
        c, e = int(x), int(round(edge[i]))
        strip = lum[:, c - 1:c + 2].mean(axis=1)
        dark, bright = np.median(strip[e - 14:e - 7]), np.median(strip[e + 3:e + 10])
        if bright - dark < 20: continue
        thr = (dark + bright) / 2
        for y in range(e - 6, e + 7):
            if strip[y:y + 3].mean() > thr:
                shift[i] = y - edge[i]
                break
    inside = (cols >= a) & (cols < b)
    shift = np.clip(shift, -6, 6)
    shift[inside] = cv2.GaussianBlur(cv2.medianBlur(np.float32(shift[inside])[None, :], 5), (0, 0), 1.2)[0]
    # Na koncích úseku plynule zpět na ruční křivku
    ramp = np.clip(np.minimum(cols - a, b - cols) / 10, 0, 1)
    return edge + shift * ramp * inside


def front(name):
    """Přední okraj hnízda v krmítku: výřez hotového pozadí (stejné pixely jako pod ním) FRONT_BOX, průhledný nad hranou sena."""
    bx0, by0, bx1, by1 = FRONT_BOX
    rgb = np.asarray(Image.open(os.path.join(OUT, name + '.webp')).convert('RGB'))[by0:by1, bx0:bx1]
    # Pokrytí pixelu: 4 vzorky na šířku (hrana v půlkách čtvrtin sloupce), na výšku přesně podle polohy hrany v řádku
    edge = front_edge()
    fine = np.interp(np.arange((bx1 - bx0) * 4) / 4 + 0.125, np.arange(bx1 - bx0), edge - by0, left=np.nan, right=np.nan)
    rows = np.arange(by1 - by0)[:, None]
    cover = np.where(np.isnan(fine)[None, :], 0, np.clip(rows + 1 - np.nan_to_num(fine, nan=1e9)[None, :], 0, 1))
    alpha = cover.reshape(by1 - by0, bx1 - bx0, 4).mean(axis=2)
    out = np.dstack([rgb, np.round(alpha * 255).astype(np.uint8)])
    path = os.path.join(OUT, name + '-predek.webp')
    Image.fromarray(out, 'RGBA').save(path, 'WEBP', quality=92, alpha_quality=100, method=6)
    return path


def domov_src(domov, tod):
    base = os.path.join(DOMOV_SRC, f'{domov}-{tod}')
    return next((base + ext for ext in ('.png', '.jpg') if os.path.exists(base + ext)), base + '.jpg')


def domov_bed(im, conf):
    """Zmenší a posune pelíšek ve zdroji domova (DOMOV_BED): zem pod ním doplní opakovaným kouskem čisté země a zmenšený
    pelíšek i se dnem vloží zpátky, obojí s vyrovnáním barvy na okraji (Poisson), takže není vidět šev."""
    a = np.asarray(im)[:, :, ::-1].copy()
    h, w = a.shape[:2]
    def clone(source, target, points):
        mask = np.zeros((h, w), np.uint8)
        cv2.fillPoly(mask, [np.array(points, np.int32)], 255)
        x, y, mw, mh = cv2.boundingRect(mask)
        return cv2.seamlessClone(source, target, mask, (x + mw // 2, y + mh // 2), cv2.NORMAL_CLONE)
    x0, y0, x1, y1 = conf['ground']
    piece = a[y0:y1, x0:x1]
    # Jen drobná kresba země (velké světlé a tmavé skvrny by se zrcadlily), dvě posunuté vrstvy se plynule střídají, ať není vidět opakování
    flat = piece.astype(np.float32)
    flat = flat - cv2.GaussianBlur(flat, (0, 0), 12, borderType=cv2.BORDER_REFLECT) + flat.mean(axis=(0, 1))
    tile = np.hstack([flat, flat[:, ::-1]])
    tile = np.vstack([tile, tile[::-1]])
    th, tw = tile.shape[:2]
    layer = lambda sx, sy: tile[(np.arange(h) - y0 + sy) % th][:, (np.arange(w) - x0 + sx) % tw]
    mix = np.clip(0.5 + 1.5 * np.sin(np.arange(h) * 2 * np.pi / 90), 0, 1)[:, None, None]
    ground = np.clip(layer(0, 0) * mix + layer(137, 40) * (1 - mix), 0, 255).astype(np.uint8)
    k, ((cx, cy), (dx, dy)) = conf['scale'], conf['at']
    move = np.array([[k, 0, dx - k * cx], [0, k, dy - k * cy]], np.float64)
    small = cv2.warpAffine(cv2.GaussianBlur(a, (0, 0), 0.35), move, (w, h), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
    outline = np.array(conf['outline'], np.float64)
    a = clone(ground, a, outline)
    a = clone(small, a, np.round(cv2.transform(outline[None], move)[0]))
    return Image.fromarray(a[:, :, ::-1])


def domov_rows(im, pairs):
    """Svisle přeskládá obraz domova podle dvojic řádků (DOMOV_ROWS): plynulé stažení a protažení bez zlomu, vodorovně beze změny."""
    a = np.asarray(im)
    out_h = pairs[-1][1]
    rows = monotone_curve([(new, old) for old, new in pairs], np.arange(out_h) + 0.5) - 0.5
    mx, my = np.meshgrid(np.arange(a.shape[1], dtype=np.float32), rows.astype(np.float32))
    return Image.fromarray(cv2.remap(a, mx, my, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE))


def domov_scene(domov, tod, size):
    """Scéna speciálního domova ze zdroje (768 × 1376) ve velikosti size: výřez DOMOV_CROPS, u háje s upraveným pelíškem."""
    im = Image.open(domov_src(domov, tod)).convert('RGB')
    if domov in DOMOV_BED: im = domov_bed(im, DOMOV_BED[domov])
    if domov in DOMOV_ROWS: im = domov_rows(im, DOMOV_ROWS[domov])
    x, y, w, h = DOMOV_CROPS.get(domov, DOMOV_CROP)
    return im.resize(size, Image.LANCZOS, box=(x, y, x + w, y + h))


def domov_background(domov, tod):
    """Pozadí speciálního domova v rozlišení zdroje (DOMOV_SIZE), WebP kvality 86, nad DOMOV_MAX bajtů o stupeň nižší."""
    path = os.path.join(OUT, f'domov-{domov}-{tod}.webp')
    im = domov_scene(domov, tod, DOMOV_SIZE)
    for quality in range(86, 70, -2):
        im.save(path, 'WEBP', quality=quality, method=6)
        if os.path.getsize(path) <= DOMOV_MAX: break
    return path


def monotone_curve(points, xs):
    """y(x) přes body hrany monotónní kubickou křivkou (Fritsch–Carlson): bez překmitů mezi body, NaN mimo rozsah bodů."""
    p = np.array(points, np.float64)
    x, y = p[:, 0], p[:, 1]
    h = np.diff(x)
    d = np.diff(y) / h
    m = np.zeros_like(y)
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    xs = np.asarray(xs, np.float64)
    i = np.clip(np.searchsorted(x, xs, side='right') - 1, 0, len(x) - 2)
    t = (xs - x[i]) / h[i]
    out = (y[i] * (2 * t ** 3 - 3 * t ** 2 + 1) + h[i] * m[i] * (t ** 3 - 2 * t ** 2 + t)
           + y[i + 1] * (-2 * t ** 3 + 3 * t ** 2) + h[i] * m[i + 1] * (t ** 3 - t ** 2))
    return np.where((xs < x[0]) | (xs > x[-1]), np.nan, out)


def domov_box(domov):
    """Výřez přední vrstvy domova (x0, y0, x1, y1 v pixelech pozadí 1080 × 1912)."""
    feather, pts = DOMOV_EDGE[domov]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    bottom = DOMOV_BOTTOM.get(domov, max(1260, max(ys)))
    top = min(ys) - feather - DOMOV_WOBBLE.get(domov, 0) - 2
    if domov in DOMOV_WATER: top = min(top, DOMOV_WATER[domov][0] - DOMOV_WATER[domov][1] - 4)
    return (int(min(xs)), int(top), int(np.ceil(max(xs))), int(bottom))


def domov_edge(domov, xs):
    """Hrana přední vrstvy domova v pixelech pozadí pro sloupce xs: křivka DOMOV_EDGE a zvlnění DOMOV_WOBBLE (NaN mimo pelíšek)."""
    import zlib
    feather, pts = DOMOV_EDGE[domov]
    edge = monotone_curve(pts, xs)
    amp = DOMOV_WOBBLE.get(domov, 0)
    if amp:
        ph = [zlib.crc32(f'{domov}{k}'.encode()) % 628 / 100 for k in range(3)]
        edge = edge + amp * (0.5 * np.sin(xs * 2 * np.pi / 37 + ph[0]) + 0.3 * np.sin(xs * 2 * np.pi / 23 + ph[1]) + 0.2 * np.sin(xs * 2 * np.pi / 61 + ph[2]))
    return edge


def domov_front(domov, tod):
    """Přední část pelíšku přes tvora: výřez scény domova v 1080 × 1912, průhledný nad hranou DOMOV_EDGE (měkký přechod podle pelíšku)."""
    feather, pts = DOMOV_EDGE[domov]
    bx0, by0, bx1, by1 = domov_box(domov)
    name = f'domov-{domov}-{tod}'
    rgb = np.asarray(domov_scene(domov, tod, (BG_W, 1912)))[by0:by1, bx0:bx1]
    # 4 vzorky na šířku sloupce, na výšku plynulý přechod šířky feather (nejmíň 1 px = vyhlazená ostrá hrana)
    fine = domov_edge(domov, bx0 + np.arange((bx1 - bx0) * 4) / 4 + 0.125) - by0
    rows = np.arange(by1 - by0)[:, None] + 0.5
    f = max(1.0, feather)
    t = np.clip((rows - np.nan_to_num(fine, nan=1e9)[None, :]) / f + 0.5, 0, 1)
    cover = np.where(np.isnan(fine)[None, :], 0, t * t * (3 - 2 * t) if feather > 1 else t)
    alpha = cover.reshape(by1 - by0, bx1 - bx0, 4).mean(axis=2)
    if domov in DOMOV_WATER:
        line, soft, near, deep, reach, side = DOMOV_WATER[domov]
        xs = np.arange(bx0, bx1) + 0.5
        depth = rows + by0 - (line + 2.2 * np.sin(xs / 17) + 1.4 * np.sin(xs / 7.3 + 1))[None, :]
        t = np.clip(depth / soft + 0.5, 0, 1)
        water = t * t * (3 - 2 * t) * (near + (deep - near) * np.clip(depth / reach, 0, 1))
        alpha = np.maximum(alpha, water) * np.clip(np.minimum(xs - bx0, bx1 - xs) / side, 0, 1)[None, :]
    out = np.dstack([rgb, np.round(alpha * 255).astype(np.uint8)])
    path = os.path.join(OUT, name + '-predek.webp')
    # Bažina má v okraji hodně jemného rákosu, s kvalitou 90 by vrstva měla přes 60 kB
    Image.fromarray(out, 'RGBA').save(path, 'WEBP', quality=80 if domov in ('bazina', 'sad', 'vodopad', 'mauricius', 'hvezdnykruh', 'pahorek', 'duny', 'ctyrlistky', 'obsidian', 'skaly') else 90, alpha_quality=100, method=6)
    return path


def extended(name):
    """Okolí voliéry: čtverec 3072 (původní 1536 × 2720 na (768, 176)) → EXT_SIZE v měřítku sovi-les*.webp, zakrytý prostředek jednolitý."""
    im = Image.open(src(name)).convert('RGB')
    ox, oy, ow, oh = 768, 176, 1536, 2720
    sx, sy = BG_W / ow, round(oh * BG_W / ow) / oh
    # Výřez zdroje, který připadne na EXT_SIZE × EXT_SIZE (svisle o zlomek pixelu přes okraj: zdroj se o pár řádků opakováním prodlouží)
    x0, y0 = ox - EXT_AT[0] / sx, oy - EXT_AT[1] / sy
    pad = 4
    padded = Image.fromarray(np.pad(np.asarray(im), ((pad, pad), (pad, pad), (0, 0)), mode='edge'))
    out = padded.resize((EXT_SIZE, EXT_SIZE), Image.LANCZOS, box=(x0 + pad, y0 + pad, x0 + pad + EXT_SIZE / sx, y0 + pad + EXT_SIZE / sy))
    a = np.asarray(out).copy()
    hx0, hy0, hx1, hy1 = EXT_HOLE
    a[hy0:hy1, hx0:hx1] = a[hy0:hy1, hx0:hx1].reshape(-1, 3).mean(axis=0).round().astype(np.uint8)
    out = Image.fromarray(a)
    path = os.path.join(OUT, name + '.webp')
    for quality in range(86, 40, -3):
        out.save(path, 'WEBP', quality=quality, method=6)
        if os.path.getsize(path) <= EXT_MAX: break
    print(f'  {name}: kvalita {quality}')
    return path


def foreground(name, width=720, blur=7, shade=0.7):
    """Kmen v popředí přechodu: zmenšený, rozmazaný (při rychlém průletu se nesmí sekat ostrými detaily) a ztmavený, s alfou."""
    from PIL import ImageFilter
    im = Image.open(src(name)).convert('RGBA')
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    # Rozmazat zvlášť barvu (předem vynásobenou alfou) a alfu, ať okraje nezesvětlají
    a = np.asarray(im, np.float32)
    rgb = a[..., :3] * (a[..., 3:] / 255)
    rgb_b = np.asarray(Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur)), np.float32)
    alpha_b = np.asarray(Image.fromarray(a[..., 3].astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur)), np.float32)
    rgb_out = np.where(alpha_b[..., None] > 0, rgb_b / np.maximum(alpha_b[..., None] / 255, 1e-3), 0) * shade
    # Listy a větve po stranách končí na okraji obrázku: k levému a pravému okraji (a k hornímu a dolnímu) plynule zmizí,
    # jinak by byl při průletu uprostřed obrazovky vidět ostrý svislý řez. Kmen sám (sloupce 0,2–0,79) zůstane celý.
    h, w = alpha_b.shape
    def ramp(n, edge):
        x = np.arange(n) / max(1, n - 1)
        d = np.minimum(x, 1 - x) / edge
        d = np.clip(d, 0, 1)
        return d * d * (3 - 2 * d)
    alpha_b = alpha_b * ramp(w, 0.17)[None, :] * ramp(h, 0.06)[:, None]
    out = np.dstack([np.clip(rgb_out, 0, 255), alpha_b]).astype(np.uint8)
    path = os.path.join(OUT, name + '.webp')
    Image.fromarray(out, 'RGBA').save(path, 'WEBP', quality=80, method=6)
    return path


def seamless(a, band=0.22):
    """Bezešvá dlaždice: obrázek posunutý o polovinu (švy uprostřed) prolnutý s původním kolem středových os; na okrajích zůstane
    posunutý obrázek, takže levý a pravý (horní a dolní) okraj na sebe navazují."""
    h, w = a.shape[:2]
    r = np.roll(a, (h // 2, w // 2), axis=(0, 1))
    step = lambda v: (lambda c: c * c * (3 - 2 * c))(np.clip(v, 0, 1))
    x, y = np.arange(w) + 0.5, np.arange(h) + 0.5
    cx, cy = step(1 - np.abs(x - w / 2) / (w * band)), step(1 - np.abs(y - h / 2) / (h * band))
    ex, ey = step(np.minimum(x, w - x) / (w * band * 0.6)), step(np.minimum(y, h - y) / (h * band * 0.6))
    m = np.maximum(cx[None, :] * ey[:, None], cy[:, None] * ex[None, :])[..., None]
    return r * (1 - m) + a * m


def wrap_resize(im, size):
    """Zmenšení dlaždice tak, aby navazovala i po zmenšení (zmenší se 3 × 3 kopie a vezme prostřední)."""
    big = Image.new(im.mode, (im.width * 3, im.height * 3))
    for i in range(3):
        for j in range(3):
            big.paste(im, (i * im.width, j * im.height))
    return big.resize((size * 3, size * 3), Image.LANCZOS).crop((size, size, size * 2, size * 2))


def texture(name):
    a = np.asarray(Image.open(src(name)).convert('RGB'), np.float32)
    im = wrap_resize(Image.fromarray(seamless(a).round().clip(0, 255).astype(np.uint8)), TEXTURES[name])
    path = os.path.join(OUT, name + '.webp')
    im.save(path, 'WEBP', quality=TEX_Q, method=6)
    return path


def decor(name):
    im = Image.open(src(name)).convert('RGBA')
    alpha = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(alpha > 8)
    pad = 6
    im = im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad + 1), min(im.height, ys.max() + pad + 1)))
    scale = DECOR_SIZE / max(im.size)
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    path = os.path.join(OUT, name + '.webp')
    im.save(path, 'WEBP', quality=88, alpha_quality=100, method=6)
    return path


def hard_light(color, mask):
    """Náhled přebarvení stejně jako CSS/plátno: barva, přes ni maska v režimu hard-light, oříznuto průhledností masky."""
    s = mask[..., :3] / 255
    a = mask[..., 3:] / 255
    c = np.broadcast_to(np.array(color, np.float32) / 255, s.shape)
    hl = np.where(s <= 0.5, c * 2 * s, 1 - (1 - c) * (1 - (2 * s - 1)))
    return np.dstack([((1 - a) * c + a * hl) * 255, a[..., 0] * a[..., 0] * 255])


def over(under, top):
    a = top[..., 3:] / 255
    rgb = top[..., :3] * a + under[..., :3] * (1 - a)
    return np.dstack([rgb, np.maximum(under[..., 3], top[..., 3])])


def load(name):
    return np.asarray(Image.open(os.path.join(OUT, name + '.webp')).convert('RGBA')).astype(np.float32)


def preview(path):
    """Přehled všech obrázků na světlém a tmavém podkladu a ukázka přebarvených vajec s prasklinami."""
    tile = 128
    names = [f'hnizdo-{s}-{p}{e}' for s in SPECIES for p in PHASES for e in [''] + [f'-{x}' for x in EXPRESSIONS]]
    names += EGGS + SHELLS + CRACKS + [f'{c}-vrstva' for c in CRACKS] + items()
    demos = []
    colors = [((214, 170, 120), (120, 70, 40)), ((150, 200, 230), (40, 90, 160)), ((240, 220, 120), (200, 80, 60)), ((90, 70, 110), (230, 200, 90))]
    for i, egg in enumerate(EGGS + SHELLS):
        shell, pattern = colors[i % len(colors)]
        im = load(egg)
        im = over(im, hard_light(shell, load(f'{egg}-skorapka')))
        if os.path.exists(os.path.join(OUT, f'{egg}-vzor.webp')): im = over(im, hard_light(pattern, load(f'{egg}-vzor')))
        demos.append(im)
    for i, crack in enumerate(CRACKS):
        demos.append(over(demos[[1, 4, 7][i]], load(f'{crack}-vrstva')))
    cells = [load(n) for n in names] + demos
    cols = 10
    rows = (len(cells) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * tile, rows * tile + 360), (45, 48, 52))
    for i, cell in enumerate(cells):
        x, y = (i % cols) * tile, (i // cols) * tile
        light = (i // cols + i % cols) % 2 == 0
        bg = Image.new('RGBA', (tile, tile), (236, 228, 214, 255) if light else (45, 48, 52, 255))
        bg.alpha_composite(Image.fromarray(cell.round().clip(0, 255).astype(np.uint8), 'RGBA').resize((tile, tile), Image.LANCZOS))
        sheet.paste(bg.convert('RGB'), (x, y))
    for i, name in enumerate(BACKGROUNDS):
        im = Image.open(os.path.join(OUT, name + '.webp')).convert('RGB')
        im = im.resize((round(im.width * 350 / im.height), 350), Image.LANCZOS)
        sheet.paste(im, (i * (im.width + 10) + 5, rows * tile + 5))
    sheet.save(path)
    print(path)


def main(wanted, preview_path):
    os.makedirs(OUT, exist_ok=True)
    paths = []
    for species in SPECIES:
        for phase in PHASES:
            paths += owls(species, phase, wanted)
    os.makedirs(os.path.join(OUT, 'barvy'), exist_ok=True)
    if not ONLY_BODY and not ONLY_MASK: paths += patterns(wanted)
    if ONLY_EXPR or ONLY_BODY or ONLY_MASK or (wanted and all(n.startswith('hnizdo-') for n in wanted)):   # jen tvorové, vejce a scéna ne
        for path in paths: report(path)
        return
    paths += eggs(wanted)
    paths += themed_eggs(wanted)
    paths += cracks(wanted)
    paths += [item(n) for n in items() if not wanted or n in wanted]
    paths += [wide(n) for n in WIDE if not wanted or n in wanted]
    paths += [background(n) for n in BACKGROUNDS if not wanted or n in wanted]
    paths += [build_stage(n) for n in BUILD_STAGES if not wanted or n in wanted]
    # Přední okraj hnízda v krmítku se bere z hotového pozadí (až po něm)
    paths += [front(n) for n in FRONT if not wanted or n in wanted or f'{n}-predek' in wanted]
    # Speciální domovy: pozadí a přední vrstva
    for domov in DOMOVY:
        for tod in DOMOV_TODS:
            name = f'domov-{domov}-{tod}'
            if wanted and not {name, f'{name}-predek', 'domovy', 'domovy-pozadi'} & set(wanted): continue
            if not wanted or {name, 'domovy', 'domovy-pozadi'} & set(wanted): paths.append(domov_background(domov, tod))
            if 'domovy-pozadi' not in wanted: paths.append(domov_front(domov, tod))
    paths += [background(n, PANO_W, PANO_MAX) for n in PANORAMAS if not wanted or n in wanted]
    paths += [extended(n) for n in EXTENDED if not wanted or n in wanted]
    paths += [foreground(n) for n in FOREGROUNDS if not wanted or n in wanted]
    paths += [texture(n) for n in TEXTURES if not wanted or n in wanted]
    paths += [decor(n) for n in DECOR if not wanted or n in wanted]
    for path in paths: report(path)
    total = sum(os.path.getsize(p) for p in glob.glob(os.path.join(OUT, '*.webp')))
    print(f'icons/hnizdo celkem {total / 1024 / 1024:.2f} MB ({len(glob.glob(os.path.join(OUT, "*.webp")))} souborů)')
    if preview_path: preview(preview_path)


if __name__ == '__main__':
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    prev = next((x.split('=', 1)[1] for x in sys.argv[1:] if x.startswith('--preview=')), None)
    ONLY_EXPR, ONLY_BODY, ONLY_MASK = ('--vyrazy' in sys.argv, '--telo' in sys.argv, '--maska' in sys.argv)
    main(set(args), prev)
