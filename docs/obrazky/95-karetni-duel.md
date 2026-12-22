## 95. Karetní duel: obecná grafika – hrací plocha, rub, ozdoby rámečků, lucerny, ikony, znaky skupin, efekty, soupeři, Mudrlant a výsledky (č. 3100–3151)

Obecná grafika nové hry Karetní duel (karetní souboj proti botům a hráčům: hrdina je parťák, mana jsou lucerničky Moudrosti 1 až 6,
každé kolo otázka, nejvýš 4 tvorové na straně, jedna společná karta Prostředí uprostřed, skryté Lsti; skupiny Sovy, Ptáci, Plazi,
Bezobratlí a Bájní tvorové). Ilustrace jednotlivých karet Vědění, Prostředí a Lsti přijdou později zvlášť. Karty tvorů používají hotové
obrázky z Hnízda (`icons/hnizdo/hnizdo-<druh>-<fáze>.webp`), nic z nich se negenerovalo znovu.

**Stav: dodané a převedené (22. 12. 2026), zatím nezapojené.** Obrázky jsou v `icons/duel/` (73 souborů, asi 1,6 MB), zdroje
v `branding/duel/` (51 souborů). Kód hry je nepoužívá a nejsou v precache service workeru (`sw.js`); `pages.yml` kopíruje celou složku
`icons`, takže jsou na webu hned po nasazení. Žádný test zatím nehlídá, že se `icons/duel/*` používají. Při zapojení je dobré dát do
precache jen to, co je vidět hned (plocha, rub, rámy, lucerny, ikony), a efekty načítat líně.

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K. Co šlo popsat jen textem, šlo třemi dávkami `submit_image_batch`
(36 obrázků po asi 0,017 $, asi 0,61 $, všech 36 použitelných, žádný se neopakoval):

- `batches/jtmnkcm63j7qcd3hgf1c8ieevmzb74d2yyl3` (`duel-archy-16x9`): 6 archů (lucerny, drahokamy, rohy, znaky typů, znaky skupin,
  pírka a listí), odhad 0,101 $.
- `batches/m0yyacbjs6fbzqwe8q3hycmaktk0e7nn39l6` (`duel-karty-3x4`): rub karty a 5 pozadí ilustrací podle skupiny, odhad 0,101 $.
- `batches/3dmvq7ufvd3qc7w48o3c6eioc0laoetyenp8` (`duel-ikony-1x1`): 9 ikon, peříčko štěstí, podstavec, 2 rámy hrdiny, obláček,
  dlaždice, textura Lsti a 8 efektů, odhad 0,403 $.

Přes `generate_image` s předlohou 16 obrázků po asi 0,034 $ (asi 0,54 $): plocha ve dne (předloha
`icons/hnizdo/cesta-do-lesa-den.webp` z živé aplikace), plocha v noci (úprava denní plochy), 3 pózy Mudrlanta, 3 výsledky, 6 soupeřů
(předloha maskota `branding/sova-original.jpg` přes `raw.githubusercontent.com` s číslem commitu
`60616dc696929a5e108b3d95401e46e85dbfe934`) a úvodní scéna dvakrát (první verze zamítnutá, viz níž). Celkem 52 obrázků, odhad asi
1,14 $ (rozpočet 5 $). Skutečnou cenu nástroj nevrací, odhad je podle ceníku Lite. ElevenLabs ani Higgsfield se nepoužily.

### Rámečky karet: co je CSS a co obrázek

Rámeček karty skládá CSS z několika malých obrázků, aby byl ostrý v každé velikosti (karta v ruce asi 70 px, zvětšená 260 px) a aby
16 kombinací typu a vzácnosti nestálo 16 velkých obrázků.

