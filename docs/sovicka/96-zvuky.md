## 96. Zvukové efekty z ElevenLabs: plán, cena a zapojení (22. 12. 2026, zkouška osmi zvuků 28. 12. 2026)

Přání uživatele 22. 12. 2026: zvukové efekty z ElevenLabs do hry, až se obnoví kredity. Kredity se obnovily 28. 12. 2026 a vznikla zkouška osmi zvuků duelu (96.1), uživatel z nich 29. 12. 2026 vybral.

### Cena

- Odhad přímo z ElevenLabs (`estimate_only`, model `eleven_text_to_sound_v3`): 5,5 kreditu za sekundu zvuku (1 s = 5,5, 20 s smyčka = 110).
  **Skutečná cena je asi 1,7 kreditu za sekundu** (změřeno 28. a 29. 12. 2026 na 185 zvucích), tabulka níž je proto zhruba trojnásobek.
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

Od 29. 12. 2026 má vlastní hlas každý ze 111 druhů (přání uživatele), délka 2,2 s, jeden pokus. Ke všem kromě hlasů velkých a bájných tvorů
patří na konec promptu „, close-mic“.

| soubor | tvor | prompt |
|---|---|---|
| `hlas-sycek` | Sýček obecný | Little owl, two short sharp rising kiew notes |
| `hlas-pustik` | Puštík obecný | Tawny owl hooting, one long wavering hoo |
| `hlas-palena` | Sova pálená | Barn owl, one soft raspy shriek, gentle and not scary |
| `hlas-kalous` | Kalous ušatý | Long-eared owl, one low soft hoo |
| `hlas-pustovka` | Kalous pustovka | Short-eared owl, short raspy barking call |
| `hlas-vyrecek` | Výreček malý | European scops owl, one clear short whistled note |
| `hlas-kulisek` | Kulíšek nejmenší | Eurasian pygmy owl, thin high whistle repeated twice |
| `hlas-kralici` | Sýček králičí | Burrowing owl, soft two-note coo-cooo |
| `hlas-virginsky` | Výr virginský | Great horned owl, deep rhythmic hoo, hoo-hoo |
| `hlas-brylaty` | Puštík brýlatý | Spectacled owl, fast low hollow knocking pulses |
| `hlas-americky` | Výreček americký | Eastern screech owl, soft descending whinny trill |
| `hlas-sykora` | Sýkora koňadra | Great tit, bright two-note song repeated twice |
| `hlas-kos` | Kos černý | Common blackbird, short melodic flute-like phrase |
| `hlas-vrabec` | Vrabec domácí | House sparrow, three cheerful chirps |
| `hlas-cap` | Čáp bílý | White stork bill clattering, fast wooden rattle |
| `hlas-vlastovka` | Vlaštovka obecná | Barn swallow, quick twittering ending with a tiny rattle |
| `hlas-kachna` | Kachna divoká | Mallard duck, three friendly quacks |
| `hlas-cervenka` | Červenka obecná | European robin, delicate silvery trickling song |
| `hlas-stehlik` | Stehlík obecný | European goldfinch, light tinkling liquid twitter |
| `hlas-sojka` | Sojka obecná | Eurasian jay, short harsh raspy screech |
| `hlas-straka` | Straka obecná | Eurasian magpie, fast chattering rattle |
| `hlas-strakapoud` | Strakapoud velký | Great spotted woodpecker, fast short drum roll on a hollow tree |
| `hlas-holub` | Holub hřivnáč | Wood pigeon, soft deep cooing, three notes |
| `hlas-brhlik` | Brhlík lesní | Eurasian nuthatch, loud clear fluty whistles in quick series |
| `hlas-postolka` | Poštolka obecná | Common kestrel, high fast kee-kee-kee |
| `hlas-havran` | Havran polní | Rook, one hoarse flat caw |
| `hlas-rousny` | Sýc rousný | Boreal owl, quick soft series of low hoots |
| `hlas-belavy` | Puštík bělavý | Ural owl, deep barking three-part hoot |
| `hlas-krahujova` | Sovice krahujová | Northern hawk-owl, fast bubbling trill |
| `hlas-snezna` | Sovice sněžná | Snowy owl, two deep hoarse hoots |
| `hlas-bradaty` | Puštík bradatý | Great grey owl, very deep soft pulsing hoots |
| `hlas-vyr` | Výr velký | Eurasian eagle-owl, powerful deep oo-hu |
| `hlas-blakiston` | Výr Blakistonův | Blakiston's fish owl, very deep booming double hoot |
| `hlas-trpaslici` | Kulíšek trpasličí | Elf owl, high chattering yips like a tiny puppy |
| `hlas-lednacek` | Ledňáček říční | Common kingfisher, sharp thin high whistle |
| `hlas-tukan` | Tukan obrovský | Toco toucan, deep hoarse croak repeated twice |
| `hlas-plamenak` | Plameňák růžový | Flamingo, nasal goose-like honk |
| `hlas-papuchalk` | Papuchalk severní | Atlantic puffin, low funny moaning growl |
| `hlas-kivi` | Kivi jižní | Kiwi bird, shrill rising whistle repeated twice |
| `hlas-pav` | Páv korunkatý | Peacock, loud meow-like cry |
| `hlas-kolibrik` | Kolibřík rubínový | Hummingbird, wing hum with tiny squeaky chirps |
| `hlas-husa` | Husa landeská | Greylag goose, two nasal honks |
| `hlas-labut` | Labuť velká | Mute swan, soft snorting grunt and hiss |
| `hlas-pelikan` | Pelikán bílý | Pelican, low grunt with a beak clap |
| `hlas-kakadu` | Kakadu žlutočečelatý | Cockatoo, short happy screech |
| `hlas-ara` | Ara ararauna | Macaw parrot, raspy friendly squawk |
| `hlas-krkavec` | Krkavec velký | Common raven, deep resonant croak repeated twice |
| `hlas-alkoun` | Alkoun úzkozobý | Common guillemot seabird, guttural rolling growl |
| `hlas-drozd` | Drozd stěhovavý | American robin, cheerful liquid carolling phrase |
| `hlas-cetie` | Cetie jižní | Cetti's warbler, sudden loud explosive song burst |
| `hlas-emu` | Emu hnědý | Emu, deep hollow drumming boom |
| `hlas-tinama` | Tinama větší | Great tinamou, haunting tremulous pure whistle |
| `hlas-sokol` | Sokol stěhovavý | Peregrine falcon, harsh quick kak-kak-kak |
| `hlas-kulik` | Kulík zlatý | European golden plover, one plaintive clear whistle |
| `hlas-vlhovec` | Vlhovec červenokřídlý | Red-winged blackbird, gurgling conk-la-ree with a buzzy trill |
| `hlas-chameleon` | Chameleon pardálí | Chameleon, faint soft hiss |
| `hlas-jesterka` | Ještěrka obecná | Small lizard, tiny quick rustle and a faint squeak |
| `hlas-uzovka` | Užovka stromová | Small snake, soft long hiss |
| `hlas-varan` | Varan krajkový | Monitor lizard, low throaty hiss |
| `hlas-kareta` | Kareta obrovská | Sea turtle surfacing, one deep breath out and a gentle splash |
| `hlas-beruska` | Slunéčko sedmitečné | Ladybug, tiny short wing buzz |
| `hlas-vazka` | Šídlo královské | Dragonfly, fast dry wing flutter passing close |
| `hlas-svetluska` | Světluška větší | Firefly, tiny magical twinkle with a soft buzz |
| `hlas-tarantule` | Sklípkan barevný | Tarantula, light quick tapping of many small legs |
| `hlas-rohac` | Roháč obecný | Stag beetle, deep buzzing flight ending with a landing click |
| `hlas-snek` | Hlemýžď zahradní | Snail, tiny wet slide and a small cute pop |
| `hlas-rumenice` | Ruměnice pospolná | Tiny bug, light quick ticking footsteps |
| `hlas-tesarik` | Tesařík alpský | Longhorn beetle, squeaky chirping rub |
| `hlas-golias` | Goliáš obrovský | Goliath beetle, heavy low wing buzz |
| `hlas-chobotnice` | Chobotnice karibská | Octopus, soft underwater squish and a few bubbles |
| `hlas-konik` | Mořský koník | Seahorse, tiny underwater clicks with small bubbles |
| `hlas-mlok` | Mlok skvrnitý | Fire salamander, small wet high squeak |
| `hlas-strasna` | Pralesnička strašná | Golden poison frog, long soft musical trill |
| `hlas-dvoubarva` | Pralesnička dvoubarevná | Poison dart frog, short bright low trill |
| `hlas-barvirska` | Pralesnička barvířská | Dyeing poison frog, quiet soft low buzzing call |
| `hlas-trojbarva` | Pralesnička trojbarvá | Phantasmal poison frog, high canary-like trilling whistle |
| `hlas-rohatka` | Rohatka Boieova | Horned frog, deep short nasal croak |
| `hlas-koi` | Kapr koi | Koi carp, soft mouth pop at the water surface and a gentle splash |
| `hlas-dracek` | Dráček | Baby dragon, cute small roar with a little puff of flame |
| `hlas-fenix` | Fénix | Phoenix, bright beautiful bird cry with soft fire crackle |
| `hlas-axolotl` | Axolotl mexický | Axolotl, tiny cute water bubbles and a small squeak |
| `hlas-tucnak` | Tučňák císařský | Emperor penguin, rhythmic trumpeting call |
| `hlas-robot` | Robot Šroubek | Small friendly robot owl, happy beeps and a tiny servo whir |
| `hlas-raptor` | Velociraptor | Small cute raptor dinosaur, curious chirping growl |
| `hlas-pterodaktyl` | Pterodaktyl | Young pterosaur, high playful screech |
| `hlas-albatros` | Albatros stěhovavý | Wandering albatross, bill clapping and a braying whinny |
| `hlas-slepice` | Slepice domácí | Hen, content clucking ending with a surprised cackle |
| `hlas-pstros` | Pštros dvouprstý | Ostrich, deep booming three-part hum |
| `hlas-ptakopysk` | Ptakopysk podivný | Platypus, soft low growl and a small water splash |
| `hlas-hyl` | Hýl obecný | Bullfinch, soft low melancholic whistle repeated twice |
| `hlas-zelvicka` | Želvička pro štěstí | Small tortoise, slow puff of breath and a shell scrape |
| `hlas-noh` | Pták Noh | Giant mythical bird, deep echoing eagle cry |
| `hlas-hipogryf` | Hipogryf | Hippogriff, eagle cry blending into a horse snort |
| `hlas-krtnik` | Krtník | Mole creature digging in soil with a small cute snuffle |
| `hlas-naga` | Nága | Mythical serpent, deep melodic hiss |
| `hlas-salamandra` | Ohnivá salamandra | Magical fire salamander, crackling embers and a small chirp |
| `hlas-kokatrice` | Kokatrice | Rooster dragon, rough crowing ending with a hiss |
| `hlas-wyverna` | Wyverna | Young wyvern, growl with one leathery wing flap |
| `hlas-amfisbaena` | Amfisbaena | Two-headed serpent, two soft hisses, one after another |
| `hlas-garuda` | Pták z rodu Garudů | Divine golden eagle, majestic cry with a warm bell shimmer |
| `hlas-aruna` | Aruna, pták úsvitu | Mythical bird of dawn, gentle warm call with a rising glow shimmer |
| `hlas-cikavac` | Cikavac | Small magical long-beaked bird, curious beak clacks and a friendly chirrup |
| `hlas-lochneska` | Lochneská příšera | Gentle lake monster, deep soft moan under water with bubbles |
| `hlas-jednorozec` | Jednorožec | Unicorn, soft gentle whinny with a crystal sparkle |
| `hlas-jezura` | Ježura australská | Echidna, quiet snuffling and sniffing |
| `hlas-yatagarasu` | Yatagarasu | Mythical sun crow, three deep caws with a golden shimmer |
| `hlas-triceratops` | Triceratops | Young triceratops, deep friendly bellow and a snort |
| `hlas-stegosaurus` | Stegosaurus | Stegosaurus, gentle low rumbling grunt |
| `hlas-brachiosaurus` | Brachiosaurus | Huge gentle long-necked dinosaur, long low musical moan |
| `hlas-archaeopteryx` | Archaeopteryx | Small feathered dinosaur bird, raspy croaking chirp |
| `hlas-krevetka` | Krevetka sladkovodní | Freshwater shrimp, tiny fast underwater clicks |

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
  Ve hře bylo nejdřív C (bez prvních 0,25 s), uživatel 29. 12. 2026 vybral D. Teď zní pod odsunutím papírové karty na hromádku
  (oddíl 165). **Ponaučení:** dozvuk si vyžádat v promptu, dát mu aspoň dvojnásobnou délku a u šumů zadat `scripts/zvuky-uprav.py`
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
  tvora, `duel-vyhra` okno výhry. Od 29. 12. 2026 má skutečný zvuk celý duel, seznam, zdroje a výměna zvuků jsou v oddílu 165.
