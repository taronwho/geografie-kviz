## 92. Zvířátka: 20 základních profilových obrázků ve stylu postaviček přes Gemini (č. 2900–2920)

**Stav: zapojeno 22. 12. 2026.** Přání uživatele: „V profilových obrázcích přegeneruj zvířátka, která jsou teď jen jako emotikony, ať jsou hezky ve stylu hry.“
Dvacet základních obrázků zdarma (skupina Zvířátka v Nastavení → Profil) se dřív kreslilo jako emoji. Teď je každé zvířátko samolepka
ve stylu postaviček (oddíl 9 a 26): tlustý tmavě vínový obrys, ploché barvy s jedním stínem, tenký krémový okraj, velké lesklé oči.

Uložená hodnota se nemění: v `profiles.avatar` zůstává emoji (databáze, starší verze aplikace, přátelé, schéma beze změny).
Mění se jen vykreslení: `social.js` má tabulku `ANIMALS` (emoji → id souboru a české jméno) a `animalArt(emoji)`,
`app.js` `avatarArt` ji použije jako první, takže obrázek se ukáže všude, kde se kreslí obrázek hráče (`avatarHtml`).
Ve výběru má každá dlaždice popisek jménem zvířete (`aria-label="Liška"`), ne emoji.

### Model, dávka a cena

- Zůstatek ElevenLabs podle oddílu 91 ze stejného dne: 71 znaků. ElevenLabs ani Higgsfield se nepoužily, jen Gemini-obrazky.
- Dávka **`batches/whxemy46t7yi5xb32t5hxfykfk75pjavz3t8`** (název `zviratka-profilovky`), model `gemini-3.1-flash-lite-image`
  (Nano Banana 2 Lite, `lite`), 1 : 1, 1K, 20 promptů jen podle textu. Výsledek 20 z 20 za pár minut. Cena asi **0,34 $**
  (batch za polovinu, asi 0,017 $ za obrázek). Výsledky jsou ve stejném pořadí jako seznam níž: 1. výsledek je č. 2900, 20. je č. 2919.
- Oprava přes `generate_image` (`lite`, 1K, asi **0,034 $**): **č. 2920** koala. Z dávky měla jako jediná přivřené ospalé oči,
  oprava dostala jako předlohu obrázek koaly z dávky (č. 2908) a pandu (č. 2901) jako vzor očí. Prompt:
  > Edit the first image (the koala sticker). Keep everything the same: the same koala, same grey fur, same pose, same head-and-shoulders crop, same thick dark maroon outline, same flat colors and cel shading, same thin cream sticker border closed all around the silhouette, same plain solid flat dark grey background #2d3034. Change only the eyes: make them big, round, wide open and shiny, looking at the viewer, with a small white highlight in each eye, exactly in the style of the eyes of the panda in the second image, and give the koala a small friendly smile. No sleepy or half-closed eyelids. No text, no letters, no watermark. Square image, aspect ratio 1:1.
- Celkem asi **0,37 $** za 21 obrázků.

### Zpracování

1. Zdroje uložené jako `branding/ikony/zvire-<id>.png` (u koaly opravený obrázek č. 2920).
2. `python3 scripts/zviratka-icons.py` (nebo jen vybraná id za názvem skriptu): výřez podle krémového okraje samolepky (`scripts/topic-icons.py`, režim `STICKER`
   odstraní vše mimo uzavřený okraj, pozadí `#2d3034` pryč), zmenšení na plátno jako u postaviček (`scripts/avatar-icons.py`:
   768 px, okraj 1/24), výsledek 192 × 192 px WEBP s průhledností (kvalita 88) do `icons/zviratka/<id>.webp`, celkem asi 276 kB.
3. Kontrola v kontaktním archu ve zvětšení 2× na světlém, tmavém a šachovnicovém pozadí a v malém kolečku 44 px vedle postaviček:
   bez halo a zbytků pozadí, nic useknutého, oči v pořádku (po opravě koaly), stejný styl a podobná velikost.
4. `sw.js` má seznam `ANIMAL_ART` v precache, `pages.yml` kopíruje celou složku `icons`. `tests/zviratka.test.js` hlídá,
   že každé emoji ze `Social.AVATARS` má obrázek, zdroj, české jméno a záznam v service workeru.

### Společný prompt

