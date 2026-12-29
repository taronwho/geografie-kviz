## 96. Zvukové efekty z ElevenLabs: plán, cena a zapojení (22. 12. 2026, zkouška osmi zvuků 28. 12. 2026)

Přání uživatele 22. 12. 2026: zvukové efekty z ElevenLabs do hry, až se obnoví kredity. Kredity se obnovily 28. 12. 2026 a vznikla zkouška osmi zvuků duelu (96.1), uživatel z nich 29. 12. 2026 vybral.

### Cena

- Odhad přímo z ElevenLabs (`estimate_only`, model `eleven_text_to_sound_v3`): **5,5 kreditu za sekundu zvuku** (1 s = 5,5, 20 s smyčka = 110).
  V ceně je 50% sleva pro připojení přes MCP. Bez slevy by bylo vše dvojnásobek.
- Kredity se obnoví 28. 12. 2026 v 18:09 pražského času. Před dávkou zkontrolovat zůstatek (`account_get_usage`) a cenu (`estimate_only`).
- Od každého zvuku se počítá se dvěma pokusy, vybere se lepší.

| část | druhů zvuku | souborů | sekund | kreditů (2 pokusy) | bez slevy |
|---|---|---|---|---|---|
| Karetní duel | 43 | 52 | 98,4 | 1 082 | 2 165 |
| Hnízdo: péče a vejce | 20 | 23 | 29,3 | 322 | 645 |
| Hlasy tvorů | 68 | 68 | 102 | 1 122 | 2 244 |
| Dárky, karty a Burza | 7 | 8 | 9,7 | 107 | 213 |
| Kvíz a denní hry | 16 | 17 | 22,5 | 248 | 495 |
| **celkem** | **154** | **168** | **261,9** | **2 881** | **5 762** |

### Jak se zapojí

- Dnešní zvuky (`sound.js`) jsou tóny skládané v prohlížeči bez souborů. Zůstanou jako záloha, když se soubor nenačte, a pro tikání.
- Soubory `zvuky/<jméno>.mp3`, mono, 64 až 96 kb/s, asi 10 kB na sekundu, srovnaná hlasitost, oříznuté ticho na začátku (zvuk musí
  zaznít s dopadem karty). Do precache nepatří: stáhnou se na pozadí, až je hráč v dané části hry, a uloží je service worker.
- Přepínač Zvuky v Nastavení platí pro všechno. Smyčky na pozadí (louka, les) mají vlastní přepínač a ve výchozím stavu jsou vypnuté.
- Stejný zvuk se nesmí omrzet: časté zvuky (líznutí, dopad, útok, zásah) mají tři podoby a mírně se mění výška tónu.
- Nejvýš tři zvuky naráz, při rychlém sledu se slabší vynechá. Pořadí podle důležitosti: výsledek, zásah, příchod, ostatní.
- Před komerčním spuštěním ověřit v podmínkách ElevenLabs, že placený plán dovoluje použít efekty v prodávané aplikaci, a zapsat to k licencím.

### Pořadí

1. Zkouška: osm zvuků duelu (`duel-lizni`, `duel-dopad`, `duel-utok`, `duel-zasah`, `duel-porazeny`, `duel-legenda`, `duel-vyhra`, `duel-muj-tah`),
   uživatel si je poslechne a schválí styl.
2. Zbytek duelu. 3. Hnízdo, vejce a dárky. 4. Hlasy tvorů. 5. Kvíz a denní hry.

### Karetní duel

