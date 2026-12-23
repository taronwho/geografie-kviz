## 99. Hnízdo – osm běžných ptáků: červenka, stehlík, sojka, straka, strakapoud, holub hřivnáč, brhlík a poštolka (č. 4000–4239)

**Stav: vytvořeno, převedeno a zapojeno (22. 12. 2026, schéma 100).** Popis ve hře je v `docs/sovicka/92-novi-bezni-ptaci.md`. Osm skutečných českých ptáků z běžných vajec, které vybral uživatel 22. 12. 2026 (čtyři sovy ze světa jsou v oddílu 98).
U každého druhu je pět fází, u každé fáze čtyři výrazy (zavřené, šťastné, smutné a velké oči), u fází 2 až 5 roztažená křídla a přírodní
vejce, dohromady 240 obrázků v `branding/hnizdo/`. Pootevřené oko (`-mrk`) skládá `scripts/hnizdo-art.py` z těla a zavřených očí.

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K, 1 : 1. ElevenLabs ani Higgsfield se nepoužily.

- Dávky jen podle textu, 40 obrázků po asi 0,017 $ (asi 0,68 $), všech 40 použitelných: vejce `batches/banue6fbiisj0pndaq5tmu506yg4eb3n1fo5`
  (8), fáze 1 až 4 `batches/bhg7gdmibk9y5qqe4n5q0vy9oym80kfwtmhn` (16) a `batches/rhvm510gmp7q4vujrrfe9p9ojr0yl8pzgpan` (16).
- `generate_image`: 213 obrázků po asi 0,034 $ (8 dospělých, 160 výrazů, 32 křídel a 13 oprav), asi 7,24 $.
- **Celkem asi 7,9 $**, tedy asi 1 $ na druh. Skutečnou cenu nástroj nevrací, odhad je podle ceníku Lite.

Předlohy stylu dospělých (maskot a sýkora) i těla pro výrazy a křídla šly přes `raw.githubusercontent.com` s číslem commitu (`b713a535`
a `3e01c780`).

### Mláďata podle skutečnosti

| Druh | Holátko (fáze 1) | Mládě (fáze 2 a 3) | Dospívající (fáze 4) |
| --- | --- | --- | --- |
| Červenka | růžová kůže, tmavé chmýří | hnědé, světle skvrnité, bez oranžové | první oranžové peří na tváři a hrudi |
| Stehlík | růžová kůže, šedé chmýří | hlava bez červené, bílé a černé, žlutý pruh na křídle už má | červená maska se teprve objevuje |
| Sojka | úplně holá | rezavější, temeno bez čárek, první modrá pírka | skoro dospělá, šedomodré oko |
| Straka | úplně holá | matně černá s bílým břichem, krátký ocas | ocas napůl dlouhý, modrý lesk na křídlech |
| Strakapoud | úplně holý | celé temeno červené (mají ho mladí obou pohlaví) | temeno černé s posledními červenými pery |
| Hřivnáč | řídké slámově žluté chmýří, velký zobák | šedomodrý, bez bílé skvrny na krku | na krku se objevuje bledá skvrna |
| Brhlík | růžová kůže, dlouhé šedé chmýří | matnější, pruh přes oko hnědavý | tenčí černý pruh, světlejší bříško |
| Poštolka | bílé chmýří | šedé chmýří a první rezavá pera, pak chomáče chmýří | hnědá hlava a pruhovaný ocas jako samice |

Dospělý strakapoud a poštolka jsou samečci (červená skvrna v týle, šedomodrá hlava). Ostatní druhy mají samce a samici skoro stejné.

### Co se povedlo a co ne

- **Těla z dávky** seděla všech 32 bez opakování, díky tomu, že každý prompt popisuje i dospělého.
- **Výrazy** od Lite mění drobně i zbytek obrázku (peří, zobák, pozice o pár bodů). Všech 160 výrazů se proto po stažení omezilo skriptem jen na
  oblast oka, jinde je přesně tělo, takže při mrkání nic neposkočí.
- **Zavřené a šťastné oči** měly často kolem oka kotouč, víčko nebo kroužek. Skript místo nich doplnil čisté peří z okolí a nakreslil jednu
  čáru, u tmavých hlav (straka, strakapoud, brhlík přes černý pruh, dospělý stehlík na černé uzdičce) světlou, jinde vínovou.
- **Sojka 2 a 3** měla u kořene zobáku krémový chomáček v barvě okraje samolepky, ve všech vrstvách se přebarvil do hnědé.
- **Křídla**: odstraněné pohybové čárky (sojka 4) a zbytky mimo samolepku (stehlík 5, sojka 3), u brhlíka 4 se vzdálené křídlo přisunulo k tělu.
- **Mezery mezi nohama** úplně uzavřené obrysem (prsty zadní nohy se dotýkají přední) neměly průhlednou díru a v masce scény by zůstaly
  krémové. U 14 těl je proto bod uvnitř mezery v tabulce `CREAM_POCKETS` v `scripts/hnizdo-art.py` a maska mezeru vyřízne u těla i u křídel.
  Dvě vlasové čárky (straka 1, brhlík 2) se zatáhly barvou obrysu, tmavá čárka v mezeře poštolky 2 krémovou.
- **Chomáče poštolky 3**: mezi špičkami prachového peří je obrys přerušený a bílá hruď má barvu krémového okraje, takže maska scény protekla
  dovnitř a hruď vyřízla. Tabulka `OUTLINE_SEALS` obrys pro masku na pěti místech dotáhne úsečkou, kresba se nemění.
- **Křídla holuba 4**: nad kořenem ocasu zůstal proužek složeného křídla z těla, doplnil se mnohoúhelník ve `WING_FORCE`.
- **Křídla strakapouda**: ve fázi 2 má černý pruh od zobáku k rameni barvu pozadí, zůstala z něj díra a maska přes ni vyřízla bílé břicho
  i tvář (`HEAD_HOLE_MAX`). Ve fázi 5 dotahuje obrys u špičky vzdáleného křídla `OUTLINE_SEALS` se jménem `-kridla` (platí jen pro křídla).
- **Zubatý okraj křídel** dospělé straky a strakapouda: obrys je skoro černý, ne vínový, takže ho maska brala jen místy. Obě těla jsou
  v `DARK_OUTLINE`, kde je obrysem každá tmavá linka.
- **Dvě krémové kapsy** u stehlíka 1 (mezi nohama) a nohy dospělé červenky, které barva obarvila domodra, se dočistily body v `CREAM_POCKETS`
  a oblastí `cut`.