- **CSS:** tvar karty (5 : 7, `border-radius` asi 9 % šířky), tmavě vínový obrys (#3c121c, 2 až 3 px), kovový okraj jako
  `linear-gradient` podle vzácnosti (běžná dřevo a bronz #96683e → #623e24, vzácná stříbrně modrá #aacdf0 → #466eaa, super vzácná
  fialová #c4a0ff → #6e3caa, legendární zlatá #ffd66e → #be7814, u legendární pohyblivý lesk `background-position` a jemná záře
  `box-shadow`), vnitřní plocha podle typu (Tvor teplé dřevo, Vědění modrá, Prostředí zelená, Lsť fialová), okno ilustrace se
  zaoblením a stínem, čísla útoku a výdrže (písmo s obrysem přes `-webkit-text-stroke` nebo `text-shadow`), třpyt a záře animací.
- **Textury vnitřní plochy:** Tvor `icons/hnizdo/textura-drevo.webp`, Vědění `icons/hnizdo/textura-pergamen.webp`, Prostředí
  `icons/hnizdo/textura-mech.webp` (už v aplikaci), Lsť nová `icons/duel/textura-lest.webp` (navazující, `background-size` 128 px).
- **Obrázky:** rohová ozdoba podle vzácnosti (`roh-*`, jeden levý horní roh, ostatní tři rohy přes `transform: scaleX(-1)`,
  `scaleY(-1)` a `scale(-1)`), drahokam vzácnosti (`drahokam-*`, dole uprostřed nebo nahoře), znak typu (`typ-*`), znak skupiny
  (`skupina-*`), ikony útoku a výdrže (`stat-*`) a pozadí okna ilustrace tvora podle skupiny (`pozadi-*`, pod obrázek tvora z Hnízda).

Náhled složené scény (plocha, karty z tvorů Hnízda, rohy, drahokamy, znaky, lucerny, ikony a efekty) ukázal, že rohy ve 160 px
zdroji jsou ostré i na kartě 150 px ve 2×.

### Převod

`python3 scripts/duel-art.py` → `icons/duel/*.webp` (Pillow, numpy, opencv; výsledek je pokaždé stejný, jednotlivé kroky jdou pustit
zvlášť, např. `python3 scripts/duel-art.py sheets effects`).

- **Plochy** (`plocha-den`, `plocha-noc`, 768 × 1376, 68 a 63 kB): jen převod (WEBP 80), měkká malba zvětšení snese.
- **Úvodní scéna** (`uvod`, 960 × 407, 33 kB): generátor do ní nakreslil dvě vodorovné krémové čáry (vodítka pásma z promptu). Funkce
  `lines()` je najde (horní za sovou podle jasu proti řádkům nad a pod, spodní na trávě podle krémové barvy), vyplní `cv2.inpaint`
  a přes pařez dopočítá sloupce přímkou mezi řádky nad a pod čarou. Pak zmenšení na 960 px jako ostatní úvody (`icons/uvody/`).
- **Samolepky** s krémovým okrajem (Mudrlant, výsledky, soupeři, ikony, peříčko, dlaždice, lucerny): `scripts/topic-icons.py cut()`.
- **Předměty s vínovým obrysem** (podstavec, rámy, obláček, archy drahokamů, rohů, znaků, pírek a listí):
  `scripts/hadej-vzhled-art.py cutout()` bez hala. Uzavřené díry barvy pozadí zprůhlední `fill_holes()`, ale jen ty, které aspoň
  ze 60 % obepíná vínový obrys (střed rámu hrdiny, oči masky Lsti, smyčky rohů). Tmavě šedé stínování stříbrného rohu má skoro barvu
  pozadí, obrys kolem něj ale není (do 10 %), takže zůstane; `holes()` z Čistého dne ho zprůhlednila a k tomu i stříbro v pásmu 3 px
  kolem (první převod, opraveno).
- **Archy** se dělí na předměty podle sloupců bez obsahu (`split()`, stačí mezera 4 px: medailony skupin jsou od sebe asi 10 px).
- **Efekty** (`efekt-*`, 384 × 384, 38 až 77 kB): generované na černé. Průhlednost z jasu (alpha podle nejsilnějšího kanálu nad
  úrovní 10, barva vydělená alpha), takže záře nemá tmavý lem a na světlém i tmavém podkladu vypadá jako světlo. Čtverec se středem
  ve středu obrázku, efekt tedy sedí na cíli animace.
- **Rub** (`rub`, 480 × 672, 60 kB): bílé zaoblené rohy z generátoru (souvislé světlé plochy z rohů obrázku) jsou průhledné, do
  prázdného vínového medailonu (střed 448, 598, průměr 353 px zdroje) se vloží zlatě ražený znak Mudrlanta
  (`icons/znaky/sova-mudrlant.webp`, zlatý přechod, tmavý obrys a stín, 70 % průměru). Pak 3 : 4 → 5 : 7 (o 4 % užší, jako ruby alba).
- **Pozadí ilustrací** (`pozadi-*`, 450 × 603, 12 až 51 kB) jen zmenšení. **Textura Lsti** (`textura-lest`, 256 × 256): prolnutí
  s kopií posunutou o polovinu (váha 1 uprostřed, 0 na okrajích), takže dlaždice navazuje.

**Kontrola** (kontaktní archy ve 2× na světlém #f4ecd8, tmavém #1f2326 a šachovnici, k tomu 24 a 48 px): halo ani zbytky pozadí
nikde, nic uříznuté, styl jednotný. Opraveno: díry v masce Lsti a ve smyčkách rohů (dřív barva pozadí), průhledné pruhy ve stříbrném
rohu (viz `fill_holes()`). Ve 24 px jsou čitelné všechny ikony stavů, lucerny, drahokamy, znaky typů i skupin. Výdrž je srdce s lístkem
(trochu připomíná jablko, v malé velikosti čte jako srdce). Jed má vlastní vínový čtvereček (dlaždici), ostatní ikony ne.

### Soubory (`icons/duel/`)

Číslo patří zdrojovému obrázku (arch dává víc souborů). Velikost v UI je v CSS px (obrázky jsou dělané na ostrost při DPR 3
v horní hranici).

| Č. | Soubor | Rozměr | Účel | Velikost v UI |
| --- | --- | --- | --- | --- |
| 3100 | `plocha-den.webp` | 768 × 1376 | hrací plocha ve dne: mýtina shora, soupeř nahoře, hráč dole, pařez pro Prostředí uprostřed (horní plocha pařezu asi 32 až 71 % šířky a 41 až 52 % výšky, střed 51 %, 46 %) | celá obrazovka, `object-fit: cover`, střed |
| 3101 | `plocha-noc.webp` | 768 × 1376 | totéž v noci (svítící houby a světlušky), stejná kompozice | jako den |
| 3102 | `uvod.webp` | 960 × 407 | úvodní scéna a dlaždice hry: Mudrlant jako rozhodčí za pařezem, dva vějíře karet | šířka okna, `object-position: 50% 35%` |
| 3103 | `rub.webp` | 480 × 672 | rub karty se zlatým znakem Mudrlanta (průhledné zaoblené rohy) | 56 až 160 px šířky |
| 3104–3108 | `pozadi-sovy`, `-ptaci`, `-plazi`, `-bezobratli`, `-bajni` | 450 × 603 | pozadí okna ilustrace karty tvora podle skupiny (noční les s měsícem, obloha, slunné skály, louka zblízka, mystická mýtina) | okno ilustrace, `object-fit: cover` |
| 3109 | `textura-lest.webp` | 256 × 256 | navazující textura vnitřní plochy karty Lsti | `background-size: 128px` |
| 3110 | `mudrlant-rozhodci.webp` | 313 × 480 | Mudrlant odpíská začátek (zdvižené křídlo, píšťalka) | výška 120 až 160 px |
| 3111 | `mudrlant-otazka.webp` | 372 × 480 | Mudrlant hlásí otázku (lucerna, volá) | výška 120 až 160 px |
| 3112 | `mudrlant-fandi.webp` | 391 × 480 | Mudrlant jásá po správné odpovědi | výška 120 až 160 px |
| 3113 | `vysledek-vyhra.webp` | 560 × 560 | výhra: Mudrlant s pohárem na drnu | 180 až 240 px |
| 3114 | `vysledek-prohra.webp` | 560 × 560 | prohra: Mudrlant na pařezu s čajem a palcem nahoru, mráček | 180 až 240 px |
| 3115 | `vysledek-remiza.webp` | 560 × 560 | remíza: Mudrlant s vahami v rovnováze | 180 až 240 px |
| 3116 | `souper-veverka.webp` | 320 × 320 | soupeř lehký: Veverka Oříška | avatar 40 až 96 px |
| 3117 | `souper-zajic.webp` | 320 × 320 | soupeř lehký: Zajíc Ušáček | avatar 40 až 96 px |
| 3118 | `souper-liska.webp` | 320 × 320 | soupeř střední: Liška Lstivka | avatar 40 až 96 px |
| 3119 | `souper-jezevec.webp` | 320 × 320 | soupeř střední: Jezevec Brumla | avatar 40 až 96 px |
| 3120 | `souper-rys.webp` | 320 × 320 | soupeř těžký: Rys Bystrozor | avatar 40 až 96 px |
| 3121 | `souper-krkavec.webp` | 320 × 320 | soupeř těžký: Krkavec Mrákota | avatar 40 až 96 px |
| 3122 | `stat-utok.webp` | 128 × 128 | útok (tři škrábance drápu), podklad čísla | 24 až 36 px |
| 3123 | `stat-vydrz.webp` | 128 × 128 | výdrž (srdce s lístkem), podklad čísla, i životy hrdiny | 24 až 36 px |
| 3124 | `stav-straz.webp` | 128 × 128 | Stráž (dřevěný štít s dubovým listem) | 20 až 32 px |
| 3125 | `stav-skryty.webp` | 128 × 128 | skrytý (keř s očima) | 20 až 32 px |
| 3126 | `stav-jed.webp` | 128 × 128 | jed (zelená kapka s lebkou na vínovém čtverečku) | 20 až 32 px |
| 3127 | `stav-spanek.webp` | 128 × 128 | spánek (měsíc s čepičkou) | 20 až 32 px |
| 3128 | `stav-stit.webp` | 128 × 128 | štít (modrá bublina) | 20 až 32 px |
| 3129 | `stav-unava.webp` | 128 × 128 | únava (přesýpací hodiny) | 20 až 32 px |
| 3130 | `stav-lest.webp` | 128 × 128 | skrytá Lsť (karta rubem s pečetí masky) | 24 až 40 px |
| 3131 | `pericko-stesti.webp` | 160 × 160 | Peříčko štěstí (zelenozlaté pero s čtyřlístkem) | 24 až 48 px |
| 3132 | `dlazdice.webp` | 256 × 256 | znak hry pro nabídku (karty, lucerna, pero) | 48 až 96 px |
| 3133 | `podstavec.webp` | 360 × 241 | pařez s mechem pod hrdinou | šířka 110 až 160 px |
| 3134 | `ram-hrac.webp` | 360 × 247 | rám hrdiny hráče (zlatý dub, křídla, žalud); průhledný kruh se středem 49,9 %, 49,9 % a průměrem 41,9 % šířky | šířka 110 až 160 px |
| 3135 | `ram-souper.webp` | 360 × 260 | rám hrdiny soupeře (ořech, ostružiní, stříbrná křídla, měsíc); kruh se středem 49,8 %, 51,3 %, průměr 44,2 % šířky | šířka 110 až 160 px |
| 3136 | `oblacek.webp` | 256 × 256 | obláček prachu (zmizení karty, bublina otázky) | 60 až 140 px |
| 3137 | `lucerna-zhasnuta`, `lucerna-sviti`, `lucerna-zlata` | 90 × 128 | lucerničky Moudrosti: nevyužitá, svítící (mana), zlatá (bonus za správnou odpověď) | výška 24 až 40 px |
| 3138 | `drahokam-bezna`, `-vzacna`, `-supervzacna`, `-legendarni` | výška 72 | drahokam vzácnosti (měsíční kámen, safír, ametyst s lístky, topaz s křídly) | výška 14 až 24 px |
| 3139 | `roh-bezna`, `-vzacna`, `-supervzacna`, `-legendarni` | 139 × 160 | levý horní roh rámečku podle vzácnosti (dřevo s lístkem, stříbro se safírem, zlato s ametystem, bohaté zlato s rubínem) | 26 až 48 px na výšku |
| 3140 | `typ-tvor`, `typ-vedeni`, `typ-prostredi`, `typ-lest` | 96 × 96 | znak typu karty (prasklé vejce, kniha s jiskrou, kopec se stromem a sluncem, maska) | 16 až 28 px |
| 3141 | `skupina-sovy`, `-ptaci`, `-plazi`, `-bezobratli`, `-bajni` | 112 × 112 | znak skupiny tvora (smaltovaný medailon: sova, pták, ještěrka, brouk, drak) | 16 až 32 px |
| 3142 | `pirko-bile`, `-rezave`, `-sede`, `-zlate`, `list-dub`, `-briza`, `-javor`, `-buk` | výška 72 | částice rozpadu tvora (ptáci a sovy pírka, ostatní listí) | 10 až 24 px |
| 3143 | `efekt-drap.webp` | 384 × 384 | sek drápem nebo zobákem (tři zářivé škrábance) | 120 až 200 px přes kartu |
| 3144 | `efekt-zasah.webp` | 384 × 384 | záblesk zásahu | 100 až 180 px |
| 3145 | `efekt-vlna.webp` | 384 × 384 | rázová vlna (kruh), rozšíření přes `scale` | 100 až 300 px |
| 3146 | `efekt-leceni.webp` | 384 × 384 | léčení (zelený sloup s lístky a křížky) | 120 až 200 px |
| 3147 | `efekt-stit.webp` | 384 × 384 | štít (bublina se šestiúhelníky) | 120 až 200 px |
| 3148 | `efekt-jiskry.webp` | 384 × 384 | jiskry Vědění (zlaté a modré hvězdičky) | 120 až 220 px |
| 3149 | `efekt-dym.webp` | 384 × 384 | dým Lsti (fialový vír) | 120 až 220 px |
| 3150 | `efekt-zablesk.webp` | 384 × 384 | zlatý záblesk správné odpovědi | 160 až 260 px |

Efekty mají průhlednost z jasu, takže fungují s běžným skládáním. Na denní ploše víc září s `mix-blend-mode: screen`, dým Lsti je
lepší bez něj.

### Soupeři

Šest botů ve stylu avatarů (oddíl 26), dva na každou obtížnost: **lehká** Veverka Oříška (nadšená, žalud a vějíř karet) a Zajíc
Ušáček (plachý, karta u hrudi), **střední** Liška Lstivka (karetní šibal, karta za uchem) a Jezevec Brumla (bručoun s brýlemi
a šálou), **těžká** Rys Bystrozor (šampion v plášti, karta mezi drápy) a Krkavec Mrákota (čaroděj v kápi, karty se vznáší). Všichni
drží karty se stejným rubem (tmavě zelená, zlatý okraj) jako `rub.webp`.

### Zamítnuté

- **Úvodní scéna, první verze** (č. 3151, zdroj se neuložil): s předlohou `branding/vahy/trh.jpg` dostala sova krémovou
  zástěru (známá chyba té předlohy, oddíl 85) a čepice byla moc vysoko. Druhá verze s předlohou `icons/uvody/serad-to.webp` a výslovně
  „no apron“ je správně, jen s vodicími čarami (odstraněné převodem).
- Rub vyšel s bílými zaoblenými rohy navzdory promptu: řeší převod, nový obrázek nebyl potřeba.

### Prompty

Společné části (anglicky, jak šly do generátoru):

- `BG`: „Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text,
  no letters, no numbers, no writing, no logo, no watermark.“
- `UI`: „Flat cartoon game UI asset in a cozy warm storybook style: thick dark maroon outline around every shape, flat bold colors
  with simple cel shading, warm palette.“
- `STICKER`: „Cartoon game icon sticker in a cozy warm storybook style: thick dark maroon outline, flat bold colors with simple cel
  shading and one soft highlight, a thin cream-colored sticker border around the whole object.“
- `ICON_END`: „Single object, centered, filling about 78 % of the image, simple bold shapes readable even as a tiny 24 px icon, no tiny
  details.“ + `BG` + „Square image, aspect ratio 1:1.“
- `FX`: „Bright magical visual effect sprite for a cozy cartoon mobile card game, clean stylized cartoon VFX with smooth soft glow and
  vivid saturated colors, no dark outlines. Pure solid black background (#000000) everywhere around the effect: no ground, no scene,
  no objects, no frame. The effect is centered with a wide empty black margin on all sides, nothing touches the image edges. No text,
  no letters, no numbers, no watermark. Square image, aspect ratio 1:1. Effect:“
- `ARCH`: „Each object shown alone with plenty of even empty space between the objects, nothing overlapping or touching, all objects
  fully inside the image with empty margin around them.“
- `CARD`: „playing cards with dark forest-green backs and a thin gold border“
- `SCENE`: „Painterly storybook background for the illustration window of a cozy forest card game card, soft hand-painted textures,
  warm gentle light, slightly blurred depth. The middle of the image is calm and open (a creature will be placed there later), ground
  or branch only in the lowest quarter. No animals, no birds, no creatures, no characters, no text, no letters, no frame. Aspect ratio
  3:4. Scene:“
- `OWL`: „the attached owl mascot (exactly the same owl character: same face, same golden feathers, same monocle with chain, same
  maroon scholar robe, same maroon square cap with the golden knob on top)“
- `AVATAR`: „Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon
  outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny,
  original character shown from the chest up, big expressive face looking at the viewer, centered and filling about 85 % of the
  frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background,
  color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached
  owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character.
  Character:“ (konec: „Square image, aspect ratio 1:1.“)

**Batch 1 : 1** (`STICKER` + Subject + `ICON_END`, pokud není řečeno jinak):

- `stat-utok`: three parallel curved diagonal claw scratch marks, like a fierce talon strike, bold tapered slashes in bright
  orange-red with yellow-orange highlights, going from the upper right to the lower left.
- `stat-vydrz`: a plump glossy red heart with one soft white highlight and a small fresh green leaf sprouting from the dip at its top.
- `stav-straz`: a sturdy round wooden shield seen from the front, warm brown wooden planks, a thick grey iron rim with round rivets,
  a big bright green oak leaf emblem painted in the middle.
- `stav-skryty`: a small round dark green leafy bush with two big curious white eyes with black pupils peeking out from between the
  leaves.
- `stav-jed`: a glossy bright toxic-green poison droplet with a tiny cute white skull on it and two small green bubbles beside it.
- `stav-spanek`: a sleepy pale yellow crescent moon with one peacefully closed eye and a calm smile, wearing a little blue-and-white
  striped nightcap with a pompom, two tiny stars next to it.
- `stav-stit`: a round glowing magic shield bubble, a light cyan-blue translucent sphere with a bright white curved rim highlight,
  a faint hexagon pattern and one small white sparkle star.
- `stav-unava`: a wooden hourglass with blue glass bulbs, almost all of the golden sand has run down into the bottom bulb, the top
  bulb is nearly empty, one small tired sweat drop beside it.
- `stav-lest`: a single face-down playing card with a dark violet back and a thin gold border, slightly tilted, a round gold wax seal
  shaped like a masquerade mask in the middle of the card, a small curl of lilac smoke rising from its top corner.
- `pericko-stesti`: a magical lucky feather, a single long elegant feather in shimmering emerald green fading to gold at its tip,
  a tiny four-leaf clover tied to its quill with a little red thread, two small gold star sparkles beside it.
- `dlazdice`: the emblem of a forest card duel game: two fanned `CARD` crossed behind a small round brass lantern with a warm glowing
  flame inside the glass, a golden feather tucked at the side, two small oak leaves at the bottom.
- `podstavec` (`UI`, `BG`, 1 : 1): a low round tree stump pedestal seen slightly from above at a gentle angle, an empty stage for
  a character: the flat top shows light wooden year rings and nothing stands on it, soft green moss on its rim and on its short roots,
  two tiny red-capped mushrooms and a small fern at the base. Shown alone, centered, the stump fills about 80 % of the image width.
- `ram-hrac` (`UI`, `BG`): a round ornate portrait frame for the hero of a forest card game, seen flat from the front: a thick
  perfectly circular ring of carved warm golden oak wood with a gold inner rim, wrapped with a few green ivy leaves, two small golden
  feathered owl wings spreading from the left and the right side of the ring, a small golden acorn crest on top and a small empty
  golden leaf-shaped plaque at the bottom. The inside of the ring is an empty flat disc in exactly the background color #2d3034 (an
  empty hole, nothing inside). Centered, the frame with wings fills about 80 % of the image width.
- `ram-souper` (`UI`, `BG`): totéž pro soupeře: a thick perfectly circular ring of dark walnut wood with a polished silver inner rim,
  wrapped with thorny bramble twigs with a few small dark purple berries, two small dark grey-silver feathered wings, a small silver
  crescent moon crest on top and a small empty silver leaf-shaped plaque at the bottom (dále stejně).
- `oblacek` (`UI`, `BG`): a cartoon poof cloud of dust, a round cluster of soft cream-white puffs with pale lilac-grey shading on the
  lower parts, four small round puffs flying off around it with clear gaps. Shown alone, centered, filling about 75 % of the image.
- `textura-lest`: „Seamless tileable painterly game texture, flat front view filling the whole square edge to edge: deep violet night
  velvet with faint soft swirling lilac smoke wisps and a few tiny scattered silver star dots, subtle and low in contrast, evenly lit,
  no objects, no border, no vignette, no text, no letters, no watermark. Square image, aspect ratio 1:1.“
- Efekty (`FX` + popis): `efekt-drap` three parallel curved claw slash streaks going diagonally from the upper right to the lower
  left, each a long thin crescent that is white-hot in the middle and tapers to sharp points at both ends, with a glowing orange-red
  edge and a few tiny orange sparks; `efekt-zasah` a cartoon impact burst, a jagged eight-pointed starburst flash, white-yellow in the
  center fading to orange at the tips, with a few small sparks and short speed streaks radiating outward; `efekt-vlna` a thin bright
  shockwave ring seen straight from the front, a perfect circle of white-gold light with a soft glow, dark inside and outside the
  ring, a few tiny sparks on the ring; `efekt-leceni` gentle healing magic, a soft rising column of mint-green light with small
  glowing green leaves and small plus-shaped cross sparkles floating upward, calm and soft; `efekt-stit` a protective magic shield
  bubble, a round sphere of light cyan-blue energy with a bright glowing rim and a faint honeycomb hexagon pattern on its surface,
  a few small white sparkles, the middle of the bubble is mostly see-through and dark; `efekt-jiskry` a burst of magical knowledge
  sparkles, many four-pointed star sparkles in gold and light sky-blue of different sizes radiating from the center, tiny glowing dots
  between them, a soft golden glow in the center; `efekt-dym` a puff of swirling magic smoke, soft round billowing clouds of violet
  and lilac smoke curling in a spiral, with a few tiny purple and pink sparkles; `efekt-zablesk` a radiant golden flash, a soft round
  warm golden glow in the center with many long thin golden light rays radiating evenly in all directions and a few tiny star
  sparkles.

**Batch 16 : 9** (archy, končí `ARCH` + `BG` + „Aspect ratio 16:9.“):

- `arch-lucerny`: „Cartoon game UI asset sheet in a cozy warm storybook style: thick dark maroon outline around every shape, flat bold
  colors with simple cel shading. Subject: the same small cute lantern shown three times in one row, all three exactly the same shape
  and size, seen flat from the front, each filling about 60 % of the image height, vertically centered: a round-bellied lantern with
  a little domed metal cap and a ring handle on top, a glass body with four thin metal ribs and a small round base. 1) unlit: cool dark
  grey-brown iron frame, dark smoky blue-grey glass, no flame. 2) lit: warm bronze frame, the glass glowing warm amber-yellow from
  a small bright flame inside. 3) golden: shiny gold frame, the glass glowing bright golden-white from a bigger flame, two tiny white
  star sparkles on the glass. Each lantern has its own thin cream-colored sticker border. The light stays inside the glass: no glow,
  no rays, no halo outside the lantern outline.“