- Další zvuk = řádek ve `FILES`, soubor ve složce `zvuky/` a volání na místě, kde má zaznít. Hlídá `tests/zvuky.test.js`.

### 96.3 Zvuky Hnízda a hlasy tvorů k výběru (29. 12. 2026)

- Flow „Game sounds: nest and creature voices“: 27 zvuků péče, vajec, dárků, karet a Burzy po dvou verzích (54 souborů, délky 1,4, 2,4 a 4 s,
  do promptů přidané „close-mic“ nebo „fading away“) a 111 hlasů po jedné verzi. Celkem 165 zvuků za **632 kreditů**.
- **Hromadné generování:** textový seznam (uzel se seznamem) připojený k uzlu zvuku režimem `each` udělá z každého řádku jeden zvuk.
  Seznam smí mít nejvýš asi 20 řádků, delší (55) fronta odmítne chybou 429. Počet pokusů se u seznamu nebere v úvahu, druhá verze = pustit uzel znovu.
- Úprava stejně jako u duelu (`scripts/zvuky-uprav.py`, hlasitost −17 dB), dozvuk podle konce: dozněný zvuk 0,05 s, polotichý konec 0,25 s, šum do konce 0,5 s.
- Uživatel vybírá na soukromé stránce „Zvuky Hnízda“. U zvuků volí A, B nebo ani jednu, u hlasů označí jen ty, které nesedí. Ty se vygenerují znovu.
- Do hry přijdou až po výběru: nové skupiny `hnizdo-`, `vejce-`, `hlas-`, `darek-` ve `zvuky.js`, hlasy se stahují jen pro tvory, které hráč má
  nebo potká. Hlasy jsou vytvořené umělou inteligencí, hra je proto nesmí vydávat za skutečné nahrávky zvířat.