- **Kroužek v zavřených očích** (sojka 3 a 4, holub 3, strakapoud 2): zornice v barvě pozadí se vyplnila, ale její měkký okraj zůstal
  poloprůhledný a zavřenýma očima jím prosvítalo oko těla. `owl_cutout` teď dorovná i okraj.

### Převod a usazení

- `scripts/hnizdo-art.py`: všech osm druhů je v `SCENE_CREAM_FLOOD` (mezery u nohou a pod ocasem), `WINK_MAIN_EYE` (jedno viditelné oko)
  a `HEAD_HOLE_FILL`. Tvorové s ocasem níž než nohy stojí na nožkách (`FEET_BOTTOM`), ocas přesahuje přes okraj hnízda.
- `python3 scripts/hnizdo-art.py hnizdo-cervenka-1 … hnizdo-postolka-5 vejce-prirodni-cervenka … vejce-prirodni-postolka`, pak
  `python3 scripts/vejce-obrys.py` (obrysy pro praskliny v `nest-lihnuti-ui.js`) a `python3 scripts/hnizdo-barvy.py cervenka … postolka`.

- `WebPEncode` s metodou 6 u některých masek a barev trvala až minuty, `hnizdo-art.py` i `hnizdo-barvy.py` proto ukládají metodou 4
  (soubory jsou větší o 1 až 2 %, vzhled stejný). Dřívější soubory se kvůli tomu nepřegenerovaly.
- **Přírodní vejce:** krémový okraj samolepky měl ve zdrojích 22 až 27 px a scéna po něm nechávala kolem obrysu světlý proužek. Okraj
  zdrojů je zúžený na 16 px stejně jako u ostatních přírodních vajec (oddíl 105, pravidlo nejvýš 20 px) a proužek zmizel.
- **Nátěr vajec:** po `vejce-obrys.py` se pouští `python3 scripts/vejce-nater.py cervenka stehlik sojka straka strakapoud holub brhlik postolka`
  (masky `-skorapka`, `-podklad` a tabulka `nest-nater.js`), takže barva i vzor sedí na tvar vejce druhu (oddíl 82).
  Šest vajec se skvrnami až u obrysu (`EVEN_RIM` ve `vejce-nater.py`: všechna kromě strakapouda a hřivnáče) drží kraj masky podle obvyklé
  tloušťky obrysu v okolí, jinak by nabarvené vejce brhlíka a poštolky mělo v místě skvrny vykousnutý kraj.
- **Usazení** změřené na snímcích (`sink`, `dx` v `SPECIES`): strakapoud ve fázi 4 o 4 % níž, stehlík ve fázi 3 o 4 % a dospělá straka
  o 7 % doleva (dlouhý ocas ji jinak odtáhne z hnízda). Ostatní sedí bez úprav.
- **Velikost:** `icons/hnizdo` +3,4 MiB (celkem asi 58,3 MiB, strop 59), `icons/hnizdo/barvy` +23,8 MiB (2 800 souborů, 350 na druh,
  celkem asi 178,4 MiB, strop od 23. 12. 2026 200, oddíl [83](83-prebarveni.md)). Hráč stahuje jen barvu svého tvora.

### Přebarvení

Pohádkové barvy jako ostatní běžní ptáci (`paint`: 10 běžných, 2 vzácné, Zlatá a Měsíční). Mláďata mají jen nádech, holátka zůstávají přirozená.
Zobák, nohy, oči, bílé peří a vínový obrys se nepřebarvují u žádného druhu. Pravidla jsou v `SPECIES` v `scripts/hnizdo-barvy.py`:

| Druh | Pravidlo | Co se přebarví | Co zůstane |
| --- | --- | --- | --- |
| Červenka | `owl` | olivová záda a oranžová hruď | šedomodrý lem hrudi dospělé (`zone`, `edge`), bílé bříško (`white`), zobák a oko (`cut`, `eyes`) |
| Stehlík | `hue` (odstín 38 až 100) | pískově hnědá záda a hruď | červená maska, černá, bílá a žlutý pruh na křídle (`keep`) |
| Sojka | `hue` (odstín 345 až 80) | růžovohnědé tělo | modré pole na křídle, černý vous, bílé hrdlo a čárky na temeni |
| Straka | `dark` s `gloss` | celé černé peří i s modrým leskem křídel a zeleným ocasem | bílé rameno a břicho, oko (`eyes`), tmavý zobák a nohy (`cut`) |
| Strakapoud | `dark` | černé peří | bílé skvrny, červené temeno, týl a podocasí |
| Hřivnáč | `dark` na modrošedé | hlava, záda a křídla | vínová hruď, šedé břicho, bílá skvrna na krku a pruh v křídle, tmavé letky |
| Brhlík | `dark` na modrošedé | záda, křídla a temeno | černý pruh přes oko, oranžové bříško, bílé tváře |
| Poštolka | `hue` (odstín 20 až 100) | rezavá záda a pískové břicho | šedomodrá hlava a ocas samečka, černé skvrny a letky, žlutý kroužek oka |

Pro ně přibyly klíče `eyes` (kruh oka po fázích, i u tmavých ptáků), `cap` (strop sytosti), `gloss` (barevný lesk černého peří) a hodnoty
po fázích u `lfloor`, `soft` a `line`, u straky navíc `lids` (čisté peří kolem zavřených a šťastných očí s jednou čárou), popis je v `docs/obrazky/83-prebarveni.md`.
Mládě poštolky ve fázi 2 má skoro bílé chmýří a barva se na něm sotva pozná, od fáze 3 už ano.

Plochy se sytostí těsně u prahu `cmin` vycházely v barvách kostičkované (komprese WebP střídá body nad prahem a pod ním). Práh je proto po
fázích: sojka 4 má 0,012 (světlé temeno se přebarví celé), stehlík 4 a 5 má 0,045 a 0,032 (šedý krk a stín bílého bříška zůstanou bez barvy).
Strakapoud 5 má na špičce složeného křídla mnohoúhelník `full`: vínové čárky mezi bílými skvrnami dělaly ve světlých barvách tmavé šmouhy.
Klíč `full` teď platí i u pravidla `dark`, jen mimo vrstvu `-kridla`.

Kontrola hlav ve zvětšení 2× (23. 12. 2026, všechny vrstvy ve Slunečné, Ledové nebo Měsíční a Rubínové) opravila v barvách:

- **straka 5:** černý ostrůvek mezi okem a zobákem. Tmavá uzdička se přebarví s hlavou (`uzdicka`), chráněný je jen zobák s linkou, oko a nohy,
- **straka 2 až 4:** duhovky a odlesky oka zůstávají původní (`eyes`, `balls`), zobák má mnohoúhelník těsně po lince a straka 3 nemá nad smutným
  víčkem šmouhu,