| soubor | co zní | délka (s) | podob | prompt |
|---|---|---|---|---|
| `duel-lizni` | líznutí karty | 0,6 | 3 | Single playing card sliding off a paper deck, crisp dry swish, close-mic |
| `duel-zvedni` | zvednutí karty z ruky | 0,5 | 1 | Playing card lifted from a hand of cards, light quick paper flick, close-mic |
| `duel-dopad` | karta dosedne na pole | 0,7 | 3 | Thick playing card landing on mossy wood, soft thud with a light leaf rustle |
| `duel-zpet` | karta se vrátí do ruky | 0,5 | 1 | Playing card sliding back between other cards, soft short paper swish |
| `duel-lucerna` | rozsvícení lucerny | 0,8 | 1 | Small oil lantern lighting up, soft whoosh of flame and tiny glass clink |
| `duel-lucerna-pryc` | zaplacení lucernou | 0,6 | 1 | Small lantern flame blown out, short soft puff |
| `duel-muj-tah` | začátek mého tahu | 0,9 | 1 | Warm wooden chime, two gentle rising notes, inviting |
| `duel-souper-tah` | začátek tahu soupeře | 0,9 | 1 | Low wooden marimba, two gentle falling notes, calm |
| `duel-prichod-sova` | příchod: sovy | 1 | 1 | Soft large wings flapping twice and landing on a branch |
| `duel-prichod-ptak` | příchod: ptáci | 1 | 1 | Small bird fluttering its wings quickly and landing, light feathers |
| `duel-prichod-savec` | příchod: savci | 1 | 1 | Small furry animal trotting on forest floor, quick soft paws on leaves |
| `duel-prichod-plaz` | příchod: plazi | 1 | 1 | Lizard scurrying over dry leaves, short dry rustle |
| `duel-prichod-bezob` | příchod: bezobratlí | 1 | 1 | Large beetle buzzing its wings briefly and landing, soft click |
| `duel-prichod-baj` | příchod: bájní | 1,2 | 1 | Magical shimmer with a low airy whoosh, mysterious |
| `duel-legenda` | příchod legendárního tvora | 2,5 | 1 | Deep magical rumble rising into a bright glowing shimmer, majestic |
| `duel-utok` | tvor vyrazí | 0,6 | 3 | Fast short air whoosh, creature lunging forward |
| `duel-zasah` | zásah tvora | 0,6 | 3 | Soft muffled impact with a light claw scratch, cartoon, not violent |
| `duel-zasah-velky` | velký zásah | 0,9 | 1 | Heavy dull impact with a low boom and falling leaves |
| `duel-stit` | štít nebo pancíř praskne | 0,9 | 1 | Thin magical glass bubble popping, bright sparkling shards |
| `duel-odraz` | zásah o štít | 0,6 | 1 | Small impact on a wooden shield, short hollow knock |
| `duel-jed` | jed | 0,9 | 1 | Small bubbling poison drop with a soft hiss |
| `duel-leceni` | léčení | 1,2 | 1 | Gentle healing sparkle, soft rising glassy tones |
| `duel-posila` | posílení | 1 | 1 | Short energetic magical power up, warm rising tone |
| `duel-spanek` | tvor usne | 1,2 | 1 | Sleepy soft falling chime with a small yawn-like breath |
| `duel-porazeny` | poražený tvor odchází | 1,2 | 2 | Handful of feathers and dry leaves blown away by a soft breeze, fading out |
| `duel-hrdina` | zásah hrdiny | 0,9 | 1 | Deep wooden drum hit with a short rattle |
| `duel-pomucka` | Pomůcka | 0,8 | 1 | Small leather bag opening, a short curious rustle |
| `duel-vichrice` | Vichřice | 2 | 1 | Strong gust of wind rushing through trees, then calm |
| `duel-lest` | položení Lsti | 0,7 | 1 | Card placed face down secretly, soft low paper tap |
| `duel-lest-odhal` | odhalení Lsti | 1 | 1 | Card flipped over fast followed by a surprising magical sting |
| `duel-louka` | Prostředí: louka | 2 | 1 | Sunny meadow, bees and grasshoppers, gentle breeze |
| `duel-jezirko` | Prostředí: jezírko | 2 | 1 | Small forest pond, frog plop and gentle water ripples |
| `duel-prales` | Prostředí: prales | 2 | 1 | Tropical rainforest, exotic birds and dripping water |
| `duel-zidka` | Prostředí: zídka | 2 | 1 | Small stones being stacked, dry rocky clicks, crickets |
| `duel-dub` | Prostředí: starý dub | 2 | 1 | Old oak tree creaking softly, leaves rustling |
| `duel-skala` | Prostředí: skála | 2 | 1 | Wind blowing between sandstone rocks, few pebbles falling |
| `duel-kra` | Prostředí: ledová kra | 2 | 1 | Ice floe cracking and creaking over cold water |
| `duel-sopka` | Prostředí: sopka | 2 | 1 | Bubbling lava with a deep low rumble in a cave |
| `duel-vyhra` | výhra | 3 | 1 | Joyful short woodland fanfare, wooden flute and small bells, triumphant |
| `duel-prohra` | prohra | 2,5 | 1 | Gentle sad woodland melody, low wooden flute, four falling notes, comforting |
| `duel-remiza` | remíza | 2 | 1 | Neutral playful wooden xylophone phrase ending open |
| `duel-den` | smyčka: louka ve dne | 20 | 1 | Calm sunny forest clearing ambience, soft birdsong and light breeze |
| `duel-noc` | smyčka: les v noci | 20 | 1 | Calm night forest ambience, crickets and very soft wind |

