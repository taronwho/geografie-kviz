## 105. Hnízdo – 23 krásných super vzácných a legendárních vajec přes Gemini (č. 3700–3705 a 3715–3731)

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

Tohle bylo posouzení po prvním kole, všechna kromě Safírového pak překreslilo druhé kolo níž.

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

### Druhé kolo: dalších 17 super vzácných a legendárních vajec (č. 3715–3731)

Stejné přání uživatele („Všechna super vzácná musí být fakt cool a krásná vždycky“). Na společném archu vedle prvních šesti vypadala většina
starších vajec ploše, proto se překreslila všechna kromě Safírového, které obstálo. Balvanovému, Vánočnímu a Kovovému navíc přesahoval
mech, stužka a pás přes obrys. Vejce bezobratlých (oddíl 90) se vynechala, patří mezi vzácná a mají přírodní vejce (oddíl 106).

| Dávka | Model | Obsah | Odhad ceny |
| --- | --- | --- | --- |
| `batches/9sqnhf6p5onimoci6i7oslo3m6wi9zos1a56` | `lite`, 1K | varianta a u 15 vajec | 0,252 $ |
| `batches/2oenwimxfnnafk1fll45v50slq3xgf2oilmd` | `lite`, 1K | varianta b u 15 vajec | 0,252 $ |
| `batches/8vij1b5w3bi0xz7upveu3mj287lvsyxnc3f9` | `lite`, 1K | Nefritové a, b, Erbovní a, b, Magmatické c, d | 0,101 $ |

Celkem asi **0,61 $** za 36 obrázků, vše jen podle textu, bez předlohy. ElevenLabs ani Higgsfield se nepoužily.