Celý prompt = začátek + popis zvířete + konec `Square image, aspect ratio 1:1.`

Začátek:

> Cartoon sticker character portrait in the style of a bold cartoon mascot sticker: thick dark maroon outline around every shape, flat bold colors with simple cel shading (one darker shade per color, one small highlight), a thin even cream-colored sticker border around the whole character, closed all around the silhouette. A single cute, friendly cartoon animal shown as a big head-and-shoulders portrait (tiny creatures and sea animals may show their whole small body), big expressive face with large shiny eyes looking at the viewer, centered and filling about 85 % of the frame with a little empty space around it, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). The animal is just itself: no clothes, no hat, no glasses, no jewelry, no accessories and no objects. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame, nothing floating around the sticker. No text, no letters, no numbers, no logo, no watermark. Original character, do not copy any existing cartoon character.

### Zvířata

1. **č. 2900** Liška 🦊 → `zvire-liska.png`, `icons/zviratka/liska.webp`
   > Animal: a cheerful red fox with bright orange fur, white cheeks, white muzzle and a fluffy white chest, big pointed ears with black tips and cream insides, a small black nose, a playful wide smile. Colors: bright orange, white, black ear tips.
2. **č. 2901** Panda 🐼 → `zvire-panda.png`, `icons/zviratka/panda.webp`
   > Animal: a chubby giant panda with a round white head, black round ears, black eye patches around friendly shiny eyes, black shoulders and arms, a small black nose, a happy open-mouth smile and rosy cheeks. Colors: white, black, soft pink cheeks.
3. **č. 2902** Žába 🐸 → `zvire-zaba.png`, `icons/zviratka/zaba.webp`
   > Animal: a happy round frog with big bulging eyes on top of its head, a very wide grinning mouth, a pale yellow-green throat and belly and a few darker green spots on its head, small front feet with round toe tips. Colors: bright leaf green, pale lime yellow, pink cheeks.
4. **č. 2903** Sova 🦉 → `zvire-sova.png`, `icons/zviratka/sova.webp`
   > Animal: a small fluffy round brown owl with mottled warm brown feathers and small cream spots, large round bright yellow eyes with dark pupils, a short pale yellow hooked beak, two small feather ear tufts, a cream chest with brown streaks, wings folded at its sides, a gentle smile in its eyes. Colors: warm chocolate brown, cream, bright yellow eyes.
5. **č. 2904** Chobotnice 🐙 → `zvire-chobotnice.png`, `icons/zviratka/chobotnice.webp`
   > Animal: a cute round octopus with a big round head, big happy eyes, a small smiling mouth and rosy cheeks, its curly tentacles spread out to both sides and at the bottom, rows of small pale round suction cups on the curled undersides. Colors: bright magenta pink, light pink suckers, purple shading.
6. **č. 2905** Jednorožec 🦄 → `zvire-jednorozec.png`, `icons/zviratka/jednorozec.webp`
   > Animal: a sweet white unicorn, head and neck in three-quarter view, a spiral golden horn, a flowing pastel rainbow mane in pink, purple and sky blue, big friendly eyes with long lashes, pink nostrils, rosy cheeks and a calm happy smile. Colors: white with lavender shading, golden horn, pastel rainbow mane.
7. **č. 2906** Tygr 🐯 → `zvire-tygr.png`, `icons/zviratka/tygr.webp`
   > Animal: a friendly tiger cub with a round orange face, bold black stripes on the forehead and cheeks, a white muzzle, white cheeks and a white chest, round ears with white insides, a pink nose and a cheeky toothy grin. Colors: bright orange, black stripes, white.
8. **č. 2907** Opice 🐵 → `zvire-opice.png`, `icons/zviratka/opice.webp`
   > Animal: a cheerful monkey with chocolate-brown fur around a heart-shaped light peach face, big round peach ears sticking out to the sides, big friendly eyes and a wide happy grin, a small tuft of hair on top of the head. Colors: chocolate brown, light peach face and ears.
9. **č. 2908** Koala 🐨 → `zvire-koala.png`, `icons/zviratka/koala.webp`
   > Animal: a cuddly koala with soft blue-grey fur, big round fluffy ears with white tufts, a large dark oval nose, sleepy happy half-closed eyes and a small smile, a white fluffy chest. Colors: blue-grey, white fluff, dark charcoal nose.