### Hnízdo: péče a vejce

| soubor | co zní | délka (s) | podob | prompt |
|---|---|---|---|---|
| `hnizdo-krmeni` | krmení | 1 | 2 | Small animal happily munching crunchy seeds, close-mic |
| `hnizdo-piti` | pití | 1 | 1 | Small bird drinking water, few quick sips |
| `hnizdo-koupel` | koupání | 1,6 | 1 | Small bird splashing in shallow water and shaking feathers |
| `hnizdo-uklid` | úklid | 1,2 | 1 | Small broom sweeping dry leaves, three quick strokes |
| `hnizdo-hracka` | hračka | 1 | 1 | Small wooden bead toy rolling and a tiny bell jingle |
| `hnizdo-decka` | dečka | 1 | 1 | Soft knitted blanket being tucked in, cozy fabric rustle |
| `hnizdo-lek` | lék a vitamíny | 1 | 1 | Small glass medicine bottle opened with a cork pop |
| `hnizdo-lampa` | lampička | 0,6 | 1 | Old bedside lamp switch, soft click |
| `hnizdo-hlazeni` | hlazení | 1,2 | 1 | Hand stroking soft feathers, gentle and slow |
| `hnizdo-kychnuti` | kýchnutí | 0,7 | 1 | Tiny cute animal sneeze |
| `hnizdo-spanek` | spánek | 2,5 | 1 | Small cute animal breathing slowly and snoring very softly |
| `vejce-tuk` | ťukání na vejce | 0,5 | 2 | Fingernail tapping gently on an egg shell, two light taps |
| `vejce-prasklina` | prasklina | 0,8 | 2 | Egg shell cracking slightly, small crisp crack |
| `vejce-lihnuti` | vylíhnutí | 2,5 | 1 | Egg shell breaking open into pieces followed by a tiny happy chirp |
| `vejce-lihnuti-vzacne` | vylíhnutí vzácného tvora | 3 | 1 | Egg shell breaking open with a bright magical shimmer |
| `vejce-lesteni` | leštění vejce | 1,2 | 1 | Soft cloth polishing a smooth egg, small squeak at the end |
| `vejce-nater` | natírání vejce | 1,5 | 1 | Wet paint brush making slow strokes on a smooth surface |
| `hnizdo-stavba` | stavba hnízda | 1,5 | 1 | Small twigs being woven together, dry snapping and rustling |
| `hnizdo-kridla` | protřepání křídel | 1,2 | 1 | Bird shaking and stretching its wings, feathers ruffling |
| `hnizdo-rust` | tvor vyrostl | 2 | 1 | Magical growing sound, soft rising harp and warm sparkle |

### Hlasy tvorů

