## 91. Hnízdo – realistická vejce: 35 přírodních vajec běžných a vzácných druhů přes Gemini (č. 2860–2894)

**Stav: zapojeno 22. 12. 2026.** Dávka vyzvednutá 22. 12. 2026 (35 z 35), prohlédnutá v kontaktním archu, přesunutá do `branding/hnizdo/vejce-prirodni-*.png` a zpracovaná `scripts/hnizdo-art.py` do `icons/hnizdo` (210 souborů: `vejce-prirodni-<druh>`, `-scena`, `skorapka-prirodni-<druh>-spodni` a `-vicko` i se `-scena`, vše 512 × 512). Obrys pro praskliny je v tabulce `OBRYS` v `nest-lihnuti-ui.js` (`scripts/vejce-obrys.py`). `tests/hnizdo-art.test.js` je zná (`NATURAL_EGGS` z `Nest.REAL_EGGS`), strop `icons/hnizdo` je 51 MiB (po zpracování 48,34 MiB). Hra je v `docs/sovicka/82-realisticka-vejce.md`.
Každé vejce je skutečné vejce druhu (barva, kresba, lesk, tvar), jak ho hráč uvidí v okně převzetí, když ho nechá přírodní.
Super vzácných a legendárních vajec se oddíl netýká, ta mají vlastní obrázky (oddíl 46 a další).
Přírodní vejce později přidaných druhů jsou u nich: užovka a varan v oddílu 97, čtyři běžné sovy ze světa v oddílu 98.

### Model, dávka a cena

- Zůstatek ElevenLabs 22. 12. 2026 (`account_get_usage`): 121 288 z 121 359 znaků, zbývá 71. Proto levnější cesta přes Gemini.
- Dávka **`batches/kpjbzd45bl050cxk9gnvs9ttzxwvgutszijo`** (název `mudrlant-realisticka-vejce-35`), model `gemini-3.1-flash-lite-image`
  (Nano Banana 2 Lite, `lite`), 1 : 1, 1K, 35 promptů. Odhad ceny asi **0,59 $** (batch za polovinu, asi 0,017 $ za obrázek).
- Výsledky jsou ve stejném pořadí jako seznam níž: 1. výsledek je č. 2860, 35. je č. 2894. Vyzvednutí přes `get_image_batch` (do 24 h).

### Zpracování po vyzvednutí

1. Uloženo jako `branding/hnizdo/vejce-prirodni-<druh>.png` (druh jako v `SPECIES`; do zapojení leželo v `branding/hnizdo-prirodni/`).
2. Kontaktní arch ve zvětšení 2×: oblý vajíčkový obrys, nic nepřesahuje, pozadí `#2d3034`, krémový okraj, tmavě vínový obrys,
   spodek vejce asi v 88 % výšky, žádný text, hnízdo ani záře, barva a kresba podle tabulky v oddílu 82 (Skutečný vzhled vajec).
   Vadný obrázek se udělá jednotlivě přes `generate_image` (`lite`, 1K) se stejným promptem a zapíše se sem.
3. `scripts/hnizdo-art.py` zpracuje každé `vejce-*.png` mimo běžné vzory a praskliny jako `THEMED`: výřez, maska scény a skořápky
   `skorapka-prirodni-<druh>-spodni` a `-vicko` na líhnutí. Hotovo, `tests/hnizdo-art.test.js` je rozšířený a strop zvednutý na 51 MiB.
   Nový druh dostane přírodní vejce tak, že přibude obrázek `vejce-prirodni-<druh>` (zpracovaný tímto skriptem) a řádek v `REAL_EGGS`
   (`nest-realvejce.js`); druh bez obrázku má dál klasické vejce bez okna převzetí.
   **Potom vždy i nátěr:** `python3 scripts/vejce-nater.py <druh>` (oddíl Podklady nátěru níž), jinak by nabarvené vejce nemělo obrys druhu.
4. Velikost ve hře určuje měřítko podle třídy S, M, L, XL (oddíl 82), obrázky mají vejce vždy stejně velké.

### Podklady nátěru (22. 12. 2026, bez generování, bez kreditů)

Nabarvené realistické vejce má obrys, velikost a místo přírodního vejce svého druhu (docs/sovicka/82-realisticka-vejce.md, Nátěr nemění
tvar). `scripts/vejce-nater.py` podklady jen spočítá z hotových obrázků:

- `vejce-prirodni-<druh>-skorapka.webp` pro každý druh: šedá skořápka s průhledností na obrysu druhu (bez krémového okraje a tmavého
  obrysu). Kreslí se přes barvu v režimu `hard-light`, šeď 128 = přesně zvolená barva, tmavší a světlejší místa jsou stínování.
  Vlastní kropení a skvrny zůstanou zčásti vidět.
