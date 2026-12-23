## 104. Hnízdo – wyverna se složenými křídly přes Gemini (č. 3720–3733)

**Stav: vytvořeno a převedeno (22. 12. 2026).** Wyverna měla ve fázích 2 až 5 křídla napořád roztažená a dospělá za krkem useknutý tmavý kus
druhého křídla. Přání uživatele 22. 12. 2026: v klidu má mít křídla složená jako ostatní tvorové a roztáhnout je jen při protřepání (vrstva
`-kridla`) a na kartě v postoji s křídly. Mládě ve fázi 1, vejce, jméno, schopnosti ani pravidla hry se nemění.

**Zdroj a cena:** Gemini, `generate_image`, 1K, 1 : 1, 14 obrázků, **celkem asi 0,58 $** (11 kusů Nano Banana 2 Lite po asi 0,034 $, 3 kusy
`flash` po asi 0,067 $), z toho 6 zamítnutých. Batch se nehodil, každý obrázek potřebuje předlohu. ElevenLabs ani Higgsfield se nepoužily.

| Č. | Co to je | Model | Id v Gemini | Použití |
|---|---|---|---|---|
| 3720 | dospělá, složená křídla, pokus 1 | lite | `e28d1dd4510346f9ae9ef9c6267c3427` | zamítnuto, křídla zůstala roztažená |
| 3721 | dospělá, složená křídla, pokus 2 | lite | `b270c204535b4a7cbe1885f6e21717d0` | zamítnuto, totéž |
| 3722 | dospělá, složená křídla, pokus 3 | flash | `9be9caf8c854425b8cef1457088395b6` | zamítnuto, totéž |
| 3723 | dospělá, složená křídla, pokus 4 | flash | `d1ec4db1ed444d758a979cdad21b6e8f` | zamítnuto, totéž |
| 3724 | dospělá, složená křídla (**předloha C**) | flash | `f857c923fd4948658e18d0976f1b7d0a` | tělo fáze 5 |
| 3725 | fáze 2, složená křídla | lite | `9e9c951a1e1745c79c6f5998fbdd0f2e` | tělo fáze 2 |
| 3726 | fáze 3, složená křídla, pokus 1 | lite | `f203a637dce044f3a1e3efb9c93dee81` | zamítnuto, místo mláděte překreslená dospělá |
| 3727 | fáze 4, složená křídla | lite | `04630b5ecca143aa93dd677ca7db463f` | tělo fáze 4 |
| 3728 | fáze 3, složená křídla, pokus 2 | lite | `957c2ed3f3204c4aa5f34dc2df12fc59` | tělo fáze 3 |
| 3729 | dospělá s oběma roztaženými křídly | lite | `2301c22be73c4ddcb5fe5fcc33946211` | jen vzdálené křídlo |
| 3730 | fáze 4 s roztaženými křídly | lite | `f9bbfbf622bc448184c83fa27424fe38` | jen vzdálené křídlo bez krémové štěrbiny |
| 3731 | Astrální se složenými křídly, pokus 1 | lite | `11dd64a834bc488dbf3ad6fb4b9f0031` | zamítnuto, křídla zůstala roztažená |
| 3732 | Astrální s roztaženými křídly | lite | `bb6942025b6546db91c31a69e669a43b` | jen křídla |
| 3733 | Astrální se složenými křídly, pokus 2 | lite | `7ee642ae9d0c4fb08711cbb18b8bf55a` | jen složené křídlo |

**Co fungovalo:** předloha jiného tvora se složenými křídly (pták Noh, `hnizdo-noh-5.png`) a slovní popis složeného křídla jako jednoho úzkého
tvaru. Když byla v předloze jen wyverna s roztaženými křídly nebo její vzor, model je nechal roztažená, i když prompt chtěl složená. U Astrální
proto stačila jediná předloha C a přebarvení popsané slovy.

### Složení zdrojů

- **Těla fází 2 až 5** jsou z nového obrázku jen v místě složeného křídla. Hlava, krk, břicho, nohy a ocas zůstaly z dosavadního vyčištěného
  zdroje a místo po roztaženém křídle na zádech se dokreslilo z nového obrázku. Tvor tak zůstal na pixel stejně velký, stojí na stejném místě a výrazy
  (`-zavrene`, `-stastne`, `-smutne`, `-velke`) mají stejné oči jako dřív, jen na novém těle.
- **Snímky křídel** (`-kridla`) mají stejnou hlavu, krk, nohy a ocas jako tělo, blízké křídlo z dosavadního snímku a na boku místo složeného
  křídla šupiny. Vzdálené křídlo je u dospělé a fáze 4 nové (č. 3729 a 3730): dospělá ho měla useknuté za krkem, ve fázi 4 ho dělila od
  hlavy krémová štěrbina. Zmizel zdvojený dráp složeného křídla i světlý závoj u drápu a lokte (fáze 3 a 4).