- `arch-drahokamy` (`UI`): four small rarity gems in one row, each gem the same size and the same shape (a faceted rhombus pointing up
  and down) set in a metal bezel, seen flat from the front, each filling about 35 % of the image height, vertically centered: 1) a
  smooth milky white-grey moonstone in a plain bronze bezel, 2) a sparkling faceted blue sapphire in a silver bezel, 3) a sparkling
  faceted violet amethyst in a gold bezel with two small gold leaves at its sides, 4) a brilliant faceted golden-orange topaz in a
  rich gold bezel with two small golden wings at its sides and one white star sparkle on the gem.
- `arch-rohy` (`UI`): four decorative corner ornaments for the frame of a fantasy trading card, in one row, all the same size, seen
  flat from the front. Each ornament is an L-shaped corner piece for the TOP-LEFT corner of a rectangular frame: one arm runs
  horizontally to the right along the top edge and one arm runs vertically down along the left edge, both arms equally long and
  tapering to a small curl at their ends, a decorative knot in the outer corner. 1) common: simple carved light oak wood with one
  small green leaf in the corner, 2) rare: polished silver filigree with a small blue sapphire in the corner, 3) super rare: gold
  filigree with curling vines and a small violet amethyst in the corner, 4) legendary: rich ornate gold filigree with tiny feathers
  and a red ruby in the corner.