- `vejce-prirodni-<druh>-podklad.webp` jen u vajec s vlastní kresbou (husa, kos, králičí, pálená, papuchalk, plameňák, pustovka, sněžná, sýkora,
  užovka, vlaštovka, vrabec): totéž bez kresby, pod vzory. Stínování bere model ze šesti čistých vajec.
- `nater-<vzor>.webp` (24 vzorů): jedna společná vrstva na vzor z `branding/hnizdo/vejce-<tvar>-<vzor>.png` (přednost má oválný zdroj).
  Hra ji natáhne na skořápku druhu a ořízne maskou druhu, pro každý druh zvlášť se nevyrábí.
- Tabulka `EGGS` (obdélník skořápky a samolepky, příznak podkladu) a `STD` v `nest-nater.js` mezi značkami NATER-START a NATER-KONEC.

Spuštění: `python3 scripts/vejce-nater.py` (vše, na zatíženém stroji i 20 minut), s názvem druhu nebo vzoru jen něco, `tabulka` jen přepočítá
tabulku, `--check` ji ověří proti obrázkům. Skript sám zapíše i `KREM`: druhy, na kterých krémový hladký nátěr není poznat (průměrný
rozdíl barvy ΔE pod 11, navíc páv), hra ho u nich zdarma nenabízí. `OVAL` je místo vzoru na oválném vejci v Tržnici. Celkem asi 1,3 MiB, strop `icons/hnizdo` je 54 MiB. Hlídá `tests/nest-nater.test.js` a `tests/hnizdo-art.test.js` (`COATS`).
Po novém druhu zkontroluj kontaktní arch ve zvětšení 2× na světlém i tmavém podkladu (obrys sedí, krémové zbytky, zmáčknutý vzor).

### Společný prompt

Celý prompt = začátek + `Subject: ` + popis vejce + u vzácných zvýraznění + konec. U běžných vajec zvýraznění není.

Začátek:

> Cartoon sticker illustration of a single real egg, drawn as a detailed natural-history illustration, not a photo: thick dark maroon outline, a thin cream-colored sticker border around the whole egg, soft realistic shading with one gentle highlight and fine true-to-life shell texture. Single centered egg on a plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.

Zvýraznění u vzácných (za ním konkrétní prvek):

> This egg is rare in the game, so gently emphasize its most striking real feature:

Konec:

> Draw only the egg, true to the real egg of this species in color, markings, gloss and shape. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height; whatever its real size, draw it large: its height is about 72 % of the image and its width follows the true proportions of this egg. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it. No nest, no straw, no feathers, no bird, no chick, no cracks, no shadow, and nothing around the egg: no glow, no sparkles (the game adds its own shimmer). Square image 1:1.

### Obrázky

