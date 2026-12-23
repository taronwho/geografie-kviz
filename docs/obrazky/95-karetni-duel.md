## 95. Karetní duel: obecná grafika – hrací plocha, rub, ozdoby rámečků, lucerny, ikony, znaky skupin, efekty, soupeři, Mudrlant a výsledky, ilustrace karet, skupina Savci a výrazy soupeřů (č. 3100–3209)

Obecná grafika nové hry Karetní duel (karetní souboj proti botům a hráčům: hrdina je parťák, mana jsou lucerničky Moudrosti 1 až 6,
každé kolo otázka, nejvýš 4 tvorové na straně, jedna společná karta Prostředí uprostřed, skryté Lsti; skupiny Sovy, Ptáci, Plazi,
Bezobratlí a Bájní tvorové). Ilustrace karet Pomůcek, Prostředí a Lstí, žetonů a skupina Savci jsou v posledním oddílu. Karty tvorů používají hotové
obrázky z Hnízda (`icons/hnizdo/hnizdo-<druh>-<fáze>.webp`), nic z nich se negenerovalo znovu.

**Stav: dodané, převedené a zapojené v obrazovkách duelu (22. 12. 2026, `docs/sovicka/85-karetni-duel.md`, oddíl 85.28).**
Obrázky jsou v `icons/duel/` (73 souborů, asi 1,6 MB), zdroje v `branding/duel/` (51 souborů). Stahují se, až když je duel ukáže,
v precache service workeru (`sw.js`) nejsou a po prvním použití zůstanou v mezipaměti obrázků. `pages.yml` kopíruje celou složku
`icons`.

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
- **Změna 22. 12. 2026:** karta tvora je celá karta z alba (`docs/sovicka/85-karetni-duel.md` 85.0 bod 29), takže rohy `roh-*`, `textura-lest`
  a textury vnitřní plochy karty se nepoužívají. Z `icons/duel` jsou smazané, zdroje zůstaly v `branding/duel`. Drahokam je pod znakem skupiny a `pozadi-*` jen do dokreslení karty.

Náhled složené scény (plocha, karty z tvorů Hnízda, rohy, drahokamy, znaky, lucerny, ikony a efekty) ukázal, že rohy ve 160 px
zdroji jsou ostré i na kartě 150 px ve 2×.

### Převod

`python3 scripts/duel-art.py` → `icons/duel/*.webp` (Pillow, numpy, opencv; výsledek je pokaždé stejný, jednotlivé kroky jdou pustit
zvlášť, např. `python3 scripts/duel-art.py sheets effects`).

- **Plochy** (`plocha-den`, `plocha-noc`, 768 × 1376, 68 a 63 kB): jen převod (WEBP 80), měkká malba zvětšení snese.
- **Úvodní scéna** (`uvod`, 960 × 407, 33 kB): generátor do ní nakreslil dvě vodorovné krémové čáry (vodítka pásma z promptu). Funkce
  `lines()` je najde (horní za sovou podle jasu proti řádkům nad a pod, spodní na trávě podle krémové barvy), vyplní `cv2.inpaint`
  a přes pařez dopočítá sloupce přímkou mezi řádky nad a pod čarou. Pak zmenšení na 960 px jako ostatní úvody (`icons/uvody/`).
- **Samolepky** s krémovým okrajem (Mudrlant, výsledky, soupeři, ikony, čtyřlístek, dlaždice, lucerny): `scripts/topic-icons.py cut()`.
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
| 3110 → 3210 | `mudrlant-rozhodci.webp` | 303 × 480 | Mudrlant odpíská začátek (vějíř tří karet, píšťalka), od 23. 12. 2026 | výška 120 až 160 px |
| 3111 | `mudrlant-otazka.webp` | 372 × 480 | Mudrlant hlásí otázku (lucerna, volá) | výška 120 až 160 px |
| 3112 | `mudrlant-fandi.webp` | 391 × 480 | Mudrlant jásá po správné odpovědi | výška 120 až 160 px |
| 3113 | `vysledek-vyhra.webp` | 560 × 560 | výhra: Mudrlant s pohárem na drnu | 180 až 240 px |
| 3114 | `vysledek-prohra.webp` | 560 × 560 | prohra: smutný Mudrlant na pařezu s hrnkem čaje v obou křídlech, mráček | 180 až 240 px |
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
| 3189 | `ctyrlistek.webp` | 160 × 160 | Čtyřlístek (samotný čtyřlístek se stonkem), od 23. 12. 2026 místo peříčka štěstí č. 3131 | 24 až 64 px |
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
- `pericko-stesti` (č. 3131, nahrazené čtyřlístkem, zdroj zůstal v `branding/duel`): a magical lucky feather, a single long elegant feather in shimmering emerald green fading to gold at its tip,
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

### Ilustrace karet Pomůcek, Prostředí a Lstí, žetony a skupina Savci (č. 3152–3188, 22. 12. 2026)

Přání uživatele 22. 12. 2026: karty, které nejsou tvorové, nesmí používat předměty a pozadí z Hnízda, mají mít originální ilustrace.
Každá karta z `OTHERS` (`duel-katalog.js`) má proto vlastní malovanou scénu přes celou plochu, která ukazuje, co karta dělá. K tomu
dva přivolaní tvorové (vrabec z Hejna, kuřátko z Kukaččího vejce) a znak s pozadím skupiny Savci, které dosud chyběly.

**Zásady vzhledu:** jeden velký motiv ve středu (střední 70 % plochy, okraje se smějí uříznout: v ruce výřez asi 4 : 3 na šířku, na
velké kartě vyšší výřez), silný kontrast, protože karta je na telefonu široká asi 92 px. Tmavě vínový obrys motivu, měkce malované
pozadí. Druh karty jde poznat podle ladění: Pomůcky modré pozadí a zlaté světlo na motivu, Prostředí barvy skutečného místa
s převahou zelené, Lsti fialový soumrak s lila mlhou. V Prostředí jsou jiné záběry než v domovech Hnízda (louka očima hmyzu,
jezírko od hladiny, vodopád v pralese, zídka zpředu s ještěrkou, celý dub za úplňku, skalní věž, kra pod polární září, lávopád).
Žádné postavy soupeřů (veverka, zajíc, liška, jezevec, rys, krkavec) ani sova podobná Mudrlantovi, ať se nepletou.

**Co je podle skutečnosti:** Kukaččí vejce leží v hnízdě pěvušky (hladká modrá vejce, kukaččí je u ní opravdu nápadně jiné), Varovné
barvy ukazují mloka skvrnitého, mrtvého dělá chrobák, Ozvěnu volá netopýr ušatý, Kamennou zídku hlídá ještěrka zelená, na skále
sedí sokol, u vrabce i v hejnu je kresba samce vrabce domácího.

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K, všechno dávkami jen podle textu:

- `batches/qcyvq62zzy8a91kklk0mk59on0gk6kkz2b5h` (`duel-karty-ilustrace-1x1`): 28 karet a 2 žetony, odhad 0,504 $.
- `batches/eonwikv6ug6qjhpsojq908zn40hdcyuj5i64` (`duel-savci-pozadi-3x4`): pozadí skupiny Savci, odhad 0,017 $.
- `batches/2bpq0nigeiyhu8wql7h23q3ef40uv9f9o2f0` (`duel-savci-znak-16x9`): arch pěti návrhů znaku Savců, odhad 0,017 $.

Přes `generate_image` 5 oprav vadných obrázků po asi 0,034 $ (asi 0,17 $). Celkem 37 obrázků, odhad asi 0,71 $ podle ceníku (skutečnou
cenu nástroj nevrací). ElevenLabs ani Higgsfield se nepoužily.

**Stav:** 28 karet, 2 žetony a skupina Savci dodané a převedené (`icons/duel/`, 32 souborů, asi 0,87 MB), zdroje v `branding/duel/`.
V kartách duelu jsou zapojené od 22. 12. 2026 (`duel-karta-ui.js`, `docs/sovicka/85-karetni-duel.md` oddíly 85.10 a 85.28).

#### Soubory

| Č. | Soubor | Co je na obrázku |
| --- | --- | --- |
| 3152 | `karta-rybicka.webp` | vydra v tříšti vody zdvihá nad hlavu stříbrnou rybu |
| 3153 | `karta-decka.webp` | mládě puštíka zabalené v pruhované pletené dečce ve sněhu |
| 3154 | `karta-lekarnicka.webp` | dřevěná truhlička se srdcem, léčivá zář a ježek s obvazem |
| 3155 | `karta-lampicka.webp` | plch spí stočený vedle svítící houbové lampičky |
| 3156 | `karta-vitaminy.webp` | rosnička napíná svaly vedle láhve s džusem, pomeranče a jahody |
| 3157 | `karta-paprika.webp` | myš uhání s nakousnutou papričkou, za ní plameny |
| 3158 | `karta-sisky.webp` | šišky dopadají na kámen |
| 3159 | `karta-mapa.webp` | sysel drží rozvinutou mapu |
| 3160 | `karta-lupa.webp` | lupa odhalila překvapenou housenku |
| 3161 | `karta-encyklopedie.webp` | z otevřené knihy vylétají tři ptáčci |
| 3162 | `karta-vichrice.webp` | vír větru s listím a peřím |
| 3163 | `karta-teply-kamen.webp` | žhnoucí oblázek v peří rozsvěcí jiskrou lucernu |
| 3164 | `karta-louka.webp` | čmelák na kopretině, louka od země |
| 3165 | `karta-jezirko.webp` | leknín a vážka nad hladinou za východu slunce |
| 3166 | `karta-prales.webp` | vodopád mezi listy monstery, z temna hledí žluté oči |
| 3167 | `karta-zidka.webp` | ještěrka zelená na zídce proti slunci |
| 3168 | `karta-dub.webp` | mohutný dub za úplňku, v dutině soví oči |
| 3169 | `karta-skala.webp` | pískovcová věž nad lesem, na vrcholu sokol |
| 3170 | `karta-kra.webp` | tučňák císařský na kře pod polární září |
| 3171 | `karta-sopka.webp` | lávopád v jeskyni |
| 3172 | `karta-ostruzini.webp` | trnitá smyčka z ostružiní s plody uprostřed |
| 3173 | `karta-mrtvy-brouk.webp` | brouk na zádech s jedním okem pootevřeným |
| 3174 | `karta-ukryt.webp` | hromada listí, z níž koukají oči |
| 3175 | `karta-varovne-barvy.webp` | mlok skvrnitý ve varovné záři |
| 3176 | `karta-kukacci-vejce.webp` | velké kropenaté vejce mezi modrými vejci pěvušky |
| 3177 | `karta-hejno.webp` | dva vrabci vyletují z keře, za nimi hejno |
| 3178 | `karta-ozvena.webp` | netopýr ušatý v soutěsce, zvukové kruhy |
| 3179 | `karta-mlha.webp` | srnec ztracený v husté mlze |
| 3180 | `karta-vrabec.webp` | žeton vrabec z Hejna: samec vrabce domácího přistává |
| 3181 | `karta-kuratko.webp` | žeton kuřátko z Kukaččího vejce ve skořápce s kloboučkem |
| 3182 | `pozadi-savci.webp` | pozadí skupiny Savci: podzimní les s norou a potůčkem |
| 3183 | `skupina-savci.webp` | znak skupiny Savci: tlapka na hnědém smaltu |

Karty a žetony mají 512 × 512 px (11 až 44 kB), pozadí 450 × 603 a znak 112 × 112 jako ostatní skupiny.

#### Opravy a zamítnuté (č. 3184–3188, neuložené)

- `ukryt` první verze (č. 3184): scéna v rámečku a nad listím obrys kočky (z věty o schovaném zvířeti). V nové verzi „Only the two eyes
  are visible, no outline of any animal anywhere“ a „one single continuous scene, no inner picture, no panel“.
- `ozvena` první verze (č. 3185): scéna jen v pruhu uprostřed s viditelnými hranami, křídla uříznutá. Nová verze s plnými skalami po stranách.
- `mrtvy-brouk` první verze (č. 3186): tmavě modrý chumáč s „zobákem“, v malé velikosti nečitelný. Druhá verze (č. 3187) s tyrkysovým
  bříškem a nohama nahoru měla čtyři nohy, úprava s předlohou přidala jen pátou. Šestou dokreslí převod (`beetle_leg()`, kopie levé
  zadní nohy za obrys bříška).
- `prales` první verze (č. 3188): černá šelma pod černým listem vypadala jako čaroděj v klobouku. Úprava s předlohou: tmavě zelený
  banánový list a pod ním jen oči.
- `mapa`: sysel držel mapu třemi tlapkami, pravou boční odstraní převod (`map_paw()`, okraj pergamenu a obrys mezi řádky nad a pod
  tlapkou).
- `jezirko`: kolem scény rozmazaný okraj, řeší výřez (`CROPS`). Stejným výřezem se přiblížil motiv u karet Teplý kámen, Lékárnička,
  Lampička, Ranní mlha a Pískovcová skála.
- **Poučení:** věty „the outer edges show only calm background that may be cropped“ a „fits inside the middle 70 %“ svádějí lite
  k obrázku v obrázku (3 z 30, stejná chyba jako u oddílu 96). Příště psát „one single continuous scene painted from edge to edge, no
  inner picture, no panel“ a velikost motivu dát číslem („fills about 60 % of the image width“).