| Č. | Soubor | Kdo se vylíhne | Podoba | Vybráno | Proč ne ostatní |
| --- | --- | --- | --- | --- | --- |
| 3715 | `vejce-supinate.png` | dráček | smaragdové šupiny ve zlatých objímkách, několik celozlatých a zespodu prosvítá žár | supinate-a, `c735044449af4fdfb5db1a636a6b4ed4` | b působila spíš jako závěs s broží než jako šupiny |
| 3716 | `vejce-ohnive.png` | fénix | rudý smalt, v něm plameny přecházejí v ohnivá pera se zlatými oky | ohnive-a, `9c68cfc435e54bab91631c546e9ba151` | b byl jen táborák na uhlí |
| 3717 | `vejce-ledove.png` | tučňák | broušený ledový krystal, stříbrná vločka s perlou a mrazové kapradiny | ledove-b, `85e64a166e674d71a13999d4ca53b9f5` | a měla krajinu s ledovcem, ve 48 px nečitelnou |
| 3718 | `vejce-kovove.png` | robot | leštěná ocel a měď s nýty, za sklem uprostřed svítí hodinový stroj, nahoře šroub | kovove-a, `e55ebb8159cc43eba7ba734db2e47af6` | b byla studená a šroub nenápadný |
| 3719 | `vejce-otisky.png` | raptor | tmavá břidlice s třemi žhnoucími tříprstými stopami a zlatými kapradinami | otisky-a, `2eec91afb1374cd794325ddd1a770819` | b měla stopy jako zlatá brož, kámen se ztratil |
| 3720 | `vejce-zkamenele.png` | pterodaktyl | tyrkysový kámen, zlatý amonit a zlatá zkamenělá kapradina | zkamenele-b, `b8b03f3eaf1049e6b94700e5c7ed0a9f` | a byla příliš hnědá a drobná |
| 3721 | `vejce-nebeske.png` | albatros | perleťové mraky, stříbrné stuhy větru, slunce a moře na obzoru | nebeske-a, `2b1ba3c51d9e46af97eee5bfd6f5efb2` | b byl vír bez nebe i moře |
| 3722 | `vejce-balvanove.png` | pták Noh | tmavý balvan se zlatými žílami, uprostřed otevřená drúza zlatých krystalů | balvanove-a, `68c266f9ce854b71b103be494ceb8fec` | b připomínala kořeny a mozek |
| 3723 | `vejce-vanocni.png` | hýl | ledově modrý smalt s vločkami, granáty a zlatou mašlí s cesmínou, vše uvnitř obrysu | vanocni-a, `fdec7960e45d4afd8d0b643228dc32bd` | b měla cesmínu přes půl vejce a prázdný sníh |
| 3724 | `vejce-velikonocni.png` | slepice | vínová kraslice se zlatým květem, kopretinami, chrpami a perličkami | velikonocni-a, `4cd284aa82e24eaa92e7892aaa0cc2c3` | b měla tmavý podklad, kraslice to byla méně |
| 3725 | `vejce-halloweenske.png` | halloweenský dráček | fialová noc, velký měsíc s netopýry, tři svítící dýně a barevná mlha | halloweenske-a, `2ba2c7ab995545cb88872b6d7e5556b0` | b měla jednu dýni a ploché netopýry |
| 3726 | `vejce-novorocni.png` | želvička | nahoře zlatý ohňostroj v lahvově zelené noci, dole zlato se smaragdovými čtyřlístky | novorocni-a, `dbd1052f0dbe4603b2909e02cb0eb77d` | b byla želví krunýř, Nový rok v ní nebyl |
| 3727 | `vejce-perite.png` | hipogryf | velká stříbrná a fialková pera ovíjejí hvězdnou noc s perlami | perite-b, `738be643c74145868dec26fed790e8c5` | a byla dvě křídla s broží, nepůsobila jako skořápka z peří |
| 3728 | `vejce-dvojhlave.png` | amfisbaena | nahoře zelený smalt, dole perleť a zlatý pás dvou hadů, kteří drží smaragd | dvojhlave-a, `f6166095a0aa4c6baf1fb8c55584a0bc` | b byla nakloněná jako jin a jang, hranice se láme při líhnutí |
| 3729 | `vejce-nefritove.png` | nága | mléčný nefrit a zlatý lotos s rubínem ve zlatých úponcích | nefritove-a, `b890a2b6103f4cb8b775e2ec09fcc02c` | b měla hada, který skoro prozradil, kdo se vylíhne |
| 3730 | `vejce-erbovni.png` | kokatrice | bronz, zlatá křídla kolem štítu se smaragdovými šupinami, karmínový pás a rubín | erbovni-b, `638c8a4946c5482cb9376266fc31ff3a` | a měla na štítu kříž |
| 3731 | `vejce-magmaticke.png` | salamandr | leštěný obsidián, kterým od vrcholu teče lávová řeka do jezírka žáru | magmaticke-d, `08f77a7c9e9f457c9755938f29f475c5` | a měla nalepené plamínky, b prázdný vršek, c působila jako kytka z kamenů |

**Zpracování:** stejné jako u prvních šesti (výška 787 px, Balvanové a Nefritové 850 px, čára v 90 % výšky). Krémový okraj se staví
rovnoměrně 16 px od vínového obrysu, takže scéna za obrysem nic nenechá. Podíl plochy proti konvexnímu obalu je u všech 17 asi 99,8 %, nic
obrys nepřesahuje. Tmavá vejce potřebují `EGG_LINE` v `scripts/hnizdo-art.py` (skutečná tloušťka obrysu), jinak by ho scéna uřízla celý.

### Světlý proužek kolem obrysu u přírodních vajec (22. 12. 2026)

U 32 přírodních vajec (oddíly 91, 97 a 98) byl krémový okraj zdroje široký až 28 px a maska scény ho celý neschovala, takže ve hnízdě bylo
kolem obrysu vidět tenkou světlou čáru. Okraj zdrojů je zúžený na 16 px, vejce, scény a skořápky jsou nově převedené a přepočítané jsou i
obrysy prasklin (`scripts/vejce-obrys.py`) a podklady pro nátěr (`scripts/vejce-nater.py`). Páv má nově vlastní podklad, jeho jemné tečky
těsně překročily práh `SPOTTED`.