- **strakapoud 3 a 4:** tmavý stín pod kořenem zobáku na začátku vousu,
- **stehlík 4:** žlutá linka kolem červené masky a nad velkým okem (celá hlava je v `cut`, nic se na ní nebarví),
- **sojka 4 a 5:** žluté tečky na zobáku a hrdle, oranžový lem čar kolem oka v Měsíční,
- **hřivnáč 5:** levandulový lem kolem temene, oka a zobáku (`gloss` s obdélníkem, `edge`),
- **poštolka 5:** žlutá linka kolem světlé tváře (`edge`), **poštolka 3 až 5 a červenka 4:** hnědá duhovka smutného oka zůstává hnědá,
- **červenka 5:** šedomodrý lem hrudi vycházel ve Slunečné tyrkysový a v Rubínové olivový, teď zůstává původní ve všech barvách i vrstvách
  (`zone` přebarví jen odstíny mimo 150 až 300, `edge` hlídá přechod). Bílé bříško i se stínem drží `white`: v Čokoládové bývalo šedé,
  v Rubínové růžové. Měsíční má `white` prázdné (`byc`), jinak by celé tělo zesvětlalo. Mláďata lem nemají, ve fázích 2 až 4 se nic nezměnilo.

Stehlík 2, 3 a 5, sojka 2 a 3, holub 2 až 4, strakapoud 2 a 5, poštolka 2, červenka 2 a 3 a všechny fáze brhlíka byly v pořádku a nezměnily se.

### Známé drobnosti

Oči jsou od 23. 12. 2026 opravené z vlastních vrstev bez nových obrázků (`scripts/hnizdo-vyrazy.py`, `PTACI` a `_P`, oddíl
[103](103-vyrazy-opravy.md)): straka 2 až 5 bez zbytků otevřeného oka (víčko dospělé straky má barvu tmavé uzdičky, v barvách se přebarví s hlavou), poštolka 4 má u zavřených
a šťastných očí pruh peří nad okem a tmavý vous místo jednolité plochy, poštolka 5 u šťastných očí ostrý kraj světlé tváře, sojka 2 nemá nad
okem modrý pruh z okolí otevřeného oka, sojka 4 světlý oblouček a stejný stín zmizel i u stehlíka 1, sojky 1 a holuba 3. Stehlík 2 a 3, červenka 3 a strakapoud 4 mají pod víčkem kůži z čistšího
z obou zdrojů. Dospělému strakapoudovi při zavřených očích neustupuje černá čepička, poštolka 3 nemá na víčku čárky, sojka 4 šmouhu u zobáku
a brhlíkovi 3 nemizí bílý chomáček u zobáku. Všech 40 těl hlídá kontrola výrazů se stejnými mezemi jako ostatní tvory, místa s odůvodněnou
výjimkou jsou ve `VYJIMKY`.

Zbývají maličkosti vidět jen ve zvětšení 2×: strakapoud 3 má v zavřených očích tenký zbytek obočí, holub 3 čtyři nažloutlé proužky na temeni.
U křídel je strakapoud 5 se vzdáleným křídlem úzkým až k noze, poštolka 3 má hruď bez skvrn, stehlík 5 konec ocasu bez bílých teček a straka 2
tmavou skvrnu na rameni. V barvách zůstává mladému strakapoudovi temeno tmavé a brhlíkovi 5 spodní letky šedé.

### Přírodní vejce: údaje pro atlas

Rozměry, snůšky a doba sezení jsou z BTO BirdFacts (obvyklé hodnoty), vzhled z Wikipedie a stránek jednotlivých druhů níž. Řádky jsou v tabulce
`REAL_EGGS` v `nest-realvejce.js`.

```js
cervenka: { z: 'S', g: 'B', d: 'asi 2 cm', n: '4 až 5 vajec', i: 'asi 14 dní', t: 'Krémově bílé, hustě poprášené jemnými rezavými tečkami.' },
stehlik: { z: 'S', g: 'B', d: 'asi 1,7 cm', n: 'asi 5 vajec', i: 'asi 13 dní', t: 'Bělavé se sotva modrým nádechem a pár červenohnědými tečkami u tupého konce.' },
sojka: { z: 'M', g: 'C', d: 'asi 3,1 cm', n: '4 až 5 vajec', i: 'asi 18 dní', t: 'Bledě zelené až olivové, celé jemně hnědě tečkované.' },
strakapoud: { z: 'S', g: 'A1', d: 'asi 2,6 cm', n: '4 až 6 vajec', i: 'asi 15 dní', t: 'Čistě bílé a lesklé jako porcelán, leží v dutině stromu.' },
straka: { z: 'M', g: 'C', d: 'asi 3,4 cm', n: '5 až 6 vajec', i: 'asi 20 dní', t: 'Bledě modrozelené s hustými olivově hnědými skvrnami.' },
holub: { z: 'M', g: 'A2', d: 'asi 4,1 cm', n: '2 vejce', i: 'asi 17 dní', t: 'Bílé a hladké, na obou koncích podobně zakulacené.' },
brhlik: { z: 'S', g: 'B', d: 'asi 2 cm', n: '6 až 8 vajec', i: 'asi 16 dní', t: 'Bílé s rezavými skvrnkami. Leží na podložce ze šupinek kůry.' },
postolka: { z: 'M', g: 'B', d: 'asi 3,9 cm', n: '4 až 5 vajec', i: 'asi 28 dní', t: 'Žlutavě bílé, skoro celé překryté červenohnědými skvrnami.' }
```

### Zapojení do hry

Druhy, texty, talenty, hosté domovů a karty Karetního duelu popisuje `docs/sovicka/92-novi-bezni-ptaci.md`, zdrojem pravdy jsou tabulky
v `nest.js`, `nest-realvejce.js`, `nest-domovy.js` a `duel-katalog.js`.