- **Znak Savců:** z pěti návrhů (tlapka, medvěd, veverka, myš, ježek) je v aplikaci tlapka (`SAVCI_PICK`): ve 20 px je čitelná a sedí
  na ptakopyska, ježuru i další savce. Ostatní návrhy zůstaly v `branding/duel/arch-savci.jpg`.

**Převod:** `python3 scripts/duel-art.py cards mammals card_scenes`. **Kontrola:** kontaktní archy výřezu 4 : 3 v 92 × 69 px a ve 2× na
světlém i tmavém pozadí. Motiv je poznat u všech, žádný text ani rámeček, vejce oblá.

#### Prompty ilustrací

Společné části:

- `KARTA` (Pomůcky, Lsti, žetony): „Full-bleed storybook cartoon illustration for a cozy forest game. The main subject has a thick
  dark maroon outline, bold rich colors and soft hand-painted shading, behind it a softly blurred painterly background fills the whole
  square image edge to edge. One big simple main motif in the center with a strong clear silhouette and high contrast, recognizable
  even as a tiny 90 px thumbnail: no clutter, no tiny details. The whole motif fits inside the middle 70 % of the image, the outer
  edges show only calm background that may be cropped.“
- `MISTO` (Prostředí): „Full-bleed storybook landscape illustration for a cozy forest game: a portrait of one place with a single clear
  landmark in the center. Dark maroon outlines around the main shapes, bold rich colors, soft hand-painted shading, a painterly softly
  blurred distance, the scene fills the whole square image edge to edge. Strong simple composition with high contrast, recognizable
  even as a tiny 90 px thumbnail: no clutter, no tiny details. Everything important lies inside the middle 70 % of the image, the
  outer edges may be cropped.“
- `MODRA`: „Color mood: cool sky-blue and deep blue background, warm golden light on the subject.“
- `FIALOVA`: „Color mood: a mysterious twilight in deep violet and purple with soft lilac mist, cool moonlit rim light, sneaky and
  magical.“
- `KONEC`: „No frame, no border, no sticker outline, no text, no letters, no numbers, no writing, no logo, no watermark, no humans.
  Square image, aspect ratio 1:1.“ (u scén bez zvířat ještě „no animals“). V promptu se nepíše „card“, aby generátor nenakreslil kartu.

**Pomůcky** (`KARTA` + `MODRA` + Scene + `KONEC`):

- `rybicka`: a young brown river otter stands upright in splashing blue water and proudly lifts one big shiny silver fish high above
  its head with both front paws, chest out, fierce confident grin, a heroic pose full of new strength, a burst of big water drops
  behind it like a crown, morning sun.
- `decka`: a fluffy light-grey baby tawny owl with big dark eyes, snugly wrapped up to its chin in a thick chunky hand-knitted blanket
  with wide red, cream and orange stripes, only its round happy face sticks out of the blanket. Snowy blue evening, big snowflakes
  bounce off the blanket as if it were a shield, a few snowdrifts.
- `lekarnicka`: a small open wooden first-aid chest with one big glossy red heart painted on its front, a soft green-gold healing glow
  with a few floating green leaves rises from the open chest. A little smiling hedgehog with a clean white bandage wrapped around its
  forehead sits right next to the chest and leans on it, feeling better already. Blue forest dusk behind. No cross symbols.
- `lampicka` (barvy „deep blue starry night, warm golden light on the subject“): a chubby golden-brown hazel dormouse with a fluffy tail
  sleeps curled up on a cushion of moss, eyes closed, a peaceful smile. Close beside it stands a little bedside night lamp shaped like
  a big glowing mushroom, its round cap shines with soft warm yellow light over the sleeping animal, everything around is dark blue
  calm night. No floating letters z.
- `vitaminy` („fresh sky-blue morning background, warm golden sunrise light on the subject“): a cheerful bright green tree frog stands
  upright on its hind legs and flexes both arms like a champion bodybuilder with big round biceps, proud wide smile. Right next to it
  stands a corked glass bottle full of glowing orange juice and in front of it half a juicy orange and one big red strawberry. Morning
  sun rays behind the frog. (no label on the bottle)
- `paprika` („cool blue background, blazing orange-red light on the subject“): a little brown mouse with big round ears dashes to the
  right at top speed, leaning far forward, hugging one big bright red chili pepper with a bite missing, red puffed cheeks and wild
  determined eyes, a short orange flame puffs out of its open mouth, behind its running feet a bold trail of orange flames, dust and
  curved speed streaks.
- `sisky` („cool misty blue conifer forest background, warm golden light on the subject“): three big brown spruce cones hurtle down
  diagonally from a spruce branch in the upper left, the biggest cone in the very center in front, bold white motion streaks behind each
  of them. The front cone smashes into a mossy stone with a bright yellow-white cartoon impact burst of dust, green needles and
  splinters.
- `mapa`: a big unrolled old parchment treasure map with curled edges is turned toward the viewer, on it only a few simple drawn
  pictures: green trees, a blue river, a brown mountain and one bold red dotted trail. A curious young European ground squirrel with
  sandy fur and tiny round ears peeks over the top edge of the map, holds it open with both paws and grins with excitement. Blue morning
  hills behind. The map has no writing at all, no compass rose.
- `lupa` („dark blue shadowy foliage, one bright warm golden light in the lens“): one big round brass magnifying glass with a short
  wooden handle, seen from the front, in the center in front of dense dark blue-green leaves. Inside its large lens, brightly lit and
  greatly enlarged, the startled face of a small green caterpillar with two huge round eyes that was hiding among the leaves and has
  just been discovered. Everything outside the lens stays in blue shadow.
- `encyklopedie` („deep blue magical night background, warm golden light on the subject“): a huge thick old book with a deep blue
  leather cover lies wide open facing the viewer, bright golden light pours out of its pages and exactly three little songbirds, one
  red, one yellow and one turquoise, fly up out of the glowing pages in a fan, a few golden sparkles around them. The pages are plain
  glowing cream paper without any writing. (Tři ptáčci = tři dobrané karty.)
- `vichrice` („dark stormy blue background, pale blue and white wind, bright orange leaves“): one giant swirling whirlwind in the
  center, bold curling bands of white and pale blue wind in a clear spiral funnel, it carries big whirling orange and red autumn leaves
  and a few large white feathers, slender forest trees on both sides bend hard under the gust. Powerful and dramatic but friendly.
  No face on the wind.