- `arch-typy` (`UI`): four simple bold card type symbols in one row, all the same size, seen flat from the front, each filling about
  45 % of the image height, vertically centered: 1) a cream-white egg with a jagged zig-zag crack across its middle and a tiny orange
  bird beak peeking out of the crack, 2) an open blue book with cream pages and one golden four-pointed sparkle star floating above
  the pages, 3) a small round green hill with one round leafy green tree on top and a small yellow sun behind the hill, 4) a sly
  violet masquerade mask with a small curl of lilac smoke at its side.
- `arch-skupiny` (`UI`): five round enamel badge medallions in one row, all exactly the same size and the same design, seen flat from
  the front, each filling about 40 % of the image height, vertically centered. Each medallion: a thick polished gold rim, a flat
  colored enamel center and a simple bold cream-white silhouette symbol in the middle. 1) deep wine-red enamel with an owl face (two
  ear tufts, two big round eyes, a small beak), 2) sky-blue enamel with a small bird flying with spread wings, 3) leaf-green enamel
  with a lizard seen from above with a curled tail, 4) amber-orange enamel with a beetle seen from above with six legs and two
  antennae, 5) royal-purple enamel with a dragon head in side view with one horn.
- `arch-pirka-listi` (`UI`): eight small separate objects in one row, all roughly the same size, each slightly tilted differently,
  each filling about 30 % of the image height, vertically centered: 1) a fluffy cream-white feather, 2) a rust-brown feather, 3) a
  blue-grey feather, 4) a golden-yellow feather, 5) a green oak leaf, 6) a yellow birch leaf, 7) an orange maple leaf, 8) a red-brown
  beech leaf.