| soubor | co zní | délka (s) | podob | prompt |
|---|---|---|---|---|
| `hlas-sycek` | hlas druhu | 1,5 | 1 | Little owl call, short sharp repeated kiew |
| `hlas-pustik` | hlas druhu | 1,5 | 1 | Tawny owl hooting, long wavering hoo |
| `hlas-palena` | hlas druhu | 1,5 | 1 | Barn owl soft raspy screech, gentle |
| `hlas-kalous` | hlas druhu | 1,5 | 1 | Long-eared owl low single hoot |
| `hlas-pustovka` | hlas druhu | 1,5 | 1 | Short-eared owl soft barking call |
| `hlas-vyrecek` | hlas druhu | 1,5 | 1 | Scops owl, single clear whistled note |
| `hlas-kulisek` | hlas druhu | 1,5 | 1 | Pygmy owl, thin high whistle repeated twice |
| `hlas-rousny` | hlas druhu | 1,5 | 1 | Boreal owl, quick soft series of hoots |
| `hlas-belavy` | hlas druhu | 1,5 | 1 | Ural owl, deep three-part hoot |
| `hlas-krahujova` | hlas druhu | 1,5 | 1 | Hawk owl fast bubbling trill |
| `hlas-snezna` | hlas druhu | 1,5 | 1 | Snowy owl deep hoarse hoot |
| `hlas-bradaty` | hlas druhu | 1,5 | 1 | Great grey owl, very deep slow soft hoots |
| `hlas-vyr` | hlas druhu | 1,5 | 1 | Eagle owl, powerful deep oo-hu |
| `hlas-blakiston` | hlas druhu | 1,5 | 1 | Blakiston fish owl, very deep short double hoot |
| `hlas-trpaslici` | hlas druhu | 1,5 | 1 | Tiny elf owl, high chattering yip |
| `hlas-sykora` | hlas druhu | 1,5 | 1 | Great tit, bright two-note song |
| `hlas-kos` | hlas druhu | 1,5 | 1 | Blackbird, melodic flute-like phrase |
| `hlas-vrabec` | hlas druhu | 1,5 | 1 | House sparrow, cheerful chirps |
| `hlas-cap` | hlas druhu | 1,5 | 1 | White stork bill clattering |
| `hlas-vlastovka` | hlas druhu | 1,5 | 1 | Barn swallow, quick twittering |
| `hlas-kachna` | hlas druhu | 1,5 | 1 | Mallard duck, two friendly quacks |
| `hlas-lednacek` | hlas druhu | 1,5 | 1 | Kingfisher, sharp high whistle |
| `hlas-tukan` | hlas druhu | 1,5 | 1 | Toucan, croaking call |
| `hlas-plamenak` | hlas druhu | 1,5 | 1 | Flamingo, soft goose-like honk |
| `hlas-papuchalk` | hlas druhu | 1,5 | 1 | Puffin, low funny growl |
| `hlas-kivi` | hlas druhu | 1,5 | 1 | Kiwi bird, rising shrill whistle |
| `hlas-pav` | hlas druhu | 1,5 | 1 | Peacock, loud meow-like call |
| `hlas-kolibrik` | hlas druhu | 1,5 | 1 | Hummingbird wing hum with tiny chirp |
| `hlas-husa` | hlas druhu | 1,5 | 1 | Goose, two honks |
| `hlas-labut` | hlas druhu | 1,5 | 1 | Mute swan, soft snorting hiss |
| `hlas-pelikan` | hlas druhu | 1,5 | 1 | Pelican, low grunt and beak clap |
| `hlas-kakadu` | hlas druhu | 1,5 | 1 | Cockatoo, short happy screech |
| `hlas-ara` | hlas druhu | 1,5 | 1 | Macaw, raspy friendly squawk |
| `hlas-tucnak` | hlas druhu | 1,5 | 1 | Penguin, funny braying call |
| `hlas-albatros` | hlas druhu | 1,5 | 1 | Albatross, bill clapping and whinny |
| `hlas-slepice` | hlas druhu | 1,5 | 1 | Hen, content clucking |
| `hlas-pstros` | hlas druhu | 1,5 | 1 | Ostrich, deep booming hum |
| `hlas-hyl` | hlas druhu | 1,5 | 1 | Bullfinch, soft low whistle |
| `hlas-chameleon` | hlas druhu | 1,5 | 1 | Chameleon, faint soft hiss |
| `hlas-jesterka` | hlas druhu | 1,5 | 1 | Small lizard, tiny rustle and faint squeak |
| `hlas-uzovka` | hlas druhu | 1,5 | 1 | Snake, soft long hiss |
| `hlas-varan` | hlas druhu | 1,5 | 1 | Monitor lizard, low throaty hiss |
| `hlas-zelvicka` | hlas druhu | 1,5 | 1 | Small tortoise, slow puff of breath and shell scrape |
| `hlas-raptor` | hlas druhu | 1,5 | 1 | Small cute dinosaur, curious chirping growl |
| `hlas-pterodaktyl` | hlas druhu | 1,5 | 1 | Small pterosaur, high playful screech |
| `hlas-axolotl` | hlas druhu | 1,5 | 1 | Axolotl, tiny cute water bubbles |
| `hlas-beruska` | hlas druhu | 1,5 | 1 | Ladybug wings, tiny short buzz |
| `hlas-vazka` | hlas druhu | 1,5 | 1 | Dragonfly wings, fast dry flutter |
| `hlas-svetluska` | hlas druhu | 1,5 | 1 | Firefly, tiny magical twinkle and soft buzz |
| `hlas-tarantule` | hlas druhu | 1,5 | 1 | Tarantula, light tapping of many small legs |
| `hlas-rohac` | hlas druhu | 1,5 | 1 | Stag beetle, deep buzzing flight and landing click |
| `hlas-snek` | hlas druhu | 1,5 | 1 | Snail, tiny wet slide and small pop |
| `hlas-rumenice` | hlas druhu | 1,5 | 1 | Tiny bug, light quick ticking steps |
| `hlas-tesarik` | hlas druhu | 1,5 | 1 | Longhorn beetle, squeaky chirping rub |
| `hlas-golias` | hlas druhu | 1,5 | 1 | Goliath beetle, heavy low buzz |
| `hlas-dracek` | hlas druhu | 1,5 | 1 | Baby dragon, cute small roar with a puff of flame |
| `hlas-fenix` | hlas druhu | 1,5 | 1 | Phoenix, beautiful bright bird call with soft fire crackle |
| `hlas-robot` | hlas druhu | 1,5 | 1 | Small robot owl, friendly beeps and a tiny servo whir |
| `hlas-noh` | hlas druhu | 1,5 | 1 | Giant mythical bird, deep echoing eagle cry |
| `hlas-hipogryf` | hlas druhu | 1,5 | 1 | Hippogriff, eagle cry blending into a horse snort |
| `hlas-krtnik` | hlas druhu | 1,5 | 1 | Mole creature, digging in soil and a small snuffle |
| `hlas-naga` | hlas druhu | 1,5 | 1 | Mythical serpent, deep melodic hiss |
| `hlas-salamandra` | hlas druhu | 1,5 | 1 | Fire salamander, soft crackling embers and small chirp |
| `hlas-kokatrice` | hlas druhu | 1,5 | 1 | Rooster-dragon, rough crowing with a hiss |
| `hlas-wyverna` | hlas druhu | 1,5 | 1 | Young wyvern, growl with leathery wing flap |
| `hlas-amfisbaena` | hlas druhu | 1,5 | 1 | Two-headed serpent, two soft hisses, one after another |
| `hlas-ptakopysk` | hlas druhu | 1,5 | 1 | Platypus, soft low growl and water splash |
| `hlas-jezura` | hlas druhu | 1,5 | 1 | Echidna, quiet snuffling and sniffing |