- `teply-kamen` („cold blue winter dusk background, warm orange glow on the subject“): one big smooth round river pebble glows warm
  orange from within like an ember, lying in a soft bed of fluffy white feathers on snowy ground. A bright golden spark jumps in
  a little arc from the stone to a small round brass lantern standing right beside it, whose flame is just lighting up. The snow around
  the stone melts, a few snowflakes in the air. (Lucerna = lucerna navíc příští tah.)

**Prostředí** (`MISTO` + barvy + Scene + `KONEC`):

- `louka` („fresh green, bright blue noon sky, sunny“): a flowering summer meadow seen from the ground through the eyes of an insect,
  looking up: one giant white daisy with a golden center towers in the middle against the bright blue sky, a plump furry bumblebee with
  black and yellow bands and a white tail lands on it, tall green grass blades, red poppies and pink clover lean in from the sides.
- `jezirko` („emerald green water, golden sunrise light“): a small forest lake at golden sunrise seen from very low, just above the
  water surface: one big pink water lily in full bloom on round green lily pads in the center, a large blue dragonfly with four clear
  wings hovers right above it, both mirrored in the calm emerald water, dark reeds and cattails at both sides, soft glowing morning haze
  over the water.
- `prales` („deep jungle green, turquoise and white“): tropical rainforest in warm rain: a tall bright white waterfall plunges down in
  the center between dark green mossy cliffs into a turquoise pool, framed on both sides by huge glossy monstera and banana leaves with
  raindrops. From the deep dark shadow under a big leaf at the lower middle two glowing yellow eyes of a well hidden animal look out.
- `zidka` („golden hot afternoon, warm sand and fresh green“): a low old dry-stone wall of big flat sand-grey stones seen straight from
  the front under a blazing summer sun. On the warm top stone in the center basks one big bright green european green lizard with a blue
  throat, seen from the side, head raised high, four short legs, long tail trailing along the wall, a huge round golden sun glows right
  behind it, soft green hills in the distance.
- `dub` („moonlit green and teal night“): one mighty ancient oak tree stands alone in the center of a forest clearing at night, an
  enormously thick gnarled trunk with a big dark round hollow from which two big warm yellow owl eyes shine, a wide round leafy green
  crown, a giant pale full moon right behind the crown, moonlit green grass and misty teal forest around.
- `skala` („green pine forest, golden-orange stone, pale blue sky“): a massive tower of golden-orange layered sandstone with rounded
  weathered edges rises like a natural fortress out of a dense green pine forest, seen from below in warm sunrise light, solid, strong
  and protective, a peregrine falcon sits on its flat top and keeps watch, a thin band of morning mist around its foot. No buildings.
- `kra` („icy turquoise and white, dark night sea, strong green aurora“): one big jagged ice floe of glowing turquoise ice drifts on
  a dark night sea, an emperor penguin with a black head, white belly and yellow-orange neck patch stands calmly upright on it in the
  center, frosty white mist creeps over the ice, above it a wide bright green aurora flows across the starry sky.
- `sopka` („blazing orange-yellow lava against black and dark maroon rock“): inside a huge volcanic cave a broad bright lava fall pours
  down in the center between tall black basalt columns into a glowing lava lake, big sparks and embers fly up where it lands, one big
  lava bubble bursts in front.

**Lsti** (`KARTA` + `FIALOVA` + Scene + `KONEC`):

- `ostruzini`: a bramble trap: thick twisted reddish-green bramble stems with huge sharp pale thorns curl around in a ring like an open
  snare, the thorn tips glint dangerously, and in the middle of the ring hangs a tempting bunch of three big glossy blackberries as bait.
- `mrtvy-brouk`: a plump shiny blue-black forest dung beetle lies flat on its back on a big pale green leaf and pretends to be dead, its
  round belly up and its six legs folded up in the air, its little tongue hangs out, one eye is closed and the other eye secretly peeks
  open with a sly smile. Funny and cute.
- `ukryt` (první verze): one big round heap of large orange, red and yellow autumn leaves on the forest floor, and from a dark gap in the middle of
  the heap two big bright round eyes peek out, the rest of the hidden animal is completely covered by leaves, one maple leaf lies on top
  like a hat. Playful hide and seek.
- `varovne-barvy`: a fire salamander with smooth glossy jet-black skin and big bold irregular bright yellow blotches, seen from above at
  an angle, its body curved in a strong S shape on a mossy violet rock, four legs, thick tail, head turned to the viewer with a warning
  stare, a soft yellow warning glow shines around its body.
- `kukacci-vejce`: a round woven bird nest seen from slightly above with four small plain bright sky-blue eggs of a dunnock, and among
  them in the middle stands one cuckoo egg that clearly does not belong there: much bigger, cream-colored with brown speckles, softly
  glowing with a mysterious lilac light. All eggs are whole and uncracked, each with a perfectly smooth rounded egg outline, nothing
  sticks out of any egg. (no birds)
- `hejno` („a mysterious dusk sky in deep violet and purple with soft lilac mist, warm rim light on the birds, magical“): a flock of
  house sparrows bursts out of a dark bush at the bottom straight toward the viewer: two big brave house sparrows side by side in the
  center with wide-spread wings and determined faces, and behind them a few smaller sparrows as simple dark silhouettes. House sparrow
  markings: grey crown, chestnut-brown sides of the head, white cheeks, black bib, short thick beak, brown streaked wings, pale grey
  belly. Every bird has exactly two wings.
- `ozvena` („a mysterious night“ dál stejně): a brown long-eared bat with huge ears and spread wings hovers in the middle of a narrow
  rocky canyon and calls with its mouth wide open, bold glowing lilac-white sound rings spread from its mouth in big circles and bounce
  back from the dark violet rock walls on both sides.
- `mlha` („a mysterious early morning in violet and purple tones with thick lilac-white mist, magical and quiet“): a young roe deer with
  short velvety antler buds and big ears stands still and lost in a thick morning mist, looking around puzzled, bold round swirls of
  white mist wrap around its body up to the chest and hide the ground completely, dark violet silhouettes of tree trunks fade away in
  the fog, a big pale blurred sun disc right behind its head.

**Opravné prompty** (`generate_image`, začátek vždy „Storybook cartoon illustration for a cozy forest game, one single continuous scene
painted from edge to edge, no inner picture, no panel, no frame line. The main subject has a thick dark maroon outline, bold rich colors
and soft hand-painted shading, the background is softly blurred and painterly. High contrast, recognizable even as a tiny 90 px
thumbnail, no tiny details.“ a barvy Lsti):

- `ukryt`: one very big round heap of large orange, red and yellow autumn leaves fills the middle of the image on the forest floor. In
  the middle of the heap is a small dark hollow between the leaves and from this darkness two big bright round eyes peek out curiously.
  Only the two eyes are visible, no body, no ears, no outline of any animal anywhere. A few leaves float down in the air above the heap.
