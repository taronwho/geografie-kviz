## 105. Hnízdo – šest krásných super vzácných vajec přes Gemini (č. 3700–3705)

**Stav: hotovo 22. 12. 2026, čeká na nasazení.** Přání uživatele z 22. 12. 2026 k Bodlinkovému vejci ježury: „Ale to vejce vůbec nevypadá vzácně, je vůbec
vygenerované v Gemini? Všechna super vzácná musí být fakt cool a krásná vždycky.“ (Bodlinkové z oddílu 97 opravdu z Gemini bylo, ale kreslené
jako věrné kožovité vejce ježury, tedy béžové s tečkami.) Překreslené je Bodlinkové a pět dalších, která vedle safírového, erbovního,
nefritového, magmatického a dvojhlavého působila obyčejně. Názvy vajec, druhy i pravidla hry se nemění, mění se jen obrázky.

**Zásada pro každé další super vzácné vejce:** na první pohled poklad (drahý materiál, světlo, hloubka), jeden velký motiv čitelný i ve 48 px,
motiv prozradí, kdo se vylíhne, ale nejmenuje ho, a nic nepřesahuje obrys vejce. Věrná podoba skutečného vejce patří běžným a vzácným druhům.

### Model, dávky a cena

| Dávka | Model | Obsah | Odhad ceny |
| --- | --- | --- | --- |
| `batches/kdrxmz0y0ilw5ogefdy05ncu3rnkh1hvx893` | `lite`, 1K | varianty a, b u všech šesti | 0,202 $ |
| `batches/svyu3uupuvhi5cpvupz5bnb4g1hl116mhlah` | `flash`, 1K | varianta c: obří, zlaté, hrbolaté | 0,101 $ |
| `batches/hb6n8ogbw4smbgca90y4juguvy912ili5bt5` | `flash`, 1K | varianty c, d Bodlinkového vejce | 0,067 $ |

Celkem asi **0,37 $** za 17 obrázků, vše jen podle textu, bez předlohy. ElevenLabs ani Higgsfield se nepoužily. Model `flash` dal bohatší
kresbu a čtyři z šesti vybraných vajec jsou z něj, `lite` vyhrál u Vodního a Říčního.

### Vybrané obrázky

| Č. | Soubor | Kdo se vylíhne | Podoba | Vybráno | Proč ne ostatní |
| --- | --- | --- | --- | --- | --- |
| 3700 | `vejce-bodlinkove.png` | ježura | leštěné tmavé dřevo eukalyptu, řady slonovinových ostnů s tmavými špičkami položené jako srst ježury a mezi nimi žhavá jantarová cesta do S | bodlinkove-c, `e98bed16b5904fa29a6393fac4c2682d` | a chochol dlouhých ostnů působil jako peří, b vypadala jako čelenka, d jako oko |
| 3701 | `vejce-obri.png` | pštros | vyřezávaná slonovina: zlaté slunce s paprsky, černá akácie, tráva savany a dvě kadeřavá pštrosí pera s perletí | obri-c, `6fccf98147c64d8a8b3bc8b24d49a4db` | a měla jen pruh uprostřed a prázdný vršek i spodek, b byla méně čitelná |
| 3702 | `vejce-vodni.png` | axolotl | kapka růžového rosolu s malou lagunou, lekníny, bublinami a korálovými snítkami jako žábry axolotla | vodni-b, `f9f76781146041a2a8eaef1616914d61` | a byla přeplněná a v malé velikosti nečitelná |
| 3703 | `vejce-ricni.png` | ptakopysk | čokoládová kůže a v ní řeka z australského opálu ve zlatých březích s jantarovými oblázky | ricni-a, `752f1646c89e424abd46ab243bf8d08b` | b byla pruhovaná a řeku nepřipomínala |
| 3704 | `vejce-zlate.png` | slepice | lité zlato s vytepanými klasy, tulipány a srdíčky a velký rubín ve tvaru srdce | zlate-c, `8ca7a03034214ed9b6dd9dc66538151b` | a byla prostá, b napůl červená, takže nesedělo jméno |
| 3705 | `vejce-hrbolate.png` | krtník | šedozelený kámen se skleněnými zelenými hrbolky v kruzích, čtvercové okénko do noci s hvězdou a červená tráva ve smaltu | hrbolate-c, `94b3189813884c938e54ccc5c02639e2` | a měla okénko jako vypínač, b málo hrbolků |