### 96.4 Skutečné nahrávky zvířat (29. 12. 2026)

- Přání uživatele: místo vymyšlených hlasů skutečné nahrávky z volných databází, které smí být ve hře, co vydělává.
  Skutečnou nahrávku má **65 druhů**. Autor, číslo nahrávky, stránka, licence a úpravy jsou u každého zvuku v `zvuky/zdroje.json`.
- **Zdroje:** iNaturalist přes GBIF 58 (45 CC BY, 13 CC0), Tierstimmenarchiv Berlin 6 (CC BY-SA 3.0 DE), Freesound ze souboru FSD50K 1 (CC0).
  Povolené jsou CC0, volné dílo a CC BY. Licence s NC nebo ND se nepoužívají nikdy.
- **CC BY-SA** mají jen druhy, u kterých nic volnějšího použitelného nebylo: pelikán, sovice sněžná, sovice krahujová, puštík bradatý, emu a pštros.
  Upravený zvuk se musí šířit pod stejnou licencí.
- **Uvedení autorů je povinné:** hra musí mít obrazovku nebo stránku se seznamem ze `zvuky/zdroje.json` dřív, než se zvuky nasadí.
- **Příbuzný druh:** kivi (kivi severní), albatros (Thalassarche cauta), výr Blakistonův (výr velký, níž), pštros (emu, níž),
  pralesnička strašná a dvoubarevná (Phyllobates lugubris, níž), barvířská (Oophaga pumilio, níž), trojbarvá (Ameerega trivittata).
  U plameňáka autor nahrávky neuvedl druh.