- `ozvena`: a narrow rocky canyon with tall dark violet rock walls that run along the left and the right side of the whole image from top
  to bottom, pale lilac moonlight in the gap between them. In the center a warm brown long-eared bat with huge ears, spread wings fully
  visible, both wings complete, hovers and calls with its mouth wide open. Three bold glowing lilac-white sound rings, big thin circles
  centered on the bat, spread out and bounce off both rock walls. The bat with its wings fills about 60 % of the image width.
- `mrtvy-brouk`: a funny round beetle plays dead. It has fallen over and lies flat on its back on a big bright lime-green leaf, seen from
  the side: its domed shiny dark blue wing cases are at the bottom touching the leaf, its round lighter turquoise-blue striped belly
  points up to the sky and all six thin dark legs stick straight up into the air with limp bent feet. Its small round head with two short
  antennae is on the left, the tongue hangs out, one eye is squeezed shut and the other big eye is secretly open and glances at the viewer
  with a sly smirk. A soft moonbeam lights the beetle. The beetle fills about 60 % of the image width. Pak úprava s předlohou: „Add the
  two missing middle legs so that exactly six legs stick up from the turquoise belly“, vše ostatní „exactly the same“.
- `prales` (úprava první verze): change only the black shape in the lower middle. Replace the black umbrella-like shape by one big dark
  green banana leaf with raindrops hanging down over a deep dark green shadow between ferns, and from this shadow only two round glowing
  yellow eyes look out. No black silhouette, no body, no ears. Keep everything else exactly the same.

**Žetony** (`KARTA` + barvy + Scene + `KONEC`):

- `vrabec` („bright sky blue with fluffy cream clouds, warm sunlight“): a single plucky little male house sparrow swoops in for landing
  with both wings spread wide and feet stretched forward, a brave determined cute face looking at the viewer. House sparrow markings
  (jako u hejna), brown streaked wings with one white bar, pinkish-brown legs. Exactly two wings, two legs and one tail. Blurred green
  treetops along the bottom.
- `kuratko` („soft sky blue and fresh spring green, warm sunlight“): a cheeky fluffy yellow baby chick has just hatched and stands in the
  bottom half of a big cream-colored eggshell with brown speckles, it wears the small top piece of the same eggshell on its head like
  a hat, tiny wings spread in surprise, big eyes and a small orange beak open in a happy peep. The shell sits in a simple round woven
  bird nest. (Stejná skořápka jako kukaččí vejce, ze kterého se vylíhlo.)

**Savci:**

- `pozadi-savci` (`SCENE` z první dávky, 3 : 4): a quiet autumn woodland by a small stream in warm copper late-afternoon light, a soft
  bank covered with fallen orange and brown leaves and a little moss in the lowest quarter, a cozy round burrow entrance between big
  gnarled tree roots softly blurred at one side, tall russet and golden-brown trees at the sides, a glowing amber haze in the calm open
  middle.
- `arch-savci` (stejný prompt jako `arch-skupiny`, 16 : 9, pět návrhů znaku na čokoládově hnědém smaltu): 1) a big paw print (one wide
  pad and four round toes), 2) a bear head seen from the front (two small round ears, two eyes, a round muzzle), 3) a squirrel in side
  view with a big curled bushy tail, 4) a mouse in side view with one big round ear and a long curled tail, 5) a hedgehog in side view
  with short bold spines and a pointed nose.

## Nový obrázek prohry (22. 12. 2026)

Mudrlant s palcem nahoru se k prohře nehodil (přání uživatele). `vysledek-prohra` je proto úprava původního obrázku přes
`generate_image`, model Nano Banana 2 Lite, 1K, tři pokusy po 0,034 $: 1. bez palce, obě křídla drží hrnek, smutný výraz
(ztratil monokl), 2. monokl podle původního obrázku (vrátil se i úsměv, nepoužito), 3. jen doplněný monokl s řetízkem k prvnímu
pokusu, použito. Ve zdroji je pozadí přebarvené na jednolitou `#2d3034` a karty na sytější zelenou: jejich barva byla skoro stejná
jako pozadí a ořez z nich udělal díru. Pravidlo pro další obrázky: tmavě zelené rubové strany karet zadávat jako „rich emerald
green“, ne tmavou barvu blízkou pozadí.

## Čtyřlístek místo peříčka (23. 12. 2026)

Text hry říká Čtyřlístek, ale obrázek ukazoval zelené pírko. Ikona je proto nová, `ctyrlistek` (č. 3189): `generate_image`, model
Nano Banana 2 Lite, 1K, 1 : 1, jeden pokus za 0,034 $. Předloha stylu
`https://taronwho.github.io/geografie-kviz/app/icons/duel/lucerna-sviti.webp`, výsledek `f2ef1bfbd74e4aa3bead207cc304dcfd`, zdroj
`branding/duel/ctyrlistek.jpg`, převod `python3 scripts/duel-art.py stickers`. Zkontrolovaný ve 48, 36 a 24 px na světlém i tmavém
podkladu vedle lucerny a srdce. `icons/duel/pericko-stesti.webp` je smazané, nic jiného ho nepoužívalo.

- `ctyrlistek`: `STICKER` + „Use the attached lantern icon only as a style reference (same dark maroon outline weight, same cel
  shading, same cream sticker border); do not draw the lantern. Subject: a lucky four-leaf clover, exactly four big plump heart-shaped
  leaves in rich bright emerald green, arranged evenly like a plus sign turned slightly, each leaf with a simple lighter green vein and
  a soft highlight, meeting in the middle, one short curved green stem going down to the lower right. Clearly a four-leaf clover,
  exactly four leaves, no fifth leaf, no feather, no flower, no sparkles.“ + `ICON_END`

## Výrazy soupeřů a rozhodčího (č. 3190–3209, 23. 12. 2026)

Hrdina v kroužku smí mrknout a po zásahu mít chvíli smutný výraz (přání uživatele). Parťák hráče výrazy z Hnízda má, soupeřům a
Mudrlantovi rozhodčímu chyběly. Každý má proto dvě průhledné vrstvy `icons/duel/vyraz-<id>-zavrene.webp` (klidné mrknutí) a
`icons/duel/vyraz-<id>-smutne.webp` (smutné oči, obočí a koutek, žádný pláč). Vrstva má rozměr svého základního obrázku a pokládá se
přesně přes něj; průhledné je na ní všechno kromě očí, u smutné i obočí a pusy.