**Batch 3 : 4:**

- `rub`: „Back side of a fantasy trading card for a cozy forest card game, flat straight front view, the card design fills the whole
  image edge to edge (no table and no background around the card, no rounded corners cut out, no shadow). Deep forest-green background
  with a subtle tone-on-tone pattern of tiny oak leaves and small stars, a rich gold filigree border with oak leaves and acorns running
  around all four edges at an even distance from the edge, small golden feather ornaments in the four corners, and in the exact center
  a big empty round medallion with a thick gold rim and a flat deep wine-red center with nothing inside, surrounded by a gold laurel
  wreath. Symmetrical, ornate but clean, painterly game art with crisp gold details. No text, no letters, no numbers, no logo, no owl,
  no animals, no watermark. Aspect ratio 3:4.“
- `SCENE` + `pozadi-sovy` a cozy night forest, a thick mossy oak branch across the lowest quarter, a big soft full moon glowing
  behind, deep blue night sky with a few stars, dark blue-green leaves at the sides; `pozadi-ptaci` a bright sky high above a meadow,
  soft blue sky with fluffy white clouds, a few distant green treetops along the bottom, warm sunlight; `pozadi-plazi` a warm sunny
  rocky place, smooth sun-warmed sandy-orange rocks in the lowest quarter, a few small succulents and dry grass tufts, warm pale yellow
  sky; `pozadi-bezobratli` a close-up of a lush meadow floor, big blades of grass, clover leaves and a few small flowers (daisies and
  bluebells) at the sides and the bottom, soft dewy green light, blurred background; `pozadi-bajni` a mystical glade of legends,
  ancient stone ruins with a round arch softly blurred in the back, violet and teal magic mist, floating golden sparkles, twilight sky.