- **Zvířata bez hlasu** mají tichý společný zvuk pohybu `pohyb-<skupina>.mp3` ze skutečných nahrávek:

| soubor | zvířata |
|---|---|
| `pohyb-listi` | ještěrka, chameleon, želvička pro štěstí |
| `pohyb-plizeni` | hlemýžď, mlok |
| `pohyb-cupitani` | sklípkan, ruměnice |
| `pohyb-kridla` | světluška, slunéčko |
| `pohyb-vazka` | šídlo |
| `pohyb-brouk` | roháč, goliáš |
| `pohyb-bublinky` | axolotl, chobotnice, mořský koník, krevetka |
| `pohyb-splouch` | kareta, koi, ptakopysk |
| `pohyb-syceni` | užovka, varan |
| `hlas-tesarik` | tesařík alpský, skutečné vrzání druhu |
| `hlas-jezura` | ježura, čenichání ježka v listí |

- **Výběr uživatele z 96.3:** krmení B, koupání A, úklid A, hračka B, dečka A, lék A, lampička A, kýchnutí B, spánek A, křídla B, vyrostl B,
  leštění B, natírání A, rozbalení A, padák A, otočení karty A, vzácná karta A, nákup a prodej A, pírka A. Obě možnosti se střídají (`-1` a `-2`)
  u stavby hnízda, praskliny, vylíhnutí a vylíhnutí super vzácného tvora. Původní soubory jsou v `branding/zvuky/hnizdo/`.