| Č. | `<id>` | Základní obrázek | Rozměr vrstev | Zdroj výrazu v `branding/duel/` |
|---|---|---|---|---|
| 3190, 3191 | `oriska` | `icons/duel/souper-veverka.webp` | 320 × 320 | `vyraz-oriska-zavrene.jpg`, `-smutne.jpg` |
| 3192, 3193 | `usacek` | `icons/duel/souper-zajic.webp` | 320 × 320 | `vyraz-usacek-zavrene.jpg`, `-smutne.jpg` |
| 3194, 3195 | `lstivka` | `icons/duel/souper-liska.webp` | 320 × 320 | `vyraz-lstivka-zavrene.jpg`, `-smutne.jpg` |
| 3196, 3197 | `brumla` | `icons/duel/souper-jezevec.webp` | 320 × 320 | `vyraz-brumla-zavrene-2.jpg`, `-smutne.jpg` |
| 3198, 3199 | `bystrozor` | `icons/duel/souper-rys.webp` | 320 × 320 | `vyraz-bystrozor-zavrene.jpg`, `-smutne.jpg` |
| 3200, 3201 | `mrakota` | `icons/duel/souper-krkavec.webp` | 320 × 320 | `vyraz-mrakota-zavrene.jpg`, `-smutne.jpg` |
| 3202, 3203 | `mudrlatko` | `icons/avatars/rmudra.webp` | 192 × 192 | `vyraz-mudrlatko-zavrene.jpg`, `-smutne.jpg` |
| 3204, 3205 | `mudrlant` | `icons/avatars/rmudrl.webp` | 192 × 192 | `vyraz-mudrlant-zavrene.jpg`, `-smutne-2.jpg` (oči), `-smutne.jpg` (pusa) |
| 3206, 3207 | `super` | `icons/avatars/rsuper.webp` | 192 × 192 | `vyraz-super-zavrene.jpg`, `-smutne-2.jpg` |
| 3211, 3212 | `rozhodci` (nová póza) | `icons/duel/mudrlant-rozhodci.webp` | 303 × 480 | `vyraz-rozhodci-zavrene.jpg`, `-smutne.jpg` |

20 vrstev má dohromady asi 88 kB (jedna 1,3 až 8 kB). `pages.yml` kopíruje celou složku `icons`, v precache `sw.js` obrázky duelu
nejsou (stáhnou se, až je hra ukáže), takže se tam nic nepřidávalo.

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K, `generate_image` se základním zdrojem jako předlohou (`branding/duel/souper-*.jpg`,
`branding/duel/mudrlant-rozhodci.jpg`, `branding/ikony/avatar-bot-sova1.png` až `3.png`), 1 : 1, rozhodčí 3 : 4. 24 obrázků po asi
0,034 $, celkem asi 0,82 $: šestnáct výrazů na jeden pokus, čtyři na dva pokusy.

Druhé pokusy: `brumla` zavřené (v prvním svítily kolem očí světlé kruhy), `mudrlant` smutné (víčko přečnívalo přes plechové obočí;
z prvního pokusu zůstala povedená pusa), `super` smutné (křivá pusa a useknuté zlaté obočí), `rozhodci` zavřené (čára za monoklem byla
vybledlá). Nepoužité první pokusy se neukládaly.

**Převod:** `python3 scripts/duel-vyrazy.py [id …]`. Generátor celý obrázek překreslí, proto se z něj bere jen skutečná změna uvnitř
rámečku obličeje (`FACES`):

1. Maska je rozdíl proti základnímu zdroji nad prahem, bez drobků, s vyplněným okem, o kousek zvětšená a s měkkým krajem.
2. Barva výrazu se srovná podle nezměněného okolí, takže na kraji není šev.
3. Vrstva projde stejným výřezem, zmenšením a usazením jako základní obrázek (`duel-art.py`, `avatar-icons.py`) a nikde nepřesáhne jeho
   tvar. Skript při tom ověří usazení: rozdíl proti základnímu obrázku hry je 2,3 až 5,9, při posunu o jediný pixel by byl 9,6 až 25,9.

`brumla` má při mrknutí svoje vlastní obočí: maska je pod ním oříznutá mnohoúhelníkem a zavírají se jen oči. `rozhodci` má při mrknutí
původní koutek zobáku ze stejného důvodu (dva rámečky jen kolem očí).

**Kontrola:** `python3 scripts/duel-vyrazy.py --kontrola` (rozměr, tvar, okraj samolepky beze změny, plynulý kraj) a kontaktní archy
`--arch soubor.png [id …]`: základ, zavřené a smutné ve 2× na světlém `#f4ecd8` i tmavém `#1f2326` a v kroužku 90 px. Halo, šev ani
zbytek původního oka nikde není. Rozměry hlídá i `tests/duel-vyrazy.test.js`.

**Barevní roboti:** duel používá základní vínovou podobu. Barevné varianty profilovek (`rmudra-11` a další) jsou jen vrstva plechu nad
základem, výraz by patřil až nad ni. Vyzkoušeno na žluté a modré: všechny výrazy sedí, jen zavřené oči `super` mají na vnějších krajích
tenký vínový lem.

### Prompty výrazů

Každý začíná „Edit the attached sticker illustration.“ a končí `BEZE_ZMENY`: „Keep everything else pixel-identical: same pose, same
position, same size, same framing, same [zbytek obličeje, předměty a oblečení postavy], outline, cream sticker border and plain dark
grey background. Do not move, redraw, crop or rescale anything. No text.“

- **Zavřené, zvířata a rozhodčí:** „Change ONLY the eyes of the [squirrel | rabbit | fox | badger | lynx | raven | owl]: both eyes are
  gently closed in a calm blink. Each eye becomes a smooth closed eyelid in the same [barva srsti] color as the skin around the eye,
  with one single thick dark maroon curved lash line bending downwards (like a shallow U), at exactly the same place and with the same
  width as the original eye. No white of the eye, no pupil, no iris left.“ `mrakota`: „clearly visible against the dark blue feathers
  (light violet-blue line)“.
- **Smutné, zvířata:** „Change ONLY the facial expression of the [zvíře]: it looks sad and disappointed for a moment. The eyes stay at
  exactly the same place, still open, but the upper eyelids droop towards the outer corners and the inner ends of both eyebrows are
  raised (sad, worried eyebrows, thick dark maroon lines). The mouth becomes a small closed mouth with the corners turned down. No
  tears, no crying, no sweat drops.“ `brumla`: „instead of angry“, „The small round glasses stay exactly as they are.“ `mrakota`:
  „instead of sly and angry“, „The corner of the beak turns slightly down.“
- **Smutné, `rozhodci`:** „Change ONLY the eyes and eyebrows of the owl so that it looks sad and disappointed for a moment.“, dál stejně
  bez pusy, „The right eye is seen through the round golden monocle: the monocle ring and its chain stay exactly as they are.“