- **Astrální** má poprvé vlastní snímek křídel `barvy/hnizdo-wyverna-5-kridla-astralni.png`. Červená plocha v bláně u drápu je pryč a vzdálené
  křídlo má tmavě indigovou blánu (v obrázku z Gemini bylo skoro černé).
- **Vínový obrys:** v obrázcích z Lite byla vnější čára místy do šeda. Maska scény pozná obrys podle červené složky (`outline`), takže by
  z hřbetu, křídla a špiček křídel kousky obrysu ukousla. Vnější čára všech zdrojů fází 2 až 4 dostala barvu obrysu ostatních tvorů. Světlý
  odlesk ve zlaté špičce ocasu fáze 4 maska brala jako krémovou mezeru a špičku uřízla (i dřív), odlesk je teď zlatý. Pryč jsou i krémové
  drobky mezi nohama fáze 3, smítko u křídla mláděte a modrá výplň mezi vzdáleným křídlem a krkem fáze 2 (je tam blána ve stínu).

### Převod a hra

- **`WING_FOLDS`** v `scripts/hnizdo-art.py`: složené křídlo přesahuje obrys tvora ve snímku s roztaženými křídly, takže vrstva křídel ho sama nezakryje.
  V masce křídel proto platí snímek celý i s krémovým okrajem a průhledným pozadím (polygony složených křídel jsou ve `WING_FORCE`). Ve scéně
  složené křídlo schová maska `-kridla-scena.webp`. Karta bere obrys ze stejné masky (`wingShape` a `wingedBody` v `nest-card.js`) a krémový
  okraj kolem něj nakreslí znovu, takže ho schová také. Původní samostatná maska pro kartu je zrušená (oddíl 107).
- **Mrkání:** ve fázích 2 a 4 zavíral `-mrk` i vzdálené oko (skript ho spojil s blízkým). `FAR_EYE` s hodnotou `False` ho z pootevřeného oka
  vyřadí, takže převod dává správnou vrstvu sám.
- **Výrazy:** ze zdroje zavřených očí platí ve fázích 1 až 4 jen okolí očí, zbytek hlavy je z těla (ve spánku mizela pusa a mláděti zůstala při
  mrknutí půlka). Oranžová víčka smutných očí fáze 2 mají barvu hlavy. Obojí je zapsané přímo ve zdrojích, předpisy očí jsou z oddílu 103.
- **Přebarvení:** pravidlo `wyverna` v `scripts/hnizdo-barvy.py` už nemá `cut` (useknuté křídlo není) a má `big` 400: kosti prstů složeného
  křídla obklopuje sytá oranžová blána a bez toho by zůstaly modré. Nová volba `warm` (jen wyverna): kresbou je jen teplá vínová čára, tmavě
  modrý stín patří k šupinám. Dřív zůstávala v každé barvě modrá vzdálená noha, spodek boku, prsty a fleky na stehnech. `amin` 40 přebarví i
  prst vzdálené nohy. `hot` nechá hnědou blánu vzdáleného křídla dospělé celou původní a `cut` ve fázích 2 a 3 vynechá rohy (jejich šedý
  stín navazuje na hlavu).
- **Bez háčku před hrudí:** kloub s drápem vzdáleného křídla, který u dospělé v klidu trčel před hrudí, je ze zdrojů těla, výrazů i
  Astrálního vzoru odstraněný. Pás kolem něj je z původního zdroje, kde je hruď čistá (kresba sedí na bod). Roztažených křídel se to netýká.
- **Rychlost:** WebP se ukládá s `method` 4 místo 6 (velikost do 1 % stejná), všechny barvy wyverny jsou hotové asi za minutu a půl.
- **Mezery:** po převodu `python3 scripts/hnizdo-mezery.py wyverna` (body v `MEZERY` ve stejném skriptu).

### Prompty

Společný začátek a konec: stejná póza, velikost, místo v obrázku, obličej, barvy, tmavý obrys, tenký krémový okraj samolepky a pozadí
`#2d3034` jako předloha s wyvernou.

- **3724** (předlohy `hnizdo-noh-5.png` a `hnizdo-wyverna-5.png`), popis křídla: bat wings elegantly FOLDED at rest against the sides of the body like
  a sitting eagle: the near wing is one slim closed shape from the shoulder down to the thigh, teal finger bones pressed together in parallel,
  thin stripes of warm orange-red membrane between them, a small ivory claw at the wrist by the shoulder.