**Druhá várka (23. 12. 2026):** stejný proužek mělo i 27 starších vzorovaných vajec (okraj zdroje 22 až 29 px) a po zpřísnění měření
ještě osm přírodních (puštík brýlatý, puštík bělavý, sýc rousný, tukan, kachna, labuť, vrabec a čáp, okraj 20 až 25 px). Všechny
zdroje mají teď okraj 16 až 17 px. Nic se nekreslilo, jen se zúžil okraj a obrázky se převedly znovu (u vzorovaných vejce, `-scena`, `-skorapka`
a `-vzor`, u přírodních i vlastní skořápky a podklady nátěru):

- oválné: květinové, lístkové, hvězdičkové, mrazivé, spirálové, krajkové, perlové, vlnkované, kosočtverečné, vějířové, klikaté, girlandové,
  vitrážové, paví a krystalové,
- kulaté: pruhované, puntíkaté, mramorované, měsíční a hvězdné,
- velké: pruhované, srdíčkové, mramorované a mandalové,
- protáhlé: pruhované, kropenaté a mramorované.

Obrysy prasklin jsou přepočítané. Vrstvy nátěru `nater-<vzor>.webp` se změnily jen u devíti vzorů, u ostatních vyšly stejně jako dřív.
Vlastní skořápky vzorovaná vejce nemají, hra na jejich obrys natahuje obecné. Měření: na úplném kraji scény nesmí být víc než 2 % pixelů
světlejších než vlastní obrys vejce, po opravě to splňuje všech 111 vajec. **Pravidlo pro nové zdroje se tím zpřísňuje:** krémový okraj
nejvýš 18 px, už při 20 px zůstávala ve scéně tenká šedá linka.

### Prompty druhého kola

Celý prompt = začátek + ` Subject: ` + popis + mezera + konec.

Začátek:

```text
Premium mobile game art, cartoon sticker of one single extremely precious magical egg, rich as a crown jewel: thick dark maroon outline, thin cream sticker border all around, painterly cel shading, deep contrast, crisp intricate detail, strong glossy highlights, precious materials and depth. Centered on a plain flat dark grey background #2d3034, no shadow, no text.
```

Konec (místo `NIC` je `no animal, no face, no cracks`, u Halloweenského `no cracks`, u Zrcadlového `no other animals, no cracks`
a u vajec s puklinami `no animal, no face, shell not broken`):

```text
Breathtaking at first sight, the main motif big, bold and readable even when tiny. Upright classic plump egg shape, wider at the bottom, height 78 % of the image. All decoration is inlaid and lies completely inside; the silhouette is one smooth rounded egg outline with nothing sticking out, the cream border follows it also at the bottom, no base, no stand. No nest, NIC, no glow or sparkles outside the egg. Square 1:1.
```

#### 3715. `vejce-supinate.png` – Šupinaté vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
a young dragon's treasure egg: covered with big overlapping dragon scales, every scale a thick piece of polished translucent emerald glass with its own light inside, thin rims of bright gold around each scale, the colors flowing from bright lime green at the top through emerald to deep forest green at the bottom; about one scale in eight is made of solid mirror-polished gold; from the gaps between the scales near the bottom shines a warm golden glow like a dragon's hoard.
```

Nepoužitá varianta b (`697b298989284541b0156fc105cacdf6`):

```text
a young dragon's treasure egg: emerald green dragon scales of polished malachite and green glass sweep in two big curtains to the left and right and open in the middle like a treasure chest; in the almond-shaped opening in the middle lies one huge round golden topaz glowing with warm light, framed by a carved gold border; golden freckles and a few pure gold scales are scattered among the green ones; rich depth and strong contrast of emerald and gold.
```

#### 3716. `vejce-ohnive.png` – Ohnivé vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
a phoenix fire egg: a shell of glowing fire opal, deep ruby red at the top, in which big blazing flames rise from the bottom in elegant S-curves; every flame is shaped like a long phoenix tail feather with a teardrop eye of molten gold at its tip, layered in translucent ruby, orange and sunny yellow enamel with thin gold wires between the colors; the egg glows from inside, brightest near the bottom, tiny gold sparks inlaid in the red glass.
```

Nepoužitá varianta b (`8a99aca5ac9b46a2b1a3454b064473b5`):