**`generate_image` s předlohou:**

- `plocha-den` (9 : 16, předloha `icons/hnizdo/cesta-do-lesa-den.webp`): „Painterly storybook illustration in exactly the same art
  style, colors and soft lighting as the attached forest image (hand-painted cozy fantasy forest, soft painted textures, warm
  sunlight). Use the attached image only as a style reference, do not copy its composition. Vertical mobile game board background:
  a magical forest clearing seen from above at a steep three-quarter angle, looking down at the ground, daytime. The open clearing
  fills almost the whole image: soft even short mossy grass with a few clover patches and tiny white flowers, calm and low in contrast
  so that playing cards placed on top of it stay readable. Upper part of the image (the opponent side): a wide flat open mossy area.
  Lower part of the image (the player side): a wide flat open mossy area of the same size. Exactly in the center of the image: a large
  round flat ancient tree stump with visible light year rings on its flat top, soft golden moss on its rim and a ring of tiny mushrooms
  around its base, big enough to hold one playing card; the stump is the stage between the two sides. The left and right edges and the
  four corners of the image are framed by big gnarled tree roots, ferns, leaves and the bases of tree trunks, slightly darker like
  a soft vignette, while the middle 80 % of the width stays open calm ground. Soft sunbeams from the top. No characters, no animals, no
  creatures, no cards, no text, no letters, no numbers, no UI, no frame. Aspect ratio 9:16.“