### Dárky, karty a Burza

| soubor | co zní | délka (s) | podob | prompt |
|---|---|---|---|---|
| `darek-rozbal` | rozbalení dárku | 1,5 | 1 | Gift wrapping paper torn open with a ribbon pulled |
| `darek-padak` | dárek na padáku | 2 | 1 | Small parcel with a parachute fluttering down and landing softly on grass |
| `balicek-otevri` | otevření balíčku karet | 1,2 | 1 | Foil trading card pack ripped open, crisp |
| `karta-otoc` | otočení karty | 0,6 | 2 | Single trading card flipped over, quick snap |
| `karta-vzacna` | vzácná karta | 2 | 1 | Bright sparkling reveal with small bells, magical and precious |
| `burza-prodej` | prodej a koupě | 1 | 1 | Few small coins dropped into a leather pouch |
| `pirka` | připsání peříček | 0,8 | 1 | Light feathers swirling up with a tiny soft chime |

### Kvíz a denní hry

| soubor | co zní | délka (s) | podob | prompt |
|---|---|---|---|---|
| `kviz-spravne` | správná odpověď | 0,7 | 1 | Short pleasant wooden marimba, two rising notes, correct answer |
| `kviz-spatne` | špatná odpověď | 0,7 | 1 | Short soft low wooden knock, two falling notes, gentle, not harsh |
| `kviz-uroven` | nová úroveň | 2 | 1 | Cheerful short level up jingle, wooden flute and bells |
| `kviz-odznak` | odznak | 1,4 | 1 | Shiny metal badge reveal, bright clear chime |
| `kviz-rekord` | rekord | 2,5 | 1 | Short proud brass and woodwind fanfare, playful |
| `kviz-serie` | série pokračuje | 1 | 1 | Small flame flaring up with a warm rising tone |
| `den-cisty` | vyčištěný den | 3 | 1 | Celebration with small confetti pops and joyful bells |
| `vahy-zavazi` | Váhy: závaží na misku | 0,7 | 2 | Small brass weight placed on a metal scale pan, clear clink |
| `vahy-misky` | Váhy: naklonění | 1,2 | 1 | Old brass balance scale tilting, soft metallic creak |
| `hadej-karta` | Hádej: odkrytí nápovědy | 0,7 | 1 | Postcard turned over on a table, light paper flick |
| `skladacka` | dílek zapadne | 0,4 | 1 | Wooden puzzle piece snapping into place |
| `boss-prichod` | boss přichází | 2 | 1 | Big friendly monster growl, deep and playful, not scary |
| `boss-zasah` | zásah bosse | 0,8 | 1 | Cartoon monster grunt after a soft hit |
| `boss-porazen` | boss je poražený | 2 | 1 | Big monster falling asleep with a long funny sigh and thud |
| `dobyvani-dobyto` | Dobývání: území získané | 1,5 | 1 | Flag planted in the ground with a short drum roll |
| `dobyvani-hrad` | Dobývání: zásah hradu | 1,2 | 1 | Stone castle wall hit, few bricks falling |