```text
a phoenix fire egg: the lower quarter is a bed of dark charcoal embers with glowing orange veins, and from it a huge magnificent flame of layered stained glass rises and fills the whole egg, white-gold in its heart, then amber, orange, scarlet and deep crimson at the edge, the tongues of the flame curling like phoenix plumes edged in polished gold; intense inner light, dramatic, luxurious.
```

#### 3717. `vejce-ledove.png` – Ledové vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta b:

```text
a royal ice egg: a shell cut like a giant diamond from pale blue and deep sapphire-blue ice with large sharp facets that flash in white, aqua and violet; in the middle one huge six-pointed snowflake of polished silver set with small diamonds and a round pale blue moonstone in its centre; delicate white frost ferns grow from the bottom over the lower third; icy blue light shines from inside.
```

Nepoužitá varianta a (`d554e1d32ac14ce5ae8a9154247b6227`):

```text
a penguin's polar treasure egg: a drop of crystal-clear antarctic ice with a whole polar night captured inside: deep midnight-blue sky with big flowing ribbons of southern lights in turquoise, green and violet, below them a shining white-blue iceberg mirrored in dark calm water; the edges of the egg are framed by thick sparkling hoarfrost ferns of white and silver crystals inlaid in the shell; cold, luminous, breathtaking.
```

#### 3718. `vejce-kovove.png` – Kovové vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
a clockwork robot egg: a shell of curved polished steel and warm copper plates joined with neat rows of round brass rivets; in the middle one big round porthole with a thick brass ring and curved glass, through which you see golden gears, cogwheels and springs lit by a warm orange glowing core; one big slotted brass screw at the top inside the outline, engraved fine lines on the steel, blue-white metallic reflections and orange light; every plate and rivet is flat enough to stay inside the smooth egg outline.
```

Nepoužitá varianta b (`056c5996c39d41eebfaee168e197ce41`):

```text
a precious inventor's egg: gunmetal-blue polished steel armour plates with bevelled golden edges and brass rivets that slide apart in a spiral like a camera shutter, and in the middle they reveal a radiant round turquoise-blue energy core surrounded by tiny golden cogwheels; thin glowing turquoise lines run along the plate joints like circuits; one polished brass screw with a cross slot sits in the lower part; elegant, high-tech and luxurious. The plates never cross the egg outline.
```

#### 3719. `vejce-otisky.png` – S otisky vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
a raptor's primeval egg: a shell of dark polished basalt and slate with fine natural layers, crossed from the bottom to the top by a trail of three big three-toed dinosaur footprints pressed deep into the stone, each print filled with glowing liquid amber and gold that lights the edges of the stone from inside; thin golden fern leaves are inlaid in the dark stone around the prints; warm light against the dark stone, mysterious and precious.
```

Nepoužitá varianta b (`60e3e7a00a2846a78a4cbbe51c074d49`):

```text
a raptor's primeval egg: a shell of warm polished petrified wood and red-brown jasper with flowing cream, rust and dark brown bands, and in it one huge three-toed dinosaur footprint in the middle and two small ones above and below, inlaid with shimmering fire opal in red, orange and green, every footprint outlined with a thick rim of polished gold; tiny amber drops around, deep relief, rich gloss.
```

#### 3720. `vejce-zkamenele.png` – Zkamenělé vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta b:

```text
a primeval fossil treasure egg: a deep teal-blue polished stone shell like an ancient sea, with a large cut ammonite of glowing honey amber and gold in the lower middle, its spiral chambers shining from inside like little lamps, and a big fossil fern of pure gold sweeping in one elegant arc from the bottom over the ammonite to the top; tiny gold and copper mineral flecks like stars in the stone; carved relief, rich contrast of teal and amber.
```

Nepoužitá varianta a (`e0e885b4741844af8275ef3bd532ad60`):

```text
a primeval fossil treasure egg: honey-golden polished sandstone in which one huge spiral ammonite fills the middle of the egg, its shell completely opalized to ammolite and flashing in ruby red, emerald green, gold and violet, every chamber edged with fine gold; big elegant fossil fern leaves of dark bronze and gold frame it from the left and right; deep carved relief, warm light, a museum jewel.
```