- **Zavřené, `mudrlatko`:** „Change ONLY the two round glowing lenses of the robot owl: both eyes are switched off / closed for a calm
  blink. Inside each round silver metal ring the whole lens is covered by a closed dark teal metal shutter (an eyelid of two smooth
  metal halves) with one thin glowing cyan curved line bending downwards (like a shallow U) in the middle. No glowing pupil, no bright
  cyan circle left. The silver rings stay exactly as they are.“
- **Zavřené, `mudrlant` a `super`:** „Change ONLY the two glowing cyan eyes of the robot owl [hero]: both eyes are switched off / closed
  for a calm blink. Where each bright cyan eye glows now, there is a closed dark teal metal eyelid with one thin glowing cyan curved
  line bending downwards (like a shallow U). No bright glowing cyan eye shape [and no cyan target circle] left.“
- **Smutné, `mudrlatko`:** „Change ONLY the inside of the two round glowing lenses of the robot owl so that it looks sad and disappointed
  for a moment. Inside each round silver metal ring a dark teal metal shutter covers the upper part of the lens like a drooping eyelid,
  slanting down towards the outer side of the face (inner side higher), so both eyes look sad. The glowing cyan eye below it is dimmer
  and looks slightly down. The silver rings stay exactly as they are. No tears, no crying.“
- **Smutné, `mudrlant`, 1. pokus (použitá pusa):** „Change ONLY the two glowing cyan eyes and the small mouth line of the robot owl so
  that it looks sad and disappointed for a moment. A dark teal metal eyelid covers the upper part of each glowing cyan eye and slants
  down towards the outer side of the face (inner side higher), so both eyes look sad; the cyan glow below is dimmer. The small mouth
  line under the beak curves down at the corners instead of up. The golden monocle ring with its chain and the grey metal brow plates
  stay exactly as they are. No tears, no crying.“
- **Smutné, `mudrlant`, 2. pokus (použité oči):** „It looks sad and disappointed for a moment. Change ONLY what is inside the dark visor
  opening of the left eye, what is inside the golden monocle glass, and the small mouth line. In both eyes the glowing cyan shape
  becomes a sad half-closed eye: its flat upper edge slants down towards the outer side of the face (the side near the nose is higher),
  and the area above that edge inside the visor is plain dark teal. The grey metal brow plates above the eyes, the dark visor outline
  and the golden monocle ring stay exactly as they are and nothing overlaps them. The mouth line under the beak curves down at both
  corners. No tears.“
- **Smutné, `super`, 2. pokus:** „It looks sad and disappointed for a moment. Change ONLY the two glowing cyan eyes and the mouth line.
  Each glowing cyan eye becomes a sad half-closed eye: a smaller cyan shape with a flat upper edge that slants down towards the outer
  side of the face (the side near the beak is higher), with a plain dark eye socket above it. No target circle in the right eye. The
  mouth is one simple symmetrical thin dark maroon line under the beak, curved down at both corners (a small sad mouth), the same on the
  left and on the right. The golden and grey brow plates, crown, wings and all face plates stay exactly as they are and nothing overlaps
  them. No tears.“
- **Zavřené, `brumla`, 2. pokus:** „Only the two eyeballs change: both eyes are closed in a quick calm blink. Replace each white eye with
  its dark pupil by plain dark grey fur (same grey as the dark stripe around it) and draw on it one short, simple, gently curved
  closed-eye line, like a flat smile shape, in light grey, exactly where the eye was and not wider than the original eye. Both
  closed-eye lines are clearly visible, the one next to the left lens too. No circle, no ring, no outline around the closed eye. BOTH
  dark maroon eyebrows stay exactly the same shape, thickness and position as in the attached image, do not redraw them. The round
  glasses stay exactly the same.“ (Čára vyšla vínová místo světle šedé a na tmavé srsti je klidnější, zůstala.)
- **Zavřené, `rozhodci`, 2. pokus:** „Only the two eyeballs change: both eyes are closed in a quick calm blink. Each eye becomes plain
  light cream feathers with one thick, solid, very dark maroon curved closed-eye line (a gentle flat smile shape), the same dark color
  and the same thickness in both eyes, exactly where the eye was and not wider than the original eye. The right eye is inside the round
  golden monocle: the closed-eye line there is just as dark and solid as the left one, not faded, no glare over it. The golden monocle
  ring, its chain and both eyebrows stay exactly as they are. No white of the eye, no iris, no pupil.“

## Rozhodčí bez vztyčené ruky (23. 12. 2026)

Mudrlant rozhodčí měl pravé křídlo zvednuté vysoko nad hlavu s otevřenou dlaní. Uživatel upozornil, že by si to někdo mohl špatně vyložit,
proto má novou pózu: před břichem drží vějíř tří karet s rubem z duelu a druhým křídlem píšťalku. **Postavy se nekreslí s jednou nataženou
rukou nahoru.** Mávání s ohnutou rukou a roztaženými prsty, obě ruce nahoře (radost, pohár) a vztyčený prst nebo dva z loga jsou v pořádku.
Prošlo se všech 35 obrázků s Mudrlantem v aplikaci, jiný takový tam není.

Gemini, `lite`, 1K, 3 : 4, `generate_image`, tři obrázky na první pokus, asi 0,10 $. Předloha pózy: předchozí `branding/duel/mudrlant-rozhodci.jpg`
(zůstává v historii gitu), předloha výrazů: nová póza. Výrazy 3208 a 3209 ke staré póze se už nepoužívají.

- **3210, póza:** „Cartoon character sticker, edit of the attached owl professor: exactly the same owl, same art style, same face with the
  golden monocle on its left eye, same dark red velvet cap and dark red robe with the golden stripes, thick dark maroon outline, flat bold
  colors with simple cel shading, a cream sticker border around the whole character. Change ONLY the pose of the arms: the raised wing is
  lowered and now holds a neat fan of three playing cards in front of its belly, below the shoulder line, with the card backs towards the
  viewer (dark green backs with a thin gold border). The other wing still holds the small golden whistle near its beak, exactly as before.
  Both arms stay close to the body, no arm is raised, nothing is above the shoulders except the head and the cap. Friendly confident smile.“
  a dál rozměr, pozadí a zákaz textu jako u ostatních Mudrlantů výš.
- **3211, zavřené:** prompt 2. pokusu `rozhodci` z Promptů výrazů. **3212, smutné:** prompt `rozhodci` tamtéž. Generátor sám přidal i koutek
  zobáku dolů, zůstal.

### Karty vajec (č. 3213–3220, 23. 12. 2026)