- **Výběr uživatele 29. 12. 2026:** pití B, hlazení C, ťuknutí na vejce B, pterodaktyl A, triceratops B, dráček A, krtník A, amfisbaena A.
- **Výběr uživatele z druhého kola (29. 12. 2026):** husa B (domácí husa, na obrázku je podle uživatele landeská, plemeno nahrávka neuvádí),
  let velkého brouka C, šplouchnutí A, otevření balíčku karet A, hipogryf C (skutečný dravec a kůň). Zdroje jsou v `zvuky/zdroje.json`.
  Nové pokusy v ElevenLabs stály 69 a 3 kredity.
- **Křídla hmyzu, třetí kolo (29. 12. 2026):** dřívější třepotání neznělo jako hmyz. Uživatel vybral šídlo B, světluška A, slunéčko A.
  A (`pohyb-kridla`) je bzukot letící pestřenky. B (`pohyb-vazka`) **není nahrávka vážky**, volná žádná není: jsou to upravená křídla
  sarančete a pestřenka s přidaným rytmem asi 35 mávnutí za sekundu. Obojí z iNaturalistu, 0 kreditů. Výběr je tím úplný.
- Ostatních 17 bájných a pravěkých tvorů má dál hlas z ElevenLabs.

### 96.5 Zvuky Hnízda ve hře (29. 12. 2026)

- **Modul `nest-hlasy.js`:** tabulka hlasů druhů (`HLASY`), společných zvuků pohybu (`POHYB`) a dějů (`DEJE`) s hlasitostí, délkou a dosavadním
  tónem. `zvuky.js` z něj bere soubory, `nest-ui.js` přes něj všechno v Hnízdě hraje (`hlasy`, `sound`). Nový druh = řádek v tabulce,
  soubor ve `zvuky/` a zdroj v `zvuky/zdroje.json` (hlídá `tests/nest-hlasy.test.js`).
- **Stahování:** s otevřením Hnízda základ (péče, karty, dárky, asi 0,4 MB), vejce až s vejcem na obrazovce, hlas jen u tvora, který je vidět.
  Do instalační mezipaměti zvuky nejdou, uloží se při prvním použití jako obrázky. Než je soubor stažený, zazní dosavadní tón.
- **Kde co zní:** krmení, pití, koupání, úklid, hračka, dečka, lampička, uspání, lék, hlazení (šustnutí a hlas), kýchnutí, zamávání křídly,
  stěhování do lesa a zpět, ťuknutí na vejce, praskliny, vylíhnutí a první hlas mláděte, proměna, stavba hnízda i domova, nátěr vejce, leštění
  karty, otevření balíčku, otočení karty, vzácná karta, nákup a prodej v Tržnici, padák a rozbalení dárku, pírka za nález, učení a dárek z lesa.
- **Nehromadí se:** tentýž zvuk zazní znovu, až dozní, jiný hlas nejdřív za 0,8 s. Zvuk nikdy nezdrží animaci a chyba zvuku nic nezastaví.
- **Vypnuté zvuky** v nastavení vypnou i Hnízdo a nic se nestahuje.
- **Vejce neprozradí tvora:** hlas ani jeho stažení se u nevylíhlého vejce nespustí, hlas mláděte se stáhne až při líhnutí.
- **Autoři a licence** jsou na stránce Zdroje a licence (`licence.html#zvuky`) ze `zvuky/zdroje.json`: hlasy zvířat, ostatní nahrávky a zvlášť
  zvuky vytvořené umělou inteligencí. U CC BY-SA je uvedeno, že upravený zvuk má stejnou licenci.
- **Prostředí zážitku** (vítr, déšť, louka, cvrčci, `zazitek-*`): čtyři zvuky z 29. 12. 2026 za 33 kreditů, prompty jsou v oddílu 172.