### Zpracování

1. Kresby (JPG 1024 × 1024) se zmenšily tak, aby samolepka měla výšku 787 px jako ostatní super vejce (Obří 850 px, je obří), stojí na čáře
   v 90 % výšky a pozadí má jednu barvu. Krémový okraj z `flash` byl do žluta, sjednotil se na odstín ostatních vajec. U Vodního vejce
   zmizela rozbitá bublina vlevo u žáber.
2. Podíl plochy proti konvexnímu obalu je u všech šesti 99,8 %, nic obrys nepřesahuje. Staré Hrbolaté mělo 99,05 %.
3. `scripts/hnizdo-art.py` udělal šest obrázků na vejce: `vejce-<název>`, `-scena` a skořápky `skorapka-<název>-spodni` a `-vicko`
   s maskami scény. Nové pravidlo `EGG_LINE` drží skutečnou tloušťku obrysu u Bodlinkového a Říčního vejce: měření počítalo tmavě hnědou
   skořápku k obrysu a scéna by obrys uřízla celý. Vodní a Říční jsou v `EGG_CREAM` (širší krémový okraj).
4. Obrysy prasklin v `nest-lihnuti-ui.js` přepočítal `scripts/vejce-obrys.py`.
5. Jiné odvozené obrázky tahle vejce nemají: karta, hnízdo, sklad, sbírka, obaly dárků, Burza i líhnutí kreslí tytéž soubory
   (`Nest.eggArt`, `Nest.shellArt`). Překreslený obrázek pod stejným jménem se ukáže hned díky seznamu otisků.

### Posouzení ostatních super vzácných vajec (22. 12. 2026)

- **Na úrovni nejlepších:** safírové, erbovní, nefritové, magmatické, dvojhlavé, šupinaté, ohnivé, ledové, peřité, velikonoční, halloweenské.
- **Příště překreslit:** Novoroční (ploché skvrny a čtyřlístky bez hloubky). Slabší jsou také Zkamenělé, Otisky a Nebeské.
- **Obrys přesahuje ozdoba:** Balvanové (mech dole), Vánoční (stužka), mírně Kovové.
- Vlastní vejce bezobratlých (oddíl 90) se nepřekreslují, bezobratlí se mají přesunout mezi vzácné a dostanou přírodní vejce (oddíl 106).

### Prompty

Celý prompt = začátek + ` Subject: ` + popis + mezera + konec.

Začátek:

```text
Premium collectible mobile game art, cartoon sticker illustration of one single extremely precious magical egg, as rich and beautiful as a crown jewel: thick dark maroon outline around the egg, a thin cream-colored sticker border around the whole egg, painterly cel shading with deep contrast, crisp intricate detail, strong glossy highlights, subtle rim light and a clear feeling of precious materials and depth. Single centered egg on a plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.
```

Konec:

```text
The egg must look rare and breathtaking at first sight, also when shown very small, so the main motif is big, bold and clearly readable. The egg stands upright, slightly turned to the right, a classic plump egg shape, wider at the bottom, its bottom resting on an invisible line at about 88 % of the image height, its height about 78 % of the image. All decoration is inlaid into the shell and lies completely inside the egg outline. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it. The cream sticker border follows the egg outline all around, also at the bottom, with no flat base and no stand. No nest, no animal, no face, no eyes, no cracks in the shell, no shadow, and nothing around the egg: no glow, no sparkles, no particles outside the egg (the game adds its own shimmer). Square image 1:1.
```

#### 3700. `vejce-bodlinkove.png` – Bodlinkové vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta c:

```text
an echidna's royal treasure egg: a dark polished chestnut-brown shell of precious eucalyptus wood with a deep satin gloss, densely covered from top to bottom with overlapping rows of plump glossy spines that lie flat like the coat of an echidna, all combed in one elegant S-shaped wave: each spine is creamy ivory with a golden base and a small dark tip; between the rows shines a warm glowing ochre-orange amber light from inside the egg, brightest along the S-shaped parting in the middle, where round amber drops and tiny gold eucalyptus leaves are inlaid; rich gold rim light, luxurious, warm, noble.
```

Nepoužitá varianta a (`be4f4b3772834a0696cd268909a7d0f6`):