Vejce jako karta duelu (pravidla `docs/sovicka/85-karetni-duel.md` 85.34): jedna scéna pro každou vzácnost a k ní naprasklá verze
pro vejce, které se vylíhne příští tah. Na první pohled musí být poznat vzácnost: běžné v hnízdě ze slámy, vzácné safírové
s perlovými stuhami v mechu, super vzácné s galaxií ve fialovém skle na krystalech, legendární zlaté s žhavými žilkami na podstavci
nad mraky. Platí zásady vajec: oblý tvar a nic nepřesahuje obrys.

| Č. | Soubor | Co na něm je |
|---|---|---|
| 3213, 3217 | `karta-vejce-bezne.webp`, `-puk` | krémové kropenaté vejce v hnízdě ze slámy na mechu |
| 3214, 3218 | `karta-vejce-vzacne.webp`, `-puk` | modré porcelánové vejce s perlovými stuhami u lesního potoka |
| 3215, 3219 | `karta-vejce-super.webp`, `-puk` | vejce s galaxií uvnitř na ametystech v noční jeskyni |
| 3216, 3220 | `karta-vejce-legendarni.webp`, `-puk` | zlaté vejce s vzorem peří a žhavými žilkami na kamenném podstavci |

Gemini, Nano Banana 2 Lite (`lite`), 1K, `generate_image`, 8 obrázků napoprvé, asi 0,27 $. Naprasklé jsou úpravy celých vajec. Generátor
kreslil praskliny i přes obrys (hlavně u galaxie), převod proto bere z naprasklé verze jen vnitřek vejce (`egg_inside()`) a obrys
i okolí nechává původní. **Převod:** `python3 scripts/duel-art.py eggs`, 512 × 512, 21 až 30 kB.

Návrhy vajec se uživateli líbí (23. 12. 2026) a můžou posloužit i jako vejce dalších super vzácných tvorů, když se budou hodit.

- Společný začátek: „Full-bleed storybook cartoon illustration for a cozy forest game, one single continuous scene painted from edge to
  edge, no inner picture, no panel, no frame. The main subject has a thick dark maroon outline, bold rich colors and soft hand-painted
  shading, behind it a softly blurred painterly background fills the whole square image. One big simple motif in the exact center with
  a strong clear silhouette and high contrast, recognizable even as a tiny 90 px thumbnail. Subject: one large smooth egg standing
  upright, a perfectly regular rounded egg shape with a completely smooth outline, nothing attached to it and nothing sticking out of
  it.“ Potom skořápka, podklad a „The egg fills about 45 % of the image width and about 60 % of the image height. Color mood: (nálada).
  No animals, no characters, no faces, no other eggs, no text, no letters, no numbers, no watermark.“
- Skořápky: „warm cream with soft brown speckles, matte like a real bird egg“ (hnízdo „of golden straw and dry grass on mossy forest
  ground“), „glossy sapphire blue and turquoise like polished porcelain, with elegant pearly white swirling ribbons painted flat on the
  surface“ („a cushion of soft green moss between two smooth river stones“), „deep violet glass with a glowing galaxy swirling inside:
  a luminous spiral of magenta, violet and aqua stardust and many tiny shining stars“ („a round bed of amethyst crystals and soft
  silver moss“), „polished radiant gold with a fine flat engraved pattern of overlapping feathers, thin veins of glowing molten orange
  light run between the feathers“ („an ancient round carved stone pedestal high above a sea of clouds“).
- Naprasklé: „Edit the attached image. Keep absolutely everything exactly the same (…). The only change: the egg is about to hatch. One
  bold zigzag crack with dark maroon edges runs horizontally across the upper third of the shell from the left side to the right side,
  with two or three short side cracks, and (barva) light shines out of the crack. The shell stays closed in one piece, no missing
  pieces, no hole, no animal visible, no eyes. No text.“

## Symboly schopností (`sym-*`, 23. 12. 2026)

Sedmnáct symbolů pro 85.41 v `docs/sovicka/85-karetni-duel.md`. Zdroje `branding/duel/sym-*.jpg`, převod `python3 scripts/duel-art.py symbols`
(96 × 96, 3 až 4 kB). Gemini, Nano Banana 2 Lite (`lite`), 1K, dávka (`submit_image_batch`), 17 obrázků napoprvé, asi 0,29 $. Osmnáctý
`sym-znovu` (zlatá šipka dokola do rohu symbolu) kreslí skript.

- Prompt: `STICKER` + „Subject: (předmět).“ + `ICON_END`. U ZZZ bez zákazu písmen („no other letters“).
- `blesk`: one chunky bright yellow lightning bolt with a simple bold zigzag shape. `kridlo`: one single spread bird wing without any body,
  white feathers with light sky-blue tips, only five big rounded feathers, pointing up to the right.
- `zivot`: one plump red heart in the middle, encircled by one thick golden circular arrow that makes almost a full circle around the
  heart and ends in one big arrowhead, meaning coming back to life. `pohar`: one shiny golden winner's trophy cup with two big round
  handles on a small brown base, no engraving.
- `ostny`: one round dark plum-purple ball covered all around with ten big sharp pointed spikes, like a simple spiky chestnut husk, spikes
  lighter lilac at the tips, no face. `zzz`: exactly three chunky rounded royal-blue capital letters Z, a big one at the lower left,
  a medium one in the middle and a small one at the upper right, the comic sign for sleeping, the three letters touch and overlap
  slightly so they form one group with one shared cream border.
- `prorazi`: one round light cyan-blue glass shield bubble broken into two halves by one big jagged zigzag gap running from the top to the
  bottom, the two halves slightly apart but inside one shared cream border, two small glass shards in the gap. `terc`: one round archery
  target seen straight from the front, only three thick rings: red outside, white in the middle, red bullseye, no arrow, no stand.
- `naplast`: two crossed peach-pink adhesive bandage plasters forming a bold X shape with a lighter soft pad in the middle. `klicek`: one
  young plant sprout with exactly two big bright green leaves on a short stem growing out of a small round mound of brown soil.
- `vlajka`: one big waving violet-purple flag with no emblem on a short thick golden pole. `zasah`: one bold comic impact starburst with
  eight sharp irregular points, crimson red outside and a white star in the middle. `plamen`: one simple tall flame, bright orange
  outside with one big yellow core, three rounded tongues, no wood, no smoke.
- `koruna`: one wide golden royal crown with exactly three big points and one big round ruby in the middle, seen straight from the front.
  `oko`: one single wide open eye with an almond-shaped white eyeball, a big turquoise iris, a black pupil with one white highlight and
  three thick eyelashes on top, no face.
- `kuratko`: one very round fluffy yellow baby chick seen from the front with two big black dot eyes, a small orange beak, tiny wings and
  tiny orange feet. `spravne`: one round fresh green button with one big thick white check mark in the middle.