#### 3721. `vejce-nebeske.png` – Nebeské vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
an albatross's sky egg: a deep azure enamel sky fading to a peach and rose sunrise at the horizon, with big plump clouds carved from mother-of-pearl in several layers, every cloud edged with fine gold; long elegant spirals of wind in silver and pearl wind through the whole egg between the clouds; at the bottom a dark turquoise ocean with stylized white wave crests, golden sun rays behind the clouds; depth, light and freedom.
```

Nepoužitá varianta b (`b0066babe9a34c0681f4985554e24cf9`):

```text
an albatross's sky egg: a shell of deep lapis lazuli and sky-blue glass in which one mighty swirl of wind, made of flowing bands of white pearl, pale aqua and silver, spirals from the outside to the centre and carries plump mother-of-pearl clouds with golden rims; in the calm centre of the swirl shines a small golden sun; elegant Art Nouveau line, glossy, luminous and airy.
```

#### 3722. `vejce-balvanove.png` – Balvanové vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
a giant roc's mountain egg: a massive boulder of dark grey granite polished on the surface, heavy and monumental, split by broad rivers of pure liquid gold like lightning; in the middle the stone opens into a big almond-shaped geode full of sparkling golden citrine and smoky quartz crystals that glow warmly from inside; carved rough stone texture with silver mica glints, deep shadows; everything including the crystals lies below the smooth egg surface.
```

Nepoužitá varianta b (`399fb1f38eaa4f1eaca8cf6a4b0546eb`):

```text
a giant roc's mountain egg: a massive polished boulder of dark blue-grey granite with silver mica glints, and in it thick veins of pure gold that branch symmetrically from the middle to both sides like two huge outspread wings made of golden lightning; the veins are deep, shining and bevelled, with small raw gold nuggets at the crossings, and a warm golden light shines from inside through them; monumental, ancient, powerful.
```

#### 3723. `vejce-vanocni.png` – Vánoční vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
a precious Christmas jewel egg: pale blue-green celadon enamel with a silky winter glow, sprinkled with small round dots of dark plum garnet set in gold; around the middle runs a wide flat inlaid ribbon of engraved gold with a big elegant golden bow in low relief, in the middle of the bow a cluster of three shiny red rowan berries of ruby with two small green enamel leaves; above and below the ribbon fine silver snowflakes and tiny pearls like falling snow. The ribbon and the bow are flat inlays and end exactly at the outline, they never cross it.
```

Nepoužitá varianta b (`b6caa9d6e6b14b3cbcf830c81d0b5717`):

```text
a precious Christmas jewel egg: a shell of glowing teal-blue enamel over engraved sun rays, the lower part covered with a soft snowdrift of white mother-of-pearl, small dark ruby dots scattered above it like berries; a golden ribbon is inlaid as a graceful spiral from the bottom to the top, engraved with snowflakes and set with small pearls; a branch of holly in green enamel with bright ruby berries crosses the middle; luxurious, festive, warm. The ribbon is a flat inlay completely inside the outline.
```

#### 3724. `vejce-velikonocni.png` – Velikonoční vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
the most beautiful Easter egg of all, a masterpiece of Moravian folk art: deep glossy crimson lacquer covered with rich hand-painted ornament in raised enamel: one huge sun-yellow and orange flower in the middle with many layered petals and a golden centre, around it white daisies, blue cornflowers, green curling leaves and red hearts, borders of tiny white pearl dots like lace above and below, fine gold lines around every shape; shiny, deep, festive colors with real depth and light.
```

Nepoužitá varianta b (`9dfc9088d106452f86dd2b972acc2b78`):

```text
the most beautiful Easter egg of all, a masterpiece of folk art: a black-blue night lacquer shell completely covered with a symmetrical bouquet of big glowing folk flowers, tulips, daisies and pomegranates in raised enamel of crimson, coral, orange, yellow, turquoise and white, each petal shaded and outlined with fine gold, with curling green leaves and rows of tiny white dots; glossy, magnificent, like a precious lacquer box.
```

