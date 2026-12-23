## 108. Rámečky profilu: překreslené starší, liga Karetního duelu a cíle ve hře (č. 4300–4330, 23. 12. 2026)

Přání uživatele 23. 12. 2026: „Obecně by to chtělo přidat rámečky generované v gemini. A v tom profilu by se to mohlo zobrazovat nějak přehledněji.“
Vybraná možnost Překreslit staré i přidat nové. Šestnáct rámečků, které byly jen tenký kroužek z CSS, má obrázek (id a podmínky zůstaly), pět je nových za
sezónu ligy Karetního duelu a deset za Hnízdo, Karetní duel, hry dne a truhlu. Okno výběru, podmínky a databáze jsou v `docs/sovicka/100-ramecky-profilu.md`.

- **Generátor:** Gemini, model `gemini-3.1-flash-lite-image` (Lite), 1K, 1 : 1, dávka jen podle textu `batches/h99g317khg18107y9k9q3yg3ywfw6dlitzop`, 31 obrázků na jeden
  pokus, asi 0,52 $ (0,017 $ za kus). Žádný obrázek se negeneroval znovu.
- **Zdroj:** `branding/ramecky/<id>.jpg`, tak jak přišel. **V aplikaci:** `icons/frames/<id>.webp` (256 × 256, `python3 scripts/frame-images.py [id …]`), v precache (`sw.js` `FRAME_ART`).
- **Úpravy místo nového generování** (`scripts/frame-upravy.py`, dělají se při každém výřezu znovu ze zdroje): u dvaceti rámečků ozdoba sahala mimo plátno nebo
  zakrývala obrázek hráče víc než dosavadní rámečky (nejvíc 6 % plochy). `ozdoba` štít, pohár, truhlu, oheň nebo anténu vyřízne, prsten pod ní doplní z okolí a vrátí ji
  menší a níž s novým krémovým obrysem, `vlna` odtlačí křídla, koště a pěnu od středu, `stisk` stáhne přesahující ozdoby (koruna, hvězdy, větvičky, střapec) na plátno.
- **Tvary, ne jen barvy:** bronz hladký s nýty, stříbro kroucené lano, zlato slunce s paprsky. Liga výzev má štít se sovou, liga Karetního duelu lucerny, dubové listí a karty.
- **Animace** (`src/input.css`, jen bez omezeného pohybu): čtrnáct rámečků jemně svítí, Jiskra a Stovka se navíc zvolna otáčí. V mřížce okna výběru stojí.

Společný začátek promptu (za ním popis rámečku a `Square image.`):

```text
Cute cartoon sticker illustration, thick dark maroon outline, flat bold saturated colors with simple cel shading, clean shapes readable at very small size. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 84 % of the image. The ring band is about 12 % of the image width thick, ornaments may stick out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034, nothing drawn inside. A thin cream-colored sticker border runs along both the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow, no glow. No text, no letters, no numbers, no logo, no watermark. Ring design:
```

| č. | id | Název | Za co | Úprava před výřezem |
|---|---|---|---|---|
| 4300 | `bronz` | Bronzový | Úroveň 5 |  |
| 4301 | `stribro` | Stříbrný | Úroveň 15 |  |
| 4302 | `zlato` | Zlatý | Úroveň 25 |  |
| 4303 | `vavrin` | Vavřínový | odznak vitez | stisk (tenčí prsten) |
| 4304 | `plamen` | Plamenný | odznak mesic | oheň menší a níž |
| 4305 | `diamant` | Diamantový | Úroveň 60 |  |
| 4306 | `medailista` | Medailista turnaje | odznak turnaj-bronz |  |
| 4307 | `mistr-turnaje` | Mistr turnaje | odznak turnaj-zlato | pohár menší a níž |
| 4308 | `liga-stribro` | Stříbrná sezóna | Ligová sezóna: vrchol Stříbro | štít menší a níž |
| 4309 | `liga-zlato` | Zlatá sezóna | Ligová sezóna: vrchol Zlato | štít menší a níž |
| 4310 | `liga-platina` | Platinová sezóna | Ligová sezóna: vrchol Platina | štít menší a níž |
| 4311 | `liga-diamant` | Diamantová sezóna | Ligová sezóna: vrchol Diamant |  |
| 4312 | `liga-mistr` | Mistrovská sezóna | Ligová sezóna: vrchol Mistr | křídla a štít odtlačené od středu |
| 4313 | `jiskra` | Jiskra | odznak tyden | stisk |
| 4314 | `stovka` | Stovka | odznak serie-100 |  |
| 4315 | `sberatel` | Sběratelský | odznak sberatel-100 | stisk (tenčí prsten) |
| 4316 | `duel-stribro` | Stříbrný duel | Sezóna ligy Karetního duelu: vrchol Stříbro | stisk |
| 4317 | `duel-zlato` | Zlatý duel | Sezóna ligy Karetního duelu: vrchol Zlato |  |
| 4318 | `duel-platina` | Platinový duel | Sezóna ligy Karetního duelu: vrchol Platina |  |
| 4319 | `duel-diamant` | Diamantový duel | Sezóna ligy Karetního duelu: vrchol Diamant | stisk |
| 4320 | `duel-mistr` | Mistrovský duel | Sezóna ligy Karetního duelu: vrchol Mistr | stisk |
| 4321 | `hnizdo` | Útulné hnízdo | První dospělý tvor v Hnízdě | stisk |
| 4322 | `plny-les` | Plný les | 20 druhů tvorů v albu Hnízda |  |
| 4323 | `bajna-kridla` | Bájná křídla | Legendární tvor v Hnízdě | šedá výplň nahoře přebarvená na fialovou, stisk |
| 4324 | `karetni-vejir` | Karetní vějíř | 10 výher v Karetním duelu | stisk |
| 4325 | `karetni-koruna` | Karetní koruna | 100 výher v Karetním duelu | stisk |
| 4326 | `srdce-robota` | Srdce Super Mudrlanta | Výhra nad Super Mudrlantem, nejtěžším soupeřem v Karetním duelu | anténa kratší |
| 4327 | `bublinky` | Bublinky | 7 Čistých dnů, nemusí jít po sobě | kačenka a pěna odtlačené od středu |
| 4328 | `zlate-koste` | Zlaté koště | 30 Čistých dnů, nemusí jít po sobě | koště odtlačené od středu |
| 4329 | `arena` | Kamenná aréna | 10 různých poražených bossů týdne |  |
| 4330 | `poklad` | Mudrlantův poklad | Vzácný dárek z Truhly Mudrlanta | truhla menší a níž |