**č. 2860** `vejce-prirodni-sycek.png`: Sýček obecný (*Athene noctua*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Little Owl (Athene noctua): an almost round short oval, plain pure white shell with a soft satin sheen and very fine pores, no markings.`

**č. 2861** `vejce-prirodni-pustik.png`: Puštík obecný (*Strix aluco*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Tawny Owl (Strix aluco): a nearly spherical egg, plain white shell, smooth with a light gloss, no markings.`

**č. 2862** `vejce-prirodni-palena.png`: Sova pálená (*Tyto alba*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Barn Owl (Tyto alba): a noticeably elongated elliptical egg, more oval than other owl eggs, with both ends similarly rounded; dull matte white shell with no markings, only two or three faint pale brownish nest stains.`

**č. 2863** `vejce-prirodni-kalous.png`: Kalous ušatý (*Asio otus*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Long-eared Owl (Asio otus): a short oval, plain white smooth shell with a gentle gloss, no markings.`

**č. 2864** `vejce-prirodni-pustovka.png`: Kalous pustovka (*Asio flammeus*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Short-eared Owl (Asio flammeus): an oval egg, creamy white matte shell, no markings, a few faint grey-brown stains from a ground nest.`

**č. 2865** `vejce-prirodni-vyrecek.png`: Výreček malý (*Otus scops*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Eurasian Scops Owl (Otus scops): a small, almost round egg, glossy pure white shell, no markings.`

**č. 2866** `vejce-prirodni-kulisek.png`: Kulíšek nejmenší (*Glaucidium passerinum*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Eurasian Pygmy Owl (Glaucidium passerinum): a small roundish oval, plain white shell with a slight gloss, no markings.`

**č. 2867** `vejce-prirodni-sykora.png`: Sýkora koňadra (*Parus major*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Great Tit (Parus major): a small oval, white shell sprinkled with fine reddish-brown speckles and freckles, denser in a loose ring around the broad end.`

**č. 2868** `vejce-prirodni-kos.png`: Kos černý (*Turdus merula*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Common Blackbird (Turdus merula): an oval egg, pale greenish-blue shell densely freckled all over with fine reddish-brown speckles.`

**č. 2869** `vejce-prirodni-vrabec.png`: Vrabec domácí (*Passer domesticus*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a House Sparrow (Passer domesticus): a small oval, off-white to pale greenish-white shell heavily covered with grey and dark brown speckles and small blotches, most crowded toward the broad end.`

**č. 2870** `vejce-prirodni-cap.png`: Čáp bílý (*Ciconia ciconia*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a White Stork (Ciconia ciconia): a large oval, chalky matte white shell with a very fine granular texture and only a faint soft sheen, no markings.`

**č. 2871** `vejce-prirodni-vlastovka.png`: Vlaštovka obecná (*Hirundo rustica*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Barn Swallow (Hirundo rustica): a small slender oval, creamy pinkish-white shell with fine brown, lavender and grey spots, more of them toward the broad end.`

**č. 2872** `vejce-prirodni-kachna.png`: Kachna divoká (*Anas platyrhynchos*), běžné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Mallard duck (Anas platyrhynchos): a smooth oval, unmarked pale grey-green to greenish-buff shell, smooth and not glossy, no spots.`

**č. 2873** `vejce-prirodni-rousny.png`: Sýc rousný (*Aegolius funereus*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Boreal Owl (Aegolius funereus): a small, almost round egg, plain white shell with a slight gloss, no markings.`
- Zvýraznění: `a soft pearly sheen on the white shell.`

**č. 2874** `vejce-prirodni-belavy.png`: Puštík bělavý (*Strix uralensis*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Ural Owl (Strix uralensis): a large, nearly round egg, plain white shell with a slight gloss, no markings.`
- Zvýraznění: `a soft pearly sheen on the white shell.`

**č. 2875** `vejce-prirodni-krahujova.png`: Sovice krahujová (*Surnia ulula*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Northern Hawk-Owl (Surnia ulula): an oval egg, plain white smooth shell, no markings.`
- Zvýraznění: `a soft pearly sheen on the white shell.`

**č. 2876** `vejce-prirodni-snezna.png`: Sovice sněžná (*Bubo scandiacus*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Snowy Owl (Bubo scandiacus): a large elliptical oval, plain white shell with a faint creamy tint, smooth and matte, with two or three faint brownish stains from a tundra ground nest.`
- Zvýraznění: `the clean snowy whiteness of the shell.`

**č. 2877** `vejce-prirodni-bradaty.png`: Puštík bradatý (*Strix nebulosa*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Great Grey Owl (Strix nebulosa): a large oval, plain dull white shell, no markings.`
- Zvýraznění: `a soft pearly sheen on the white shell.`

**č. 2878** `vejce-prirodni-vyr.png`: Výr velký (*Bubo bubo*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Eurasian Eagle-Owl (Bubo bubo): a big, nearly round egg, plain creamy white shell with a slightly rough matte texture and tiny pores, no markings.`
- Zvýraznění: `the fine pore texture of the big shell.`
- **Znovu 22. 12. 2026 přes `generate_image` (`lite`, 1K, asi 0,034 $):** z dávky měl krémový okraj dole plochý podstavec přes obrys vejce. Prompt doplněný o „the cream sticker border follows the egg outline all around, also at the bottom, with no flat base, no stand and no ground ellipse under the egg“. Nový obrázek je bez přesahu.

**č. 2879** `vejce-prirodni-blakiston.png`: Výr Blakistonův (*Bubo blakistoni*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Blakiston's Fish Owl (Bubo blakistoni): a big, broad oval egg, almost round, plain white matte shell, no markings.`
- Zvýraznění: `a soft pearly sheen on the big white shell.`

**č. 2880** `vejce-prirodni-trpaslici.png`: Kulíšek trpasličí (*Micrathene whitneyi*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of an Elf Owl (Micrathene whitneyi): a tiny round to short oval egg, plain white shell, no markings.`
- Zvýraznění: `a soft pearly sheen on the tiny white shell.`

**č. 2881** `vejce-prirodni-lednacek.png`: Ledňáček říční (*Alcedo atthis*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Common Kingfisher (Alcedo atthis): a small, almost perfectly round egg with a very glossy porcelain-white shell, no markings.`
- Zvýraznění: `the very glossy porcelain shine.`

**č. 2882** `vejce-prirodni-tukan.png`: Tukan obrovský (*Ramphastos toco*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Toco Toucan (Ramphastos toco): an elliptical oval, plain dull white shell, no markings.`
- Zvýraznění: `the smooth satin surface of the white shell.`

**č. 2883** `vejce-prirodni-plamenak.png`: Plameňák růžový (*Phoenicopterus roseus*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Greater Flamingo (Phoenicopterus roseus): a long oval egg, white shell covered with an irregular chalky layer, rough and matte, no markings.`
- Zvýraznění: `the crisp uneven chalky bloom on the shell.`

**č. 2884** `vejce-prirodni-papuchalk.png`: Papuchalk severní (*Fratercula arctica*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of an Atlantic Puffin (Fratercula arctica): a large single oval egg, dull creamy white shell with a few very faint lilac and pale brown blotches, slightly soiled.`
- Zvýraznění: `the faint lilac blotches, just a little more visible.`

**č. 2885** `vejce-prirodni-kivi.png`: Kivi jižní (*Apteryx australis*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Southern Brown Kiwi (Apteryx australis): a very large, long oval egg with a smooth pale green, greenish-white shell, no markings.`
- Zvýraznění: `the clean soft pastel green of the shell.`

**č. 2886** `vejce-prirodni-pav.png`: Páv korunkatý (*Pavo cristatus*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of an Indian Peafowl (Pavo cristatus): a large broad oval egg with one end slightly more pointed, glossy cream to light buff-brown shell with tiny deep pores, no markings.`
- Zvýraznění: `the warm glossy sheen and the tiny pores.`

**č. 2887** `vejce-prirodni-kolibrik.png`: Kolibřík rubínový (*Archilochus colubris*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Ruby-throated Hummingbird (Archilochus colubris): a tiny elongated elliptical egg shaped like a jellybean, dull pure white shell, no markings.`
- Zvýraznění: `the delicate smooth white of the tiny shell.`

**č. 2888** `vejce-prirodni-husa.png`: Husa velká (*Anser anser*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Greylag Goose (Anser anser): a large oval, creamy white shell, smooth and matte, not glossy, with a few faint yellowish nest stains.`
- Zvýraznění: `the warm creamy tone of the shell.`

**č. 2889** `vejce-prirodni-labut.png`: Labuť velká (*Cygnus olor*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Mute Swan (Cygnus olor): a very large elliptical egg, pale grey-green shell under a soft whitish chalky bloom, matte, no markings.`
- Zvýraznění: `the delicate grey-green showing through the chalky bloom.`

**č. 2890** `vejce-prirodni-pelikan.png`: Pelikán bílý (*Pelecanus onocrotalus*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Great White Pelican (Pelecanus onocrotalus): a large elongated oval egg with a rough chalky white surface, a thick uneven chalky layer and a few faint scratches, no markings.`
- Zvýraznění: `the thick uneven chalky texture.`

**č. 2891** `vejce-prirodni-kakadu.png`: Kakadu žlutočečelatý (*Cacatua galerita*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Sulphur-crested Cockatoo (Cacatua galerita): an oval egg, matt lustreless white shell, no markings.`
- Zvýraznění: `the soft velvety matt white surface.`

**č. 2892** `vejce-prirodni-ara.png`: Ara ararauna (*Ara ararauna*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Blue-and-yellow Macaw (Ara ararauna): an oval egg, plain white shell with a slight gloss, no markings.`
- Zvýraznění: `the smooth slight gloss of the white shell.`

**č. 2893** `vejce-prirodni-chameleon.png`: Chameleon pardálí (*Furcifer pardalis*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Panther Chameleon (Furcifer pardalis): a small soft oval reptile egg with a leathery, parchment-like shell (not a hard bird shell), off-white to pale cream with a faint yellowish tint, matte, with a few subtle soft dimples on the surface.`
- Zvýraznění: `the delicate translucent parchment-like texture.`

**č. 2894** `vejce-prirodni-jesterka.png`: Ještěrka obecná (*Lacerta agilis*), vzácné vejce. Kam: okno převzetí, sklad, hnízdo a karta přírodního vejce.

- Popis vejce: `the egg of a Sand Lizard (Lacerta agilis): a small soft oval reptile egg with a parchment-like leathery shell (not a hard bird shell), chalky off-white, matte, with a smooth rounded outline.`
- Zvýraznění: `the delicate parchment-like leathery texture.`