#### 3725. `vejce-halloweenske.png` – Halloweenské vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
a magical Halloween egg: a deep violet amethyst night captured in glass; a huge glowing pale golden full moon in the upper middle with three elegant black bats flying across it, at the bottom three carved pumpkins with friendly glowing orange grins, lit from inside, standing in curling purple and turquoise mist, twisted dark branches framing both sides, small golden stars inlaid in the violet sky; rich light, depth and magic.
```

Nepoužitá varianta b (`c9e2b3261eb943d6b90f045916196ca7`):

```text
a magical Halloween egg: black onyx and purple enamel with polished gold ornaments; in the middle one huge carved pumpkin of glowing orange glass and amber with a cheeky friendly grin, lit by a warm candle from inside, above it bats of black onyx with gold edges flying in an arc under a thin crescent moon of gold, swirls of violet smoke and tiny golden stars around; luxurious and playful.
```

#### 3726. `vejce-novorocni.png` – Novoroční vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
a lucky New Year's egg of a little turtle: a supple leathery shell in deep green and gold; the upper half is a midnight emerald sky with three big bursting fireworks of fine gold rays and tiny ruby and topaz sparks, the lower half is densely set with four-leaf clovers of polished emerald, each leaf heart-shaped with a gold edge and a tiny diamond in the middle, large clovers at the front and smaller ones around; festive, glittering, joyful.
```

Nepoužitá varianta b (`0f01d7a53e044a12a8f89baacadd10ff`):

```text
a lucky New Year's egg of a little turtle: the shell is divided like a turtle's carapace into big rounded hexagonal plates of glowing green and honey-gold enamel with thick bevelled golden borders; in the middle of every plate lies one four-leaf clover of cut emerald with heart-shaped leaves and a tiny golden centre; golden firework rays are engraved behind the clovers and shine through the green enamel; leathery warmth, rich depth, festive.
```

#### 3727. `vejce-perite.png` – Peřité vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta b:

```text
a legendary hippogriff's egg: the shell is completely covered with long fine feathers of shimmering silver, layered like a precious cloak and flowing in one elegant spiral from the top to the bottom, their tips changing from pearly white to periwinkle blue and violet with a real pearl gloss; between the feathers small round moonstones and diamonds glow like stars; deep blue shadows between the layers, strong silver highlights, moonlight.
```

Nepoužitá varianta a (`fe829e373dda4ef9b21a9649c111255a`):

```text
a legendary hippogriff's egg: two great folded wings of silver and mother-of-pearl feathers embrace the whole egg from both sides, hundreds of fine layered feathers with silver shafts, shimmering in pale lavender, ice blue and rose; between the wings in the middle glows one big oval moonstone with a soft blue inner light, set in delicate silver filigree; tiny pearls along the feather edges, moonlit, noble and magical. The wings are inlaid relief completely inside the outline.
```