- `plocha-noc` (9 : 16, předloha denní plocha): „Edit this image: change only the time of day to a calm magical night. Deep blue and
  teal night colors, soft silver-blue moonlight falling from the top instead of the sunbeams, the ring of tiny mushrooms around the
  central stump glows softly turquoise, the moss on the rim of the stump glows faintly gold, a few small glowing fireflies over the
  ferns at the edges. Keep the composition, the clearing, the stump with its year rings, the roots, the ferns, the trees and all
  details exactly the same and in the same place, with the same framing. The open mossy ground stays calm, evenly lit by the moon and
  low in contrast so that playing cards placed on it stay readable. Painterly storybook illustration style. No characters, no
  animals, no creatures, no cards, no text, no letters, no frame. Aspect ratio 9:16.“
- Mudrlant (3 : 4) a výsledky (1 : 1), předloha `branding/sova-original.jpg`: „Cartoon character sticker in exactly the same art style
  as the attached image: thick dark maroon outline, flat bold colors with simple cel shading, warm storybook palette, a cream sticker
  border around the whole character. Subject:“ `OWL` + póza + „Shown alone: no background scene. Centered, the whole owl fills about
  85 % of the image height with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no
  shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.“ Pózy: `mudrlant-rozhodci` as a fair referee of
  a card game: full body from the cap down to the feet, standing and facing the viewer, one wing raised high above its head with the
  open wing-hand showing the start of the game, the other wing holding a small golden whistle near its beak, a confident friendly
  smile; `mudrlant-otazka` as the host of a quiz announcing a question: full body, holding up a small round brass lantern in one wing
  with a warm yellow flame inside its glass (the light stays inside the glass, no glow outside), the other wing cupped next to its
  open beak as if calling out loud, eyebrows raised with excitement; `mudrlant-fandi` cheering with joy after a correct answer: full
  body, both wings raised high above the head in celebration, eyes closed in a big happy smile, beak open laughing, a few small golden
  four-pointed star sparkles right next to the raised wings (inside the sticker border); `vysledek-vyhra` celebrating a victory: full
  body, standing on a small round mossy green grass mound, proudly lifting a shiny golden trophy cup with two handles high above its
  head with both wings, eyes happily closed, big open smile, a few small golden oak leaves and tiny gold stars around it;
  `vysledek-prohra` after losing a card game but staying cheerful: full body, sitting on a small round tree stump with a kind
  encouraging smile, holding a steaming cup of tea in one wing and giving an encouraging thumbs-up with the other wing, a small grey
  rain cloud with three drops floating just above its cap, two face-down playing cards with dark green backs and a thin gold border
  lying on the grass by the stump; `vysledek-remiza` announcing a draw: full body, holding up an old golden balance scale in one wing,
  both pans hanging perfectly level and balanced at exactly the same height, each pan holding one identical face-down playing card
  with a dark green back and a thin gold border, the other wing shrugging with an open palm, a playful amused smile with one eyebrow
  raised. U výsledků „one cream sticker border around the whole composition“, „all inside the sticker border“ a 1 : 1.