10. **č. 2909** Tučňák 🐧 → `zvire-tucnak.png`, `icons/zviratka/tucnak.webp`
   > Animal: a round little penguin chick with a glossy dark navy-black head and back, a white face patch around big friendly eyes, a white belly, a short bright orange beak, one small flipper raised in a happy wave, rosy cheeks. Colors: dark navy black, white, bright orange beak.
11. **č. 2910** Motýl 🦋 → `zvire-motyl.png`, `icons/zviratka/motyl.webp`
   > Animal: a cute butterfly seen from the front with a small round smiling face and two curly antennae with round tips, its four big rounded wings spread wide to both sides, bright sky-blue wings with darker royal blue edges and a few simple round white spots, a small dark blue fuzzy body. Colors: sky blue, royal blue, white spots.
12. **č. 2911** Želva 🐢 → `zvire-zelva.png`, `icons/zviratka/zelva.webp`
   > Animal: a smiling little turtle seen from the front, its round green head with big kind eyes and a happy smile peeking forward out of its shell, both front legs raised to the sides in a cheerful hello, a domed olive and brown shell with simple hexagon plates, a pale yellow belly plate. Colors: grass green skin, olive and brown shell, pale yellow belly.
13. **č. 2912** Delfín 🐬 → `zvire-delfin.png`, `icons/zviratka/delfin.webp`
   > Animal: a playful dolphin rising upward, its smooth bright cerulean blue body with a pale aqua belly, a long rounded snout with a happy open smile, a curved dorsal fin and one flipper visible, a cheerful shiny eye. Colors: bright cerulean blue, pale aqua belly.
14. **č. 2913** Včela 🐝 → `zvire-vcela.png`, `icons/zviratka/vcela.webp`
   > Animal: a round fuzzy bee with a happy face, bold sunny yellow and black stripes, two small translucent pale blue wings, two short curly antennae with round tips, big shiny eyes and rosy cheeks, no stinger visible. Colors: sunny yellow, black, pale blue wings.
15. **č. 2914** Ježek 🦔 → `zvire-jezek.png`, `icons/zviratka/jezek.webp`
   > Animal: a cute hedgehog with a round cream face, a small black button nose, small round ears, big friendly eyes and a happy smile, surrounded by a crown of soft rounded warm brown spines around its head and back. Colors: warm brown spines, cream face, pink cheeks.
16. **č. 2915** Velryba 🐳 → `zvire-velryba.png`, `icons/zviratka/velryba.webp`
   > Animal: a happy round whale seen from the side and a little from the front, a big smiling mouth, a friendly eye, a deep ocean blue body with a pale sky blue belly with a few grooves, a small tail curling up behind it, a small simple water spout fountain rising from the blowhole on top of its head, everything inside the sticker border. Colors: deep ocean blue, pale sky blue belly, white water spout.
17. **č. 2916** Králík 🐰 → `zvire-kralik.png`, `icons/zviratka/kralik.webp`
   > Animal: a sweet white bunny with two long upright ears with pink insides, a small pink nose, big friendly eyes, two small front teeth in a happy smile, fluffy white cheeks. Colors: white with soft lilac-grey shading, pink ears and nose.
18. **č. 2917** Kočka 🐱 → `zvire-kocka.png`, `icons/zviratka/kocka.webp`
   > Animal: a cute grey tabby kitten with darker grey stripes on the forehead and cheeks, a white muzzle and white chest, big green eyes, pointy ears with pink insides, a small pink nose, a few short whiskers and a content smile. Colors: silver grey, dark grey stripes, white, green eyes.
19. **č. 2918** Pes 🐶 → `zvire-pes.png`, `icons/zviratka/pes.webp`
   > Animal: a happy puppy with golden cream fur, one floppy warm brown ear and one floppy cream ear, a brown patch around one eye, a big black nose and a pink tongue sticking out of a wide smile. Colors: golden cream, warm brown patches, pink tongue.
20. **č. 2919** Vydra 🦦 → `zvire-vydra.png`, `icons/zviratka/vydra.webp`
   > Animal: a cute river otter with sleek warm chestnut-brown fur, a light cream face and chest, small round ears, a dark brown nose, a few short whiskers, big friendly eyes, both little front paws held together in front of its chest and a happy smile. Colors: chestnut brown, cream, dark brown nose.