**Zdroje:** BTO BirdFacts ([červenka](https://www.bto.org/understanding-birds/birdfacts/robin), [stehlík](https://www.bto.org/understanding-birds/birdfacts/goldfinch),
[sojka](https://www.bto.org/understanding-birds/birdfacts/jay), [straka](https://www.bto.org/understanding-birds/birdfacts/magpie),
[strakapoud](https://www.bto.org/understanding-birds/birdfacts/great-spotted-woodpecker), [hřivnáč](https://www.bto.org/understanding-birds/birdfacts/woodpigeon),
[brhlík](https://www.bto.org/understanding-birds/birdfacts/nuthatch), [poštolka](https://www.bto.org/understanding-birds/birdfacts/kestrel)),
Wikipedie ([červenka](https://en.wikipedia.org/wiki/European_robin), [stehlík](https://en.wikipedia.org/wiki/European_goldfinch), [sojka](https://en.wikipedia.org/wiki/Eurasian_jay),
[straka](https://en.wikipedia.org/wiki/Eurasian_magpie), [strakapoud](https://en.wikipedia.org/wiki/Great_spotted_woodpecker), [hřivnáč](https://en.wikipedia.org/wiki/Common_wood_pigeon),
[brhlík](https://en.wikipedia.org/wiki/Eurasian_nuthatch), [poštolka](https://en.wikipedia.org/wiki/Common_kestrel)),
červenka zpívá celý rok ([BTO](https://www.bto.org/volunteer-surveys/gbw/gardens-wildlife/garden-birds/a-z-garden-birds/robin), [RSPB](https://rspb.org.uk/birds-and-wildlife/robin)),
sojka a žaludy ([Journal of Ornithology](https://link.springer.com/article/10.1007/s10336-021-01892-y)),
straka v zrcadle ([Prior, Schwarz a Güntürkün 2008](https://journals.plos.org/plosbiology/article/info:doi/10.1371/journal.pbio.0060202)) a lesklé věci
([Univerzita v Exeteru 2014](https://news-archive.exeter.ac.uk/2014/august/title_406690_en.html)), holubí mléko ([Stanford](https://web.stanford.edu/group/stanfordbirds/text/essays/Bird_Milk.html))
a pití nasáváním ([WSU](https://askdruniverse.wsu.edu/2026/06/25/how-do-birds-drink/)), třepotání poštolky ([RSPB](https://rspb.org.uk/birds-and-wildlife/kestrel)),
červené temeno mladých strakapoudů ([Woodland Trust](https://www.woodlandtrust.org.uk/blog/2021/09/british-woodpecker-id/)). Tvrzení, že poštolka vidí stopy hrabošů
v ultrafialovém světle, se do hry nedává, novější práce ho zpochybňuje ([Lind 2014](https://link.springer.com/10.1186/1742-9994-11-48)). Žluté chmýří holátek hřivnáče
je nakreslené podle obecného popisu holubích mláďat, zdroj přímo k hřivnáči se nenašel.

### Prompty: společné šablony

**Dospělý (fáze 5)**, `generate_image`, předlohy `branding/sova-original.jpg` a `branding/hnizdo/hnizdo-sykora-5.png`:

```text
Cartoon sticker illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The first attached image (an owl mascot) and the second attached image (a great tit from the same sticker set) are ONLY style references: match their line thickness, shading, sticker border and cute cartoon proportions, and the three-quarter view of the great tit with the beak pointing to the right. Do NOT copy either character: do NOT draw an owl or a great tit, no monocle, no chain, no robe, no cap, no clothes, no accessories – this is a cute real <DRUH>, drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, the wings folded at its sides, the tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, one big round eye clearly visible, beak closed, calm content expression. No ground, no branch, no nest, no props, no shadow. Creature: <POPIS> Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1.
```

**Těla fází 1 až 4**, dávka jen podle textu (`<DRUH>`, `<DOSPĚLÝ>` a `<FÁZE>` jsou u druhů níž):

```text
Cartoon sticker illustration for a children's game: thick dark maroon outline, flat bold colors with simple cel shading, cute cartoon proportions with a big friendly round eye, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. No clothes, no accessories. Pose: a cute <DRUH> sitting upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, one big round eye clearly visible, the wings folded at its sides, the tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, beak closed, calm content expression. No ground, no branch, no nest, no props, no shadow. The adult of this species has <DOSPĚLÝ>. This image shows a young bird: <ÚVOD FÁZE><FÁZE><KONEC>
```

Úvody fází:

- Fáze 1: `Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and a huge round dark eye with a white shine,`
- Fáze 2: `Growth stage 2 of 5 – small baby: a round chubby body, a big head and a big dark eye with a white shine, still very young but clearly a little older than a newly hatched baby (a slightly longer body and a very short tail),`
- Fáze 3: `Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head, a huge eye, a short tail, endearingly clumsy,`
- Fáze 4: `Growth stage 4 of 5 – gangly teenager: slimmer than a youngster, a bit awkward, almost the full adult look and markings but duller:`
- Konec (jen fáze 1 a 2): `Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby wing buds pressed flat against the sides of the body and two tiny bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly.`

**Přírodní vejce**, dávka jen podle textu:

```text
Cartoon sticker illustration of a single real egg, drawn as a detailed natural-history illustration, not a photo: thick dark maroon outline, a thin cream-colored sticker border around the whole egg, soft realistic shading with one gentle highlight and fine true-to-life shell texture. Single centered egg on a plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: <VEJCE> Draw only the egg, true to the real egg of this species in color, markings, gloss and shape. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height; whatever its real size, draw it large: its height is about 72 % of the image and its width follows the true proportions of this egg. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it. The cream sticker border follows the egg outline all around, also at the bottom, with no flat base, no stand and no ground ellipse under the egg. No nest, no straw, no feathers, no bird, no chick, no cracks, no shadow, and nothing around the egg: no glow, no sparkles (the game adds its own shimmer). Square image 1:1.
```

**Výrazy**, `generate_image`, předloha jen tělo téže fáze. `<PTÁK>` je anglický název (`baby bird`, `young magpie`, `Eurasian magpie`), `<OKOLÍ>` barva peří kolem oka, `<ČÁRA>` `dark maroon`, u tmavého peří (straka 2 až 5, brhlík 2 až 5) `light warm grey`:

```text
Edit the attached <PTÁK> image. Keep absolutely everything identical (bird, pose, size, position, colors, beak, outline, sticker border, plain dark grey background #2d3034) and change ONLY the eye: <VÝRAZ> Do not move, resize, crop or redraw anything else. No text. Square 1:1, same framing.
```

- `zavrene`: `it is peacefully closed. The whole open eye with its ring is gone, covered by the same plain <OKOLÍ> as around it, with one gentle downward-curved <ČÁRA> line exactly where the eye was, drawn directly on the feathers: no circle, no disc, no socket, no ring, no patch.`
- `stastne`: `it is happily squeezed shut. The whole open eye with its ring is gone, covered by the same plain <OKOLÍ> as around it, with one upward-curved <ČÁRA> arc like a happy ^ exactly where the eye was, drawn directly on the feathers: no circle, no disc, no socket, no ring, no patch.`
- `smutne`: `it stays open but looks sad: a smooth upper eyelid in the color of the surrounding <OKOLÍ> droops halfway down over the eye, lower towards the back corner, the pupil looks slightly down, a small white shine stays in the eye, no tears, no eyebrow.`
- `velke`: `it is opened extra wide and round, a little larger than before, with a very large dark pupil, the same thin iris rim and two big round white highlights INSIDE the pupil only, an eager hopeful look, no stars on the feathers.`

**Křídla** (fáze 2 až 5), `generate_image`, předloha jen tělo téže fáze:

```text
Edit the attached <PTÁK> image: the bird flaps, change ONLY the wings. ERASE the whole folded wing from the front of the body – the side of the body there becomes plain body feathers in the same color as the breast and belly. The near wing is raised up and opened to the left, attached at the shoulder, <KŘÍDLO>. The far wing just peeks out on the right behind the chest. Exactly two wings in total, no third wing on the body, no motion lines. Keep the head, eye, beak, chest, belly, legs, feet, tail, size, position, thick dark outline, thin cream sticker border and plain dark grey background #2d3034 exactly identical. No text. Square 1:1, same framing.
```

U první čtveřice (červenka, stehlík, sojka, strakapoud) měly prompty výrazů stejný obsah v trochu jiném slovosledu (`the eye is peacefully closed. The whole open eye (pupil, rim, highlight, outline) is gone, covered by the same plain <OKOLÍ>`) a křídla tuto první verzi, po které na boku občas zůstalo složené křídlo:

```text
Edit the attached <PTÁK> image. Keep the same bird, pose, size, position, head, face, eye, beak, orange breast, belly, legs, feet, tail, colors, outline, sticker border and plain dark grey background #2d3034 exactly identical, and change ONLY the wings: the bird flaps in the middle of a quick happy shake. The near wing is lifted up and opened to the left, so NO folded wing remains on the body: where the folded wing was, there is only the plain olive-brown and white side of the body. The far wing just peeks out on the right behind the chest. The bird has exactly two wings in total, both attached at the shoulders, <KŘÍDLO>. The thick dark outline and the thin cream sticker border follow the new wing outline. The head, face, eye, chest, legs, feet and tail stay exactly in place, pixel for pixel. No text. Square image 1:1, the same framing as the attached image.
```

### Červenka obecná (*Erithacus rubecula*, č. 4000–4029)

| Č. | Soubor v `branding/hnizdo/` |
| --- | --- |
| 4000 | `hnizdo-cervenka-5.png` dospělý |
| 4001–4005 | `hnizdo-cervenka-5-zavrene`, `-stastne`, `-smutne`, `-velke`, `-kridla` |
| 4006–4010 | `hnizdo-cervenka-1` a jeho čtyři výrazy |
| 4011–4016 | `hnizdo-cervenka-2`, čtyři výrazy a křídla |
| 4017–4022 | `hnizdo-cervenka-3`, čtyři výrazy a křídla |
| 4023–4028 | `hnizdo-cervenka-4`, čtyři výrazy a křídla |
| 4029 | `vejce-prirodni-cervenka.png` |

- **`<DRUH>`:** `European Robin (Erithacus rubecula)`
- **Dospělý `<POPIS>`:** `a European Robin: a round plump little body, a bright orange-red face, throat and breast with a soft blue-grey edge between the orange and the brown, a warm olive-brown crown, back, wings and tail, a clean white belly, a thin short dark brown beak, a big shiny very dark brown eye with a white shine, thin pinkish-brown legs.`
- **Mladší fáze `<DOSPĚLÝ>`:** `a round little body, a bright orange-red face, throat and breast with a blue-grey edge, an olive-brown crown, back, wings and tail, a white belly, a thin short dark brown beak, a dark brown eye and thin pinkish-brown legs`
- **Fáze 1:** `naked pinkish-orange skin with a few sparse tufts of dark grey-brown down on the head and back, a short stubby beak with a pale yellow edge.`
- **Fáze 2:** `the first olive-brown feathers growing in over pinkish skin and grey-brown down, tiny buff spots on the first feathers, no orange breast yet, a short pale beak with yellow edges.`
- **Fáze 3:** `fluffy speckled juvenile plumage: warm brown all over with many golden-buff spots on the head, back and breast and dark scaly edges, NO orange and NO red anywhere yet, a pale buff belly, a short brown beak with a yellow corner, thin pinkish-brown legs.`
- **Fáze 4:** `an olive-brown crown, back, wings and tail with a few last golden-buff spots, the first orange-red feathers breaking through as uneven patches on the face, throat and breast among brown speckles, a whitish belly, a curious, slightly unsure look.`
- **Vejce:** `the egg of a European Robin (Erithacus rubecula): a small oval egg, whitish to pale cream-pink shell covered all over with fine soft reddish-rusty speckles and freckles that almost blend together, a little denser around the broad end.`
- **Křídlo:** `with the same olive-brown spotted feathers`, `with the same brown spotted feathers`, `with the same warm brown feathers`, `with the same olive-brown feathers`

### Stehlík obecný (*Carduelis carduelis*, č. 4030–4059)

| Č. | Soubor v `branding/hnizdo/` |
| --- | --- |
| 4030 | `hnizdo-stehlik-5.png` dospělý |
| 4031–4035 | `hnizdo-stehlik-5-zavrene`, `-stastne`, `-smutne`, `-velke`, `-kridla` |
| 4036–4040 | `hnizdo-stehlik-1` a jeho čtyři výrazy |
| 4041–4046 | `hnizdo-stehlik-2`, čtyři výrazy a křídla |
| 4047–4052 | `hnizdo-stehlik-3`, čtyři výrazy a křídla |
| 4053–4058 | `hnizdo-stehlik-4`, čtyři výrazy a křídla |
| 4059 | `vejce-prirodni-stehlik.png` |

- **`<DRUH>`:** `European Goldfinch (Carduelis carduelis)`
- **Dospělý `<POPIS>`:** `a European Goldfinch: a bright crimson-red face mask around the beak reaching just behind the eye, white cheeks behind the red mask, a black crown with a black band running down behind the white cheek, a warm sandy-brown back, sandy-brown patches on the sides of a white breast and belly, black folded wings with one broad bright golden-yellow band and a few small white spots on the feather tips, a black tail with white spots at the tip, a long sharp conical ivory-pink beak, a big dark brown eye with a white shine, thin pinkish-brown legs. The yellow wing band is large and clearly visible.`
- **Mladší fáze `<DOSPĚLÝ>`:** `a bright crimson-red face mask around the beak, white cheeks, a black crown and black band behind the cheek, a warm sandy-brown back, a white belly with sandy-brown breast patches, black wings with one broad bright golden-yellow band and small white spots, a black tail with white spots, a long conical ivory-pink beak, a dark brown eye and pinkish-brown legs`
- **Fáze 1:** `naked pink skin with a few pale grey down tufts on the head and back, a short stubby pointed pale beak with a yellowish edge.`
- **Fáze 2:** `the first sandy-grey feathers growing in over pink skin and pale grey down, short dark wing buds with the very first thin yellow stripe, a plain sandy-grey head without any red, a short pointed pale pink beak with yellowish edges.`
- **Fáze 3:** `fluffy plain juvenile plumage: a plain greyish-buff head with fine soft streaks and NO red, NO black and NO white mask on the head, a buff-brown back with soft streaks, a pale buff belly, but already short black wings with a bright golden-yellow band, a short pointed pinkish-grey beak.`
- **Fáze 4:** `black wings with a bright golden-yellow band and small white spots, a sandy-brown back, a whitish belly, the head still mostly greyish-buff with the first crimson-red feathers breaking through around the beak and the first black feathers on the crown, pale cheeks, a pointed pinkish beak, a curious, slightly unsure look.`
- **Vejce:** `the egg of a European Goldfinch (Carduelis carduelis): a small slender oval egg, very pale bluish-white smooth shell with only a few fine reddish-brown and lilac-grey dots and one or two short thin streaks, gathered in a loose ring around the broad end, the rest almost clean.`
- **Křídlo:** `black wing feathers with the same golden-yellow band`, `black wing feathers with the same broad golden-yellow band`

### Sojka obecná (*Garrulus glandarius*, č. 4060–4089)

| Č. | Soubor v `branding/hnizdo/` |
| --- | --- |
| 4060 | `hnizdo-sojka-5.png` dospělý |
| 4061–4065 | `hnizdo-sojka-5-zavrene`, `-stastne`, `-smutne`, `-velke`, `-kridla` |
| 4066–4070 | `hnizdo-sojka-1` a jeho čtyři výrazy |
| 4071–4076 | `hnizdo-sojka-2`, čtyři výrazy a křídla |
| 4077–4082 | `hnizdo-sojka-3`, čtyři výrazy a křídla |
| 4083–4088 | `hnizdo-sojka-4`, čtyři výrazy a křídla |
| 4089 | `vejce-prirodni-sojka.png` |

- **`<DRUH>`:** `Eurasian Jay (Garrulus glandarius)`
- **Dospělý `<POPIS>`:** `a Eurasian Jay: a soft pinkish-brown body, a pale crown with short black streaks that can be raised as a small crest, a white throat, one bold black moustache stripe running down from the base of the beak, black flight feathers with one white patch, and on the front edge of the folded wing a large bright sky-blue patch of small feathers with fine black and white bars, a black tail, a sturdy dark grey beak, a pale blue eye with a black pupil and a white shine, pinkish-brown legs. The bright blue wing patch is large and clearly visible.`
- **Mladší fáze `<DOSPĚLÝ>`:** `a soft pinkish-brown body, a pale crown with short black streaks, a white throat, one bold black moustache stripe from the base of the beak, black flight feathers with one white patch, a large bright sky-blue wing patch with fine black bars, a black tail, a sturdy dark grey beak, a pale blue eye and pinkish-brown legs`
- **Fáze 1:** `completely naked warm pink skin without any down, a wide short stubby pinkish-grey beak with a pale yellow edge.`
- **Fáze 2:** `the first pinkish-brown feathers growing in over pink skin, tiny dark wing feathers with the very first few small bright blue feathers, a short sturdy grey beak with pale edges, a greyish-blue eye.`
- **Fáze 3:** `fluffy reddish-brown plumage, a plain reddish-brown crown without streaks, a whitish throat, a short faint black moustache stripe, short black wings with a small bright sky-blue patch with fine black bars, a short black tail, a short grey beak with a pale corner, a greyish-blue eye.`
- **Fáze 4:** `a pinkish-brown body, a pale crown with only a few thin dark streaks, a white throat, a thin black moustache stripe, black wings with a white patch and a bright sky-blue patch with fine black bars, a black tail, a dark grey beak, a pale greyish-blue eye, a curious, slightly unsure look.`
- **Vejce:** `the egg of a Eurasian Jay (Garrulus glandarius): an oval egg, pale sage-green to olive-green shell densely covered all over with very fine olive-brown speckles, slightly darker around the broad end, with one or two hair-thin black lines near the broad end.`
- **Křídlo:** `with the same feather colors including the small sky-blue patch barred with black`, `with the same feather colors including the sky-blue patch barred with black and white and dark flight feathers`, `with the same feather colors including the sky-blue patch barred with black and white, a white patch and black flight feathers`

### Strakapoud velký (*Dendrocopos major*, č. 4090–4119)

| Č. | Soubor v `branding/hnizdo/` |
| --- | --- |
| 4090 | `hnizdo-strakapoud-5.png` dospělý |
| 4091–4095 | `hnizdo-strakapoud-5-zavrene`, `-stastne`, `-smutne`, `-velke`, `-kridla` |
| 4096–4100 | `hnizdo-strakapoud-1` a jeho čtyři výrazy |
| 4101–4106 | `hnizdo-strakapoud-2`, čtyři výrazy a křídla |
| 4107–4112 | `hnizdo-strakapoud-3`, čtyři výrazy a křídla |
| 4113–4118 | `hnizdo-strakapoud-4`, čtyři výrazy a křídla |
| 4119 | `vejce-prirodni-strakapoud.png` |

- **`<DRUH>`:** `male Great Spotted Woodpecker (Dendrocopos major)`
- **Dospělý `<POPIS>`:** `a male Great Spotted Woodpecker: a black crown, a bright crimson-red patch on the back of the head, big clean white cheeks and a white forehead spot above the beak, a black stripe running from the base of the beak down the side of the neck, a black back and black folded wings with one big white oval shoulder patch and rows of white spots on the flight feathers, a clean cream-white breast and belly without stripes, bright crimson-red feathers under the tail and lower belly, a stiff black tail, a long strong straight chisel-shaped dark grey beak, a big dark reddish-brown eye with a white shine placed on the white cheek just below the black crown, grey feet.`
- **Mladší fáze `<DOSPĚLÝ>`:** `a black crown with a crimson-red patch on the back of the head, big white cheeks, a black stripe from the beak down the side of the neck, a black back and black wings with one big white oval shoulder patch and rows of small white spots, a clean cream-white breast and belly, crimson-red feathers under the tail, a stiff black tail, a long straight chisel-shaped dark grey beak, a dark reddish-brown eye and grey feet`
- **Fáze 1:** `completely naked pink skin without any down, a short straight stubby pale grey beak with a small white tip.`
- **Fáze 2:** `the first black and white feathers growing in over pink skin: dark feather buds on the crown and wings with small white spots, a whitish belly with pink skin showing through, the first small red feathers on top of the head, a short straight grey beak.`
- **Fáze 3:** `fluffy black-and-white plumage with the whole top of the head (the crown) bright crimson red with a thin black edge, big dirty-white cheeks, a black neck stripe, short black wings with a white shoulder patch and white spots, a greyish-white belly with faint thin grey streaks on the sides, pale pinkish-red feathers under the short tail, a short straight grey beak.`
- **Fáze 4:** `a patchy crown with black feathers growing in between the crimson-red ones, white cheeks, a black neck stripe, black wings with a big white shoulder patch and rows of white spots, a cream-white belly, pinkish-red feathers under the tail, a straight dark grey beak shorter than the adult's, a curious, slightly unsure look.`
- **Vejce:** `the egg of a Great Spotted Woodpecker (Dendrocopos major): an oval egg, pure white, thin and very glossy porcelain-like shell, no markings.`
- **Křídlo:** `with the same black feathers with white patch and white spots`, `with the same black feathers with a white shoulder patch and rows of white spots`

### Straka obecná (*Pica pica*, č. 4120–4149)

| Č. | Soubor v `branding/hnizdo/` |
| --- | --- |
| 4120 | `hnizdo-straka-5.png` dospělý |
| 4121–4125 | `hnizdo-straka-5-zavrene`, `-stastne`, `-smutne`, `-velke`, `-kridla` |
| 4126–4130 | `hnizdo-straka-1` a jeho čtyři výrazy |
| 4131–4136 | `hnizdo-straka-2`, čtyři výrazy a křídla |
| 4137–4142 | `hnizdo-straka-3`, čtyři výrazy a křídla |
| 4143–4148 | `hnizdo-straka-4`, čtyři výrazy a křídla |
| 4149 | `vejce-prirodni-straka.png` |

- **`<DRUH>`:** `Eurasian Magpie (Pica pica)`
- **Dospělý `<POPIS>`:** `a Eurasian Magpie: a glossy black head, neck, breast and back, a pure white belly, one big pure white shoulder patch, black folded wings with a bright deep-blue metallic shine on the flight feathers, a very long wedge-shaped black tail with a green and purple shine, as long as the body, a strong black beak, a big warm brown eye with a dark pupil, a white shine and a thin light rim so it stands out clearly on the black head, black legs and feet.`
- **Mladší fáze `<DOSPĚLÝ>`:** `a glossy black head, neck, breast and back, a pure white belly, one big pure white shoulder patch, black wings with a deep blue shine, a very long wedge-shaped black tail with a green shine, a strong black beak, a dark brown eye and black legs`
- **Fáze 1:** `completely naked warm pink skin without any down, a wide short stubby pinkish-grey beak with a pale yellow edge.`
- **Fáze 2:** `the first black and white feathers growing in over pink skin: black feather buds on the head, back and wings, a small white patch on the shoulder, a white belly with pink skin showing through, a tiny stubby tail, a short grey beak with pale edges.`
- **Fáze 3:** `fluffy dull sooty-black plumage on the head, breast and back, a clean white belly, a big white shoulder patch, short black wings with a faint blue tint, a SHORT stubby black tail, a short dark grey beak with a pale pinkish corner.`
- **Fáze 4:** `a dull black head, breast and back, a clean white belly, a big white shoulder patch, black wings with a blue shine, a black tail already about half as long as the adult's, a black beak, dark legs, a curious, slightly unsure look.`
- **Vejce:** `the egg of a Eurasian Magpie (Pica pica): an oval egg, pale blue-green shell densely covered with olive-brown and grey-brown speckles and spots, more crowded around the broad end.`
- **Křídlo:** `black feathers with a white shoulder patch`, `black and deep blue feathers with a white shoulder patch`, `black feathers with deep blue shine and a white shoulder patch`

### Holub hřivnáč (*Columba palumbus*, č. 4150–4179)

| Č. | Soubor v `branding/hnizdo/` |
| --- | --- |
| 4150 | `hnizdo-holub-5.png` dospělý |
| 4151–4155 | `hnizdo-holub-5-zavrene`, `-stastne`, `-smutne`, `-velke`, `-kridla` |
| 4156–4160 | `hnizdo-holub-1` a jeho čtyři výrazy |
| 4161–4166 | `hnizdo-holub-2`, čtyři výrazy a křídla |
| 4167–4172 | `hnizdo-holub-3`, čtyři výrazy a křídla |
| 4173–4178 | `hnizdo-holub-4`, čtyři výrazy a křídla |
| 4179 | `vejce-prirodni-holub.png` |

- **`<DRUH>`:** `Common Wood Pigeon (Columba palumbus)`
- **Dospělý `<POPIS>`:** `a Common Wood Pigeon: a big plump chest and a rather small round head, a soft blue-grey head, back and wings, one clean white patch on the side of the neck with a small shiny green and purple shimmer next to it, a warm wine-pink breast fading to a pale grey belly, one white crescent stripe on the edge of the folded wing, dark grey wing tips, a grey tail with a black end, a short beak that is pinkish-red at the base and yellow at the tip, a pale straw-yellow eye with a black pupil and a white shine, short coral-red legs and feet.`
- **Mladší fáze `<DOSPĚLÝ>`:** `a soft blue-grey head, back and wings, a big white patch on the side of the neck above a shiny green and purple shimmer, a warm wine-pink breast, one white crescent stripe on the edge of the folded wing, a dark grey tail, a short beak that is pink at the base and yellow at the tip, a pale straw-yellow eye with a black pupil and short coral-red feet`
- **Fáze 1:** `pinkish skin covered with sparse long hair-like straw-yellow down, a wide soft dark grey-pink beak that looks too big for it, a dark eye.`
- **Fáze 2:** `the first blue-grey feathers growing in like little quills on the wings and back, still many straw-yellow down threads on the head and breast, a soft wide greyish beak, a dark greyish eye, short greyish-pink feet.`
- **Fáze 3:** `fluffy plain blue-grey plumage with a few last yellow down threads on the head, a dull greyish-pink breast, NO white neck patch and NO shimmer yet, a narrow white stripe on the edge of the wing, a short tail, a short greyish-pink beak, a pale greyish eye with a black pupil, short pinkish feet.`
- **Fáze 4:** `a blue-grey head, back and wings, a pale wine-pink breast, only a small faint whitish patch just appearing on the neck, a white stripe on the edge of the wing, a dark grey tail, a pinkish beak with a yellowish tip, a pale yellow eye with a black pupil, pinkish-red feet, a curious, slightly unsure look.`
- **Vejce:** `the egg of a Common Wood Pigeon (Columba palumbus): an elliptical oval egg with both ends similarly rounded, pure white smooth shell with a light gloss, no markings.`
- **Křídlo:** `with the same grey feathers and quills as the folded wing had`, `blue-grey feathers with darker tips and a white crescent band`, `blue-grey feathers with dark flight feathers and a bold white crescent band`

### Brhlík lesní (*Sitta europaea*, č. 4180–4209)

| Č. | Soubor v `branding/hnizdo/` |
| --- | --- |
| 4180 | `hnizdo-brhlik-5.png` dospělý |
| 4181–4185 | `hnizdo-brhlik-5-zavrene`, `-stastne`, `-smutne`, `-velke`, `-kridla` |
| 4186–4190 | `hnizdo-brhlik-1` a jeho čtyři výrazy |
| 4191–4196 | `hnizdo-brhlik-2`, čtyři výrazy a křídla |
| 4197–4202 | `hnizdo-brhlik-3`, čtyři výrazy a křídla |
| 4203–4208 | `hnizdo-brhlik-4`, čtyři výrazy a křídla |
| 4209 | `vejce-prirodni-brhlik.png` |

- **`<DRUH>`:** `Eurasian Nuthatch (Sitta europaea)`
- **Dospělý `<POPIS>`:** `a Eurasian Nuthatch: a compact plump round body with a big head, almost no neck and a very short tail, a smooth plain blue-grey crown, back and wings, one bold black stripe running from the base of the beak straight through the eye to the side of the neck, a white throat and cheek below the stripe, a warm orange-buff breast and belly with rich chestnut-brown flanks under the wing, a long straight sharply pointed dark grey beak, a big dark brown eye with a white shine and a thin light rim so it stands out clearly in the black stripe, strong yellowish-brown feet with long claws.`
- **Mladší fáze `<DOSPĚLÝ>`:** `a compact round body with a very short tail, a smooth blue-grey crown, back and wings, a bold black stripe running from the beak through the eye to the neck, a white throat and cheek, a warm orange-buff breast and belly with chestnut-brown flanks, a long straight pointed dark grey beak, a dark brown eye and strong yellowish-brown feet`
- **Fáze 1:** `naked pink skin with a few long tufts of dark grey down on the head and back, a short stubby beak with a pale yellow edge.`
- **Fáze 2:** `the first blue-grey feathers growing in over pink skin and grey down, a faint thin grey stripe through the eye, a whitish throat, a pale buff belly with pink skin showing through, a short pointed pale grey beak with yellow edges.`
- **Fáze 3:** `fluffy dull plumage: a dull blue-grey crown, back and wings, a dark brownish-black stripe through the eye, a white throat, a pale buff belly, a very short tail, a short pointed grey beak with a yellow corner, yellowish-brown feet.`
- **Fáze 4:** `a blue-grey crown, back and wings, a thin black stripe through the eye to the neck, a white throat and cheek, a pale orange-buff belly with a light chestnut tint on the flanks, a very short tail, a pointed grey beak, a curious, slightly unsure look.`
- **Vejce:** `the egg of a Eurasian Nuthatch (Sitta europaea): a small oval egg, white shell with clear rusty-red and chestnut-brown spots and speckles of different sizes, most of them gathered around the broad end.`
- **Křídlo:** `with the same blue-grey feathers as the folded wing had`, `with the same blue-grey feathers and darker quills as the folded wing had`

### Poštolka obecná (*Falco tinnunculus*, č. 4210–4239)

| Č. | Soubor v `branding/hnizdo/` |
| --- | --- |
| 4210 | `hnizdo-postolka-5.png` dospělý |
| 4211–4215 | `hnizdo-postolka-5-zavrene`, `-stastne`, `-smutne`, `-velke`, `-kridla` |
| 4216–4220 | `hnizdo-postolka-1` a jeho čtyři výrazy |
| 4221–4226 | `hnizdo-postolka-2`, čtyři výrazy a křídla |
| 4227–4232 | `hnizdo-postolka-3`, čtyři výrazy a křídla |
| 4233–4238 | `hnizdo-postolka-4`, čtyři výrazy a křídla |
| 4239 | `vejce-prirodni-postolka.png` |

- **`<DRUH>`:** `male Common Kestrel (Falco tinnunculus)`
- **Dospělý `<POPIS>`:** `a male Common Kestrel: a smooth blue-grey head with a creamy cheek and one dark moustache mark below the eye, a bright rusty-red back and wings with clear small black spots, dark brown wing tips, a creamy buff breast and belly with rows of small dark brown drop-shaped spots, a long blue-grey tail with one broad black band near the tip and a white edge, a short strongly hooked blue-grey beak with a yellow base, a big dark brown eye with a white shine and a bright yellow ring of bare skin around it, yellow legs and feet with black claws.`
- **Mladší fáze `<DOSPĚLÝ>`:** `a smooth blue-grey head with a dark moustache mark below the eye, a bright rusty-red back and wings with small black spots, dark brown wing tips, a creamy buff breast and belly with rows of dark brown spots, a long blue-grey tail with one broad black band near the tip and a white edge, a short hooked blue-grey beak with a yellow base, a bright yellow ring around a big dark brown eye, and yellow legs with black claws`
- **Fáze 1:** `fluffy soft pure white down all over the body and head, a small hooked pale pinkish-grey beak, pale pinkish feet.`
- **Fáze 2:** `thick fluffy greyish-white down all over, the very first dark brown and rusty feather tips growing on the wings and the short tail, a small hooked pale blue-grey beak, a pale yellowish ring around the dark eye, pale yellow feet.`
- **Fáze 3:** `rusty-brown feathers with dark bars on the wings and back, a streaked light brown head, large fluffy tufts of white down still sticking out on the head and belly, a creamy breast with brown streaks, a short rusty tail with dark bars, a small hooked blue-grey beak with a pale yellow base, yellow feet.`
- **Fáze 4:** `a rusty-brown back and wings with dark brown bars, a light rusty-brown head with fine dark streaks and a dark moustache mark, a creamy breast with brown streaks, a rusty tail with thin dark bars and a black band near the tip, a hooked blue-grey beak with a yellow base, a yellow ring around the dark eye, yellow legs, a curious, slightly unsure look.`
- **Vejce:** `the egg of a Common Kestrel (Falco tinnunculus): a short broad, almost round oval egg, buff-cream shell very densely covered with rusty-red and dark reddish-brown speckles, blotches and smudges, so that only a little of the pale ground color shows through.`
- **Křídlo:** `with grey down near the shoulder and the same rusty and dark quills as the folded wing had`, `with the same rusty feathers with dark spots and dark quills as the folded wing had`, `with the same rusty-red feathers with black spots and dark quills as the folded wing had`