- Soupeři (`AVATAR` + postava, předloha maskota jen jako styl): `souper-veverka` a cheerful young red squirrel card player with big
  bright eyes, a huge fluffy curled tail rising behind its shoulder, a tiny leaf-green beret, holding a small fan of three playing
  cards with dark forest-green backs and a thin gold border in one paw and an acorn in the other paw, an eager happy grin with two
  front teeth (orange-red fur, cream belly, leaf green, gold); `souper-zajic` a shy friendly young hare with two long upright ears
  (the tip of one ear bent down), a little sky-blue neckerchief, holding one playing card close to its chest with both paws and
  peeking over it with a nervous hopeful smile and big round eyes (soft grey-brown fur, white muzzle and belly, sky blue, gold);
  `souper-liska` a sly elegant red fox card sharp with half-closed cunning eyes and a confident smirk, a dark violet waistcoat over a
  cream shirt with a gold pocket-watch chain, holding a neat fan of playing cards in one paw, one extra card hidden behind its ear (fox
  orange, white, dark violet, gold); `souper-jezevec` a wise grumpy old badger tactician with the bold black-and-white striped face,
  small round gold reading glasses on its snout, a warm brown tweed scarf, frowning thoughtfully with one bushy eyebrow raised and
  tapping a single playing card against its chin (grey, black and white, brown tweed, gold); `souper-rys` a proud lynx card champion
  with tall black ear tufts, white cheek ruffs and sharp golden eyes, a calm confident smile, a dark teal cloak with a silver clasp on
  its shoulders, holding a single playing card up between two claws, a soft glow only inside the card (tawny spotted fur, white, dark
  teal, silver, gold); `souper-krkavec` a mysterious raven sorcerer with glossy blue-black feathers with blue highlights, a big dark
  grey beak, sharp clever eyes with a faint violet shine and a knowing smirk, a deep purple hooded cape with small gold star
  embroidery, three playing cards floating in a small fan beside its raised wing (blue-black, deep purple, gold, violet). Všechny
  karty „with dark forest-green backs and a thin gold border“.
- `uvod-surovy` (21 : 9, předlohy `branding/sova-original.jpg` a `icons/uvody/serad-to.webp`): „Cartoon illustration in exactly the
  same art style as the attached owl mascot image and the attached bookshelf scene: thick dark maroon outline, flat bold colors with
  simple cel shading. Use the attached bookshelf scene only as a reference for the scene style (line weight, warm colors, soft light,
  softly blurred background), do not copy the bookshelf. Wide panoramic scene: a magical forest clearing in warm golden evening light,
  big old trees softly blurred in the background with a few small warm glowing lanterns hanging from their branches. In the center
  a low flat ancient tree stump used as a game table, three playing cards with dark forest-green backs and a thin gold border lying
  on its top, and two neat fans of the same cards floating at the left and the right side of the stump as if two players were facing
  each other. The attached owl mascot stands behind the stump in the center as the referee of the duel: exactly the same owl
  character as in the attached mascot image, wearing only its wine-red scholar robe with the golden collar and the golden band down
  the front (no apron, no extra clothes), the wine-red square cap with the small golden knob on top, same golden-brown face and
  feathers, same eyes, monocle with a golden chain. The owl is seen from the waist up above the stump, holding up one softly glowing
  card in one wing (the glow only inside the card) and pointing to it with the other wing, an excited smile. A few small golden
  sparkles float above the cards. Composition: the owl is small, the top of its cap is at 25 % of the image height, the stump top is
  at about 62 % of the height, so the owl, the stump top and the cards all stay inside the middle horizontal band of the image between
  25 % and 72 % of the height; calm treetops and sky at the top, calm mossy ground at the bottom (the image will be cropped to a thin
  strip). The wine-red color appears only on the owl's robe and cap, the rest uses forest greens, warm wood browns, cream and golden
  light. No text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame. Aspect ratio 21:9.“ (První verze měla
  předlohu `branding/vahy/trh.jpg`, bez „no apron“ a s pásmem 30 až 70 %.)