- **3725** (předlohy č. 3724 a `hnizdo-wyverna-2.png`): Two reference images. Image 1 shows an adult teal dragon whose bat wings are elegantly FOLDED
  at rest against the sides of the body like a sitting eagle: one slim closed shape from the shoulder down to the thigh. Image 2 shows the same
  dragon species as a cute hatchling, facing left. Draw the hatchling from image 2 again with exactly the same pose, size, position in the frame,
  head, face, eyes, smile, horns, ears, neck, cream belly, legs, claws and curled tail with the golden tip, facing left, same colors, same thick
  dark outline, same thin cream sticker border and the same plain dark grey background #2d3034. The only difference: its wings are now FOLDED at
  rest exactly the way the wing of image 1 is folded: the near wing is one small slim closed shape lying flat along the side of the body from the
  shoulder down to the thigh, teal finger bones pressed together in parallel, thin stripes of warm orange membrane between them, a tiny ivory claw
  at the wrist by the shoulder. No open wing, no raised wing, no membrane spread behind the back; behind the neck and above the back there is only
  the empty dark background. The spiky back line and the tail stay visible.
- **3726 a 3727** (předlohy č. 3724 a tělo fáze 3 nebo 4): stejná stavba jako 3725. U fáze 4 navíc: an adolescent with darker grey-teal scales,
  its tip pointing to the lower right towards the tail, thin stripes of dark reddish-brown membrane between them, no wing in front of the chest, the
  curled tail stays visible.
- **3728** (předlohy č. 3725 a `hnizdo-wyverna-3.png`): Image 1 shows a small teal dragon facing left whose bat wing is elegantly FOLDED at rest
  against the side of its body: one slim closed shape with teal finger bones pressed together in parallel and thin stripes of orange membrane
  between them. Image 2 shows another young dragon with a big round head, lying down and facing right. Draw the lying young dragon from image 2
  again: keep its big head, thick curved horns, big round brown eye, wide smile, orange ear, short neck, cream belly, lying pose with the round
  hind leg, both front legs stretched forward, claws and the curled tail with the diamond-shaped teal tip on the left, all in exactly the same
  place, size and proportions, facing right. The only difference: instead of the raised open wings of image 2 it has its wing FOLDED at rest like
  the wing in image 1, mirrored to face right: one small slim closed shape lying low along its side, from the shoulder just behind the neck down
  and back over the hip, its tip pointing left towards the tail. Nothing rises above the back; behind the head and neck there is only the empty
  dark background.
- **3729** (předlohy `hnizdo-wyverna-3-kridla.png` a `hnizdo-wyverna-5-kridla.png`): Change ONLY the far wing: remove the dark cut-off piece of wing
  between the near wing and the neck, there is only empty dark background there now; and draw the far wing complete like in image 1: raised and
  spread behind the head and neck, coming out from behind the neck to the right of the head, one whole smaller bat wing with teal finger bones,
  scalloped lower edge, darker reddish-brown membrane in shadow, with the same dark outline and cream sticker border, fully inside the picture and
  not cut off anywhere.
- **3730** (předlohy `hnizdo-wyverna-2-kridla.png` a `hnizdo-wyverna-4-kridla.png`): Change ONLY the far wing on the left: in image 2 a cream-coloured
  gap separates it from the head and the neck. Close this gap: the far wing with its dark reddish-brown membrane and grey-teal finger bones
  continues right behind the head, snout, throat and chest, overlapped by them, exactly as in image 1, so its membrane touches the dark outline of
  the head and neck directly, with no cream line and no empty space between the wing and the body.
- **3732** (předlohy č. 3729 a Astrální): Redraw image 1 with exactly the same outlines, pose, size and position in the frame, both wings spread
  exactly as in image 1, but in the colours and starry pattern of image 2: the big near wing with near-black finger bones, golden highlights and
  glowing indigo-violet starry membrane, the smaller far wing in the same colours but darker, in shadow.
- **3733** (jen předloha č. 3724): Recolour the attached dragon drawing as a starry night sky. Keep every line, the pose, size, position, the folded
  bat wings lying closed against the body, the thick dark outline, the thin cream sticker border and the plain dark grey background exactly as
  they are. Only the colours change: scales become near-black violet-blue (#1c1a2b) with violet-indigo sheen, sprinkled with tiny white stars and
  a few thin golden constellation lines; the finger bones of the folded wings near-black with thin golden highlights along their upper edges; the
  orange stripes of membrane between the finger bones of the folded wing become glowing indigo-violet (#5a5bb8) with tiny white stars. The wings
  stay folded.