#### 3728. `vejce-dvojhlave.png` – Zrcadlové vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
a legendary mirror egg: the upper half is deep polished green jade carved with fine snake scales and gold lines, the lower half is its mirror image in white mother-of-pearl with the same carved scales and rose and aqua shimmer; around the middle runs a wide rich golden belt formed by two big golden snakes with detailed scales, whose noble heads meet in the middle and together hold one large round emerald, their eyes are small rubies; ornamental gold filigree above and below the belt; perfect symmetry, royal treasure. The belt is a flat inlay and ends exactly at the outline.
```

Nepoužitá varianta b (`b237d6c9d843487793554c7e545c7d04`):

```text
a legendary mirror egg divided by a flowing S-shaped golden line like yin and yang: one side is luminous deep green jade, the other side white mother-of-pearl with rainbow shimmer, and along the line two elegant golden snakes with finely engraved scales and ruby eyes wind around each other, one head up in the green half and one head down in the pearl half, mirrored exactly; each half carries fine carved scales and one round gem of the other half's color; precious, balanced, mysterious.
```

#### 3729. `vejce-nefritove.png` – Nefritové vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta a:

```text
a legendary naga's egg: a mirror-polished imperial jade stone, luminous emerald and teal green with cloudy depth and light glowing from inside, laced with flowing veins of pure gold; the golden veins grow together in the middle into one huge open lotus flower carved in jade in several layers of petals, every petal edged with gold, with a big glowing drop-shaped ruby in its heart; a few small rubies sit at the crossings of the veins; serene, royal, mysterious.
```

Nepoužitá varianta b (`a01927c1dacf4d34aa0227b28eb571e7`):

```text
a legendary naga's egg: a smooth polished sea-green jade stone with deep translucent emerald light inside, wrapped in one broad elegant spiral of finely carved jade snake scales edged with gold that winds from the bottom to the top; between the coils the smooth green stone is laced with branching veins of pure gold like rivers; in the middle one big round ruby in an ornate golden flame-shaped setting, small rubies along the spiral; temple treasure, deep relief, luminous.
```

#### 3730. `vejce-erbovni.png` – Erbovní vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta b:

```text
a legendary cockatrice's heraldic egg of gleaming golden bronze: two big sweeping fans of golden feathers in deep relief rise from the bottom along both sides like the supporters of a coat of arms and frame a large shield-shaped field of emerald dragon scales in the middle; a wide diagonal crimson enamel sash with golden edges and round rubies crosses the scales; above the shield fine medieval gold filigree with one big ruby; warm bronze shadows, brilliant gold highlights, noble and powerful.
```

Nepoužitá varianta a (`dd0e991dfaba4bb099a6a64a1154c365`):

```text
a legendary cockatrice's heraldic egg of gleaming golden bronze: the upper half is covered with big layered rooster feathers in polished gold and copper relief, the lower half with overlapping emerald-green dragon scales with golden rims; across the middle runs a wide crimson enamel band edged with gold and set with big round rubies, and in its centre lies one large ornate knightly shield, divided into a crimson and an emerald field with a golden ray cross; royal, medieval, magnificent.
```

#### 3731. `vejce-magmaticke.png` – Magmatické vejce

Kam: hnízdo, sklad, karta vejce, sbírka, dárky a Burza. Vybraná varianta d:

```text
a legendary fire salamander's egg: polished black obsidian glass with sharp violet and white reflections, split by broad curving rivers of flowing lava that wind from the top to the bottom like the pattern on a fire salamander, bright yellow in the middle, orange and deep red at the banks, every river bank edged with hot gold; between the rivers thin glowing golden cracks branch through the black glass; the bottom rests in a bright lake of lava that lights the black stone from below; dramatic, precious, hot. No small flame symbols.
```

Nepoužitá varianta a (`294e6a82983441c38fc1cb743aad9ca2`):

```text
a legendary fire salamander's egg: thick polished plates of black obsidian glass with sharp violet and white reflections float on bright flowing lava; wide glowing rivers of molten gold and orange run between them in big swirling curves, brightest in the middle where they form one large blazing spiral, and the edges of the black plates glow red-hot; tiny golden flames are engraved in the obsidian; intense heat, extreme contrast of black and fire.
```

Nepoužitá varianta b (`fabc6cdc55e44cd3be0e5d22e28c9def`):

```text
a legendary fire salamander's egg: a shell of black volcanic obsidian with a mirror gloss, and across it from the bottom to the top a broad pattern of glowing golden-orange flame-shaped patches like the spots of a fire salamander, each patch filled with moving molten lava and edged with bright gold, connected by fine glowing golden veins; the bottom of the egg is a sea of glowing lava that lights the black glass from below; dramatic and precious.
```

Nepoužitá varianta c (`e4da46aa58ee47ed8959317e4ee9f5c0`):

```text
a legendary fire salamander's egg: big sharp-edged facets of black obsidian glass with violet and white mirror reflections, and between them a network of wide glowing seams of molten gold and orange lava, white-hot in the middle of the egg where they meet in one blazing star-shaped heart, getting thinner and redder toward the edges; the edges of the black glass glow red-hot, fine gold dust is inlaid in the obsidian; intense heat and extreme contrast of black and fire. No small flame symbols.
```