```text
an echidna's treasure egg: a dark, soft-looking, polished chestnut-brown shell like fine leather and precious eucalyptus wood, completely covered with a sweeping crest of long slender quills that all lie perfectly flat on the shell like inlaid filigree: overlapping fan-shaped rows of glossy ivory-cream quills with golden shafts and dark tips, flowing from the top of the egg down around both sides in elegant curves; between the quills a warm ochre-orange light glows softly from inside the shell, like embers under bark.
```

Nepoužitá varianta b (`2b430fde074e40e399709fe50a480d74`):

```text
an echidna's treasure egg: a deep dark brown shell of polished tiger's-eye stone with silky golden light bands, decorated with a big symmetrical sunburst made of flat inlaid quills: many slender ivory and gold quills with dark tips radiate from one point low in the middle like a fan or a rising sun, in three layers of different length, all flat in the surface, framed by fine gold lines and tiny glowing ochre amber beads between the quill tips.
```

Nepoužitá varianta d (`c97f8084388c4ac0ab0279b2974939de`):

```text
an echidna's legendary egg: a shell of deep dark brown mother-of-pearl shimmering in bronze, copper and violet, with a large spiral of many flat inlaid spines curling from the outer edge into the centre like a rolled-up sleeping echidna: hundreds of slender ivory and pale gold spines with dark tips, big at the outside and tiny in the centre, layered like filigree; in the centre of the spiral glows one big round amber with a warm orange light that shines through the gaps between the spines; fine gold lines, deep contrast, precious jewel character.
```

#### 3701. `vejce-obri.png` – Obří vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta c:

```text
a giant ostrich egg turned into a monumental royal carving: a massive heavy egg of thick polished ivory shell with fine natural pores, its whole surface from top to bottom covered by one deep bas-relief like a precious cameo: in the upper half a huge radiant sun of polished gold with long engraved rays reaching up to the top of the egg, in front of it one broad flat-topped acacia tree in dark onyx and gold, below it golden savannah grass, and from both sides two big curling ostrich plumes of white mother-of-pearl with fine gold edges that embrace the whole scene from the bottom to the top; warm amber light glows from behind the carving, rich ivory, caramel, gold and black tones, monumental and luxurious. No animals.
```

Nepoužitá varianta a (`d796137e93684930a7c1e1d239e88c5b`):

```text
a giant ostrich egg turned into a precious carved cameo: a massive heavy egg with a thick polished ivory shell with fine natural pores; around its middle a wide deeply carved bas-relief panorama of the African savannah in layered ivory, caramel and amber tones: a huge golden setting sun, elegant flat-topped acacia trees, waving tall grass and distant hills, the carved landscape glowing warmly from behind as if lit from inside; narrow bands of polished gold and black onyx above and below the panorama. No animals in the landscape.
```

Nepoužitá varianta b (`63e5fd7d945c4d64aa5bedd909bd2e93`):

```text
a giant ostrich egg turned into a royal treasure: a massive heavy egg of polished ivory shell with fine natural pores, embraced from below by three big, soft, curling ostrich plumes carved in low relief, one black onyx plume between two white mother-of-pearl plumes, every plume edged with fine gold and curling elegantly at its tip; above them a golden sun disc inlaid in the ivory with thin engraved rays; deep warm shadows, luxurious and monumental.
```

#### 3702. `vejce-vodni.png` – Vodní vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta b:

```text
a magical water egg, a drop of translucent rose jelly holding a tiny lagoon: the lower third is filled with clear turquoise water with gentle wave rings and two pink water lilies with glowing golden centres, above them the jelly shines from deep magenta to pale pearl pink with coral-red feathery fronds framing both sides and shining bubbles with rainbow reflections rising to the top; an iridescent wet surface with a big glossy highlight. Everything is seen inside the translucent egg.
```

Nepoužitá varianta a (`0fe2034fbf1842979b67286b4d3e8889`):

```text
a magical water egg, translucent like clear jelly and rose glass: many layers of glowing pink light, a bright pearly rose core deep inside, and big feathery coral-red fronds, branched like delicate water plants or the gills of an axolotl, curling gracefully from both sides through the clear jelly; shining round air bubbles of different sizes with rainbow reflections rise through it, soft caustic light patterns of water and an iridescent opal sheen of pink, peach and turquoise on the surface, a big wet glossy highlight.
```