Popisy rámečků:

#### 4300. `bronz` – Bronzový

```text
a simple smooth band of warm polished bronze with a soft highlight and only four big round bronze rivets, one at the top, one at the right, one at the bottom and one at the left. Very plain, no other decoration.
```

#### 4301. `stribro` – Stříbrný

```text
a thick twisted rope braid made of shiny light silver, simple and elegant, with one small round pale blue gem at the very bottom. No other decoration.
```

#### 4302. `zlato` – Zlatý

```text
a shiny golden sun ring: a smooth polished gold band with twelve short wide triangular golden sun rays pointing outward all around it, evenly spaced. No other decoration.
```

#### 4303. `vavrin` – Vavřínový

```text
a fresh green laurel wreath made of two branches of big bright green leaves with a few small red berries, tied with a big red ribbon bow at the very bottom, open tips meeting at the top.
```

#### 4304. `plamen` – Plamenný

```text
a dark charcoal stone band with bright orange glowing lava cracks and one big crown of three tall orange, yellow and red flames rising only from the top, the sides and the bottom stay calm stone.
```

#### 4305. `diamant` – Diamantový

```text
a ring of large brilliant-cut diamonds set side by side in a slim platinum band, facets in white, light cyan and soft violet, with one much bigger diamond at the very top and two small four-pointed sparkles.
```

#### 4306. `medailista` – Medailista turnaje

```text
a wide striped medal ribbon in blue, white and red forming the ring, with three big round medals side by side hanging at the bottom: silver on the left, gold in the middle and slightly larger, bronze on the right, each medal with a simple star.
```

#### 4307. `mistr-turnaje` – Mistr turnaje

```text
a royal red enamel band with golden edges, a big shiny golden trophy cup with two handles standing at the very bottom center in front of the band, and golden laurel leaves on both sides of the cup.
```

#### 4308. `liga-stribro` – Stříbrná sezóna

```text
a plain polished steel-silver band with one big silver heraldic shield with a simple owl face at the very bottom center in front of the band. No other decoration.
```

#### 4309. `liga-zlato` – Zlatá sezóna

```text
a polished golden band with one big golden heraldic shield with a simple owl face at the very bottom center, and golden laurel branches climbing from the shield up both sides to the middle of the ring.
```

#### 4310. `liga-platina` – Platinová sezóna

```text
a pale mint-green platinum band with one big mint-green heraldic shield with a simple owl face at the very bottom center, two small mint-green feathered wings spreading out from both sides of the shield, and a five-pointed platinum star at the very top.
```

#### 4311. `liga-diamant` – Diamantová sezóna

```text
a sky-blue crystal band with one big light-blue faceted crystal shield with a simple owl face at the very bottom center, clusters of sharp blue crystals pointing outward on the left and on the right side, and a blue gem at the very top.
```

#### 4312. `liga-mistr` – Mistrovská sezóna

```text
a rich royal purple band with ornate golden edges, one big purple and gold heraldic shield with a golden owl face at the very bottom center, two large golden feathered wings rising from the shield along both sides, and a big golden royal crown with red gems at the very top.
```