### 96.1 Zkouška osmi zvuků (28. 12. 2026)

- Model `eleven_text_to_sound_v3`, prompty z tabulky výš, délka podle tabulky, `prompt_influence` 0,5, od každého dvě verze (A a B).
  Skutečná cena **32 kreditů za 16 zvuků**, tedy asi 1,6 kreditu za sekundu. Odhad výš (5,5 za sekundu) je proto zhruba trojnásobek,
  celá sada 154 zvuků po dvou pokusech vyjde asi na 850 kreditů.
- Původní soubory jsou v `branding/zvuky/zkouska/` (`<pořadí>-<zvuk>-<a|b>.mp3`). Do hry je upraví `scripts/zvuky-uprav.py`: ořízne ticho,
  převede na mono, srovná hlasitost a uloží mp3 80 kb/s (jeden zvuk 5 až 21 kB).
- Verze B u poraženého tvora byla z ElevenLabs velmi tichá (zesílená o 28 dB), proto je v ní slyšet víc šumu než u ostatních.
- **Výběr uživatele (29. 12. 2026):** začátek tahu B, líznutí B, vyložení B, útok B, zásah A, příchod legendárního tvora B, výhra B.
  U poraženého tvora ani jedna („moc useklym konec“). Šum měl na konci souboru jen o 15 dB méně než uprostřed, takže zněl useknutě.
  Nové čtyři pokusy (16 kreditů, 2,4 s, v promptu „slowly fading out into complete silence, long natural decay“): C a E vítr s peřím
  („Gentle whirl of feathers and dry leaves swept up by a gust and drifting away into the distance, clear whoosh at the start“),
  D a F tiché puf („Soft airy poof as a small creature disappears, followed by two gentle falling notes of a wooden chime“).
  Ve hře je C (bez prvních 0,25 s), na stránce k poslechu C a D. **Ponaučení:** dozvuk si vyžádat v promptu, dát mu aspoň dvojnásobnou délku a u šumů zadat `scripts/zvuky-uprav.py`
  i dozvuk (čtvrtý parametr, 0,4 až 0,7 s).

### 96.2 Zapojení

- `zvuky.js` (nový modul): seznam souborů `FILES` (počet podob, náhradní tón, hlasitost, důležitost, kolísání výšky), stažení skupiny na
  pozadí (`prepare`), rozbalení po prvním klepnutí a přehrání. `sound.js` volání `play('duel-dopad')` nejdřív zkusí soubor, a když ještě
  není nebo se nenačetl, zahraje náhradní tón. Zvuk bez náhradního tónu (`tone: null`) do té doby mlčí.
- Zvuky ze souborů patří k pohybu na ploše, proto se nestaví do fronty tónů. Naráz hrají nejvýš tři a slabší ustoupí důležitějšímu.
- Stahují se s otevřením duelu (`duel-ui.js bind`), jen když jsou zvuky zapnuté. Service worker je ukládá stejně jako obrázky, takže
  přežijí novou verzi a změněný soubor se pozná podle otisku (`obrazky.bin`).
- Kde co zní: `duel-muj-tah` pruh Jsi na tahu, `duel-lizni` líznutí a karta soupeře uprostřed, `duel-dopad` dosednutí na pole,
  `duel-legenda` navíc k dopadu legendárního tvora, `duel-utok` výpad, `duel-zasah` ztráta výdrže, `duel-porazeny` odchod poraženého
  tvora, `duel-vyhra` okno výhry. Odpovědi, vejce, Lest a tikání mají dál tóny ze `sound.js`.
- Další zvuk = řádek ve `FILES`, soubor ve složce `zvuky/` a volání na místě, kde má zaznít. Hlídá `tests/zvuky.test.js`.