#### 3703. `vejce-ricni.png` – Říční vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
a river treasure egg made of Australian boulder opal: a supple dark chocolate-brown shell, soft like fine leather with a velvety sheen, and through it flows one broad meandering river of precious opal, winding in big S-curves from the top to the bottom, flashing turquoise, teal, emerald and violet with tiny golden glints and elegant ripple lines; the river banks are edged with thin polished gold and small round amber and honey-colored river pebbles set into the shell.
```

Nepoužitá varianta b (`3d73729611ab4fd7810edd6a6b08ac4d`):

```text
a river treasure egg at night: a supple dark chocolate-brown shell, soft like fine leather, wrapped in several wide flowing waves of inlaid opal and turquoise glass, each wave layered from deep teal to luminous aqua with fine gold wave crests in an elegant stylized Art Nouveau water pattern, a few glowing aqua drops between the waves, and warm honey-gold leather showing at the top and the bottom.
```

#### 3704. `vejce-zlate.png` – Zlaté vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta c:

```text
the legendary golden egg from a fairy tale: solid mirror-polished yellow gold, clearly a golden egg with gold covering almost the whole surface, bright lemon-yellow highlights, deep honey-amber shadows; big elegant folk-art ornaments embossed in the gold in shining relief: curling vines, ripe wheat ears, heart-shaped leaves and tulip-like flowers with tiny white pearls in their centres, only narrow gaps between the ornaments filled with deep red translucent enamel, and one large glowing heart-shaped ruby in a gold setting in the middle; luxurious, warm and radiant like a royal jewel egg.
```

Nepoužitá varianta a (`97fc0179403f4ba2ab0fcddcd619ff15`):

```text
the legendary golden egg from a fairy tale: pure mirror-polished yellow gold with deep amber shadows and brilliant white reflections, engraved with fine guilloche sun rays; around the middle a rich embossed garland of golden wheat ears and small flowers, set with round glowing red rubies and tiny white pearls, and an elegant ornamental gold lace border above and below; the gold shines from bright lemon to deep honey, luxurious like a royal jewel egg.
```

Nepoužitá varianta b (`1db6ea276cdf4f668562be49425496cf`):

```text
the legendary golden egg from a fairy tale: pure mirror-polished yellow gold with deep amber shadows and brilliant white reflections, covered with big elegant swirling folk-art ornaments embossed in the gold: curling vines, heart-shaped leaves and tulip-like flowers in shining relief, the background between them of deep translucent red enamel, tiny pearls in the flower centres and one large heart-shaped ruby in the middle; luxurious and warm.
```

#### 3705. `vejce-hrbolate.png` – Hrbolaté vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta c:

```text
a legendary dreamlike egg from a surreal fairy tale: a grey-green polished magic stone with a silky moss-green glow, densely covered with many perfectly round glossy domed beads of emerald and leaf-green glass in very different sizes, tightly arranged in graceful spiral rows like a sunflower, large in the middle and tiny toward the edge, glowing softly like drops of scented wax; in the upper middle one perfectly square opening in the stone with a narrow carved golden frame, behind it a deep blue night with one golden star; the lower third is a sea of flowing crimson-red grass blades in ruby enamel with fine gold edges, bending in the wind in front of the beads. The beads are inlaid and never cross the egg outline.
```

Nepoužitá varianta a (`297609f0a6164de18d6cc00a72fa848a`):

```text
a legendary dreamlike egg from a surreal fairy tale: a shell of deep grey-green celadon jade with soft moss-green clouds, covered with perfectly round glossy beads of emerald and leaf-green wax glass in different sizes, arranged in graceful spiral rows like a sunflower, every bead domed, shining and set in a thin gold ring, the beads flat enough to stay inside the egg outline; in the upper middle of the shell one small perfectly square window framed in polished gold, through which a warm golden light shines from inside; from the bottom long curved blades of crimson-red grass, inlaid in glowing ruby enamel, sweep upward between the beads.
```

Nepoužitá varianta b (`64266953106f4ffdae1891739d37e537`):

```text
a legendary dreamlike egg from a surreal fairy tale: a grey-green polished magic stone with a silky moss-green glow, its surface sprinkled with perfectly round glossy green glass pearls, large in the middle and tiny toward the top, glowing softly like drops of scented wax; the lower third is a sea of flowing crimson-red grass blades in ruby enamel with fine gold edges, bending in the wind; in the centre of the shell one small perfectly square window with a carved golden frame, behind it a tiny deep blue night with one golden star. The pearls are inlaid and never cross the egg outline.
```