#### 4313. `jiskra` – Jiskra

```text
a thin golden wire sparkler ring with bright yellow and white sparks: one big four-pointed yellow spark burst at the upper right, one smaller at the lower left and a few tiny golden stars along the outside edge.
```

#### 4314. `stovka` – Stovka

```text
a blazing golden comet flying around in a full circle: a big round white-gold comet head with a spiky star shape at the upper right and its long wide tail in yellow, orange and deep red wrapping around the whole ring until it meets the head again.
```

#### 4315. `sberatel` – Sběratelský

```text
a precious golden band set with a collection of eight different colorful treasures evenly spaced around it: a blue owl feather, a red heart gem, a brown acorn, a purple star, a green leaf, a white seashell, a small golden key and a pink butterfly.
```

#### 4316. `duel-stribro` – Stříbrný duel

```text
a ring of silver oak leaves and silver acorns, with one small old-fashioned silver lantern with a warm yellow light standing at the very top. Simple and calm.
```

#### 4317. `duel-zlato` – Zlatý duel

```text
a ring of golden oak leaves and acorns, one old-fashioned golden lantern with a warm orange light at the very top, and two crossed dark green playing cards with golden edges at the very bottom.
```

#### 4318. `duel-platina` – Platinový duel

```text
a ring of pale mint-green platinum oak leaves on a dark green band, two old-fashioned platinum lanterns with bright teal light on the left and on the right side, and a fan of three dark green playing cards with platinum edges at the very bottom.
```

#### 4319. `duel-diamant` – Diamantový duel

```text
a ring of light-blue crystal oak leaves on a navy blue band, three old-fashioned lanterns with bright icy blue light, one at the top, one at the lower left and one at the lower right, and playing cards made of blue crystal sticking outward between the lanterns.
```

#### 4320. `duel-mistr` – Mistrovský duel

```text
a rich purple velvet band covered with golden oak leaves, a big fan of five dark green playing cards with golden edges rising like a crown at the very top with a small golden crown on it, two old-fashioned golden lanterns with bright violet light on both sides, and a purple gem with golden acorns at the bottom.
```

#### 4321. `hnizdo` – Útulné hnízdo

```text
a cozy round bird nest woven from brown twigs and straw forming the ring, a few twig ends sticking out, small green leaves, one white feather, and three speckled turquoise eggs sitting together at the very bottom.
```

#### 4322. `plny-les` – Plný les

```text
a mossy forest wreath of dark green fir branches with four cute animal heads peeking over the outside edge: a brown owl at the top, an orange fox on the right, a hedgehog at the bottom and a green frog on the left, plus two red mushrooms.
```

#### 4323. `bajna-kridla` – Bájná křídla

```text
two huge majestic feathered wings forming the ring, starting at the bottom and curving up on both sides until their tips almost meet at the top, feathers shading from white through turquoise to deep violet with golden edges, and one glowing golden magical egg at the very bottom between the wings.
```

#### 4324. `karetni-vejir` – Karetní vějíř

```text
a warm brown carved wooden band, with a wide fan of five playing cards with ivory white faces and plain colored gems on them (red, blue, green, yellow, purple) spread at the very top, and a red silk tassel hanging at the very bottom.
```

#### 4325. `karetni-koruna` – Karetní koruna

```text
a burgundy red velvet band with golden studs, topped by a giant crown: seven tall golden playing cards standing upright side by side along the whole upper half of the ring like the points of a royal crown, each card with one ruby, and white ermine fur with black spots along the lower half.
```

#### 4326. `srdce-robota` – Srdce Super Mudrlanta

```text
a robot ring built from light blue and grey metal plates with screws, two small round cyan lights on the sides, one antenna with a red ball at the very top, and a big glowing red heart in a metal socket with cables at the very bottom.
```

#### 4327. `bublinky` – Bublinky

```text
a ring made entirely of round shiny soap bubbles of many different sizes, transparent light blue with pink and yellow rainbow reflections and white highlights, and fluffy white soap foam at the bottom with one small yellow rubber duck.
```

#### 4328. `zlate-koste` – Zlaté koště

```text
a magical witch-style broom bent into a full circle: the golden wooden broomstick forms the ring and its big bushy bundle of golden straw bristles tied with a blue ribbon sweeps out at the lower right, with white four-pointed sparkles along the outside.
```

#### 4329. `arena` – Kamenná aréna

```text
an ancient round arena built of big light sandstone blocks with small arches, two burning torches on the left and on the right side, a bronze gladiator helmet with a red crest at the very top, and two crossed swords at the very bottom.
```

#### 4330. `poklad` – Mudrlantův poklad

```text
a treasure ring: an open wooden treasure chest with golden fittings at the very bottom center, and piles of golden coins, colorful gems, pearls and a small golden goblet overflowing from it and forming the whole ring all the way around to the top.
```
