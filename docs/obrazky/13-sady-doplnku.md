## 13. Sady doplňků k tématům (č. 177–204)

Každé téma dostane ke stávajícímu doplňku za zběhlost ještě dva kusy na jiných místech, takže jedna sada obsadí tři ze čtyř míst (hlava, obličej, krk, ruka) a dá dohromady celý look Mudrlanta v tématu. Kusy jedné sady se k sobě hodí a nepřekážejí si.

**Stav: všech 28 dodáno a zapojeno** (`look.js` ACCESSORIES, vrstvy `scripts/owl-accessories-sady.py`, podrobnosti v `docs/DOPLNKY-TEMAT.md`); poslední byl č. 181 `dvourohy-klobouk` (Historie, 30. 11.).

**Jak se kusy získají:**

1. První kus (stávající): zběhlost v tématu – 12 správně v řadě nebo 3 hvězdy mistrovství.
2. Druhý kus: odznak tématu 3. stupně (300 správných odpovědí v tématu, `tema-<téma>-300`).
3. Třetí kus: odznak tématu 5. stupně (1000 správných odpovědí v tématu, `tema-<téma>-1000`). Odznaky počítají odpovědi, ne různé položky, takže je jde získat v každém tématu.
4. Okno Mistrovství tématu (Můj postup) ukazuje celou sadu a jak se který kus získá.
5. Celý look (zapojeno): kdo nasadí všechny kusy sady najednou (v jakýchkoli barvách), má celý look tématu (`Look.activeTopicLook`, názvy v tabulce níže). Ukáže se zlatým štítkem „Celý look: Cestovatel“ pod sovou v Nastavení → Mudrlant a u sovy v Profilu hráče (odvozeno z uložené sovy, bez změny databáze), poprvé ho oslaví oslava, Mistrovství tématu má řádek looku s tlačítkem Obléknout celou sadu a Album sbírky v sekci Doplňky přehled Sady témat (do procent se nepočítá). Look chce všechny kusy, které v katalogu jsou: u Historie svitek, dvourohý klobouk a krejzlík. Odznak za celé sady (Módní ikona) není: nové odznaky musí být v `badge_catalog()` ve schématu.

**Postup:** stejně jako u ostatních doplňků (`scripts/owl-accessories.py`). Soubor pojmenuj `branding/doplnky/<id>.jpg`.

- Doplňky na **hlavu, krk a ruku**: přiložit `branding/sova-original.jpg`.
- Doplňky na **obličej**: přiložit `branding/sova-bez-monoklu.jpg` (sova bez sklíčka), aby se sklíčko nepletlo s brýlemi nebo knírem.

| Téma | Look | Stávající kus | Nové kusy |
|---|---|---|---|
| Zeměpis | Cestovatel | Kompas (krk) | Cestovatelský klobouk (hlava), Globus (ruka) |
| Vlajky | Praporečník | Vlaječka (ruka) | Námořnická čepice (hlava), Signální praporky (krk) |
| Historie | Vojevůdce | Svitek s pečetí (ruka) | Dvourohý klobouk (hlava), Krejzlík (krk) |
| Mytologie | Hrdina bájí | Okřídlená helma (hlava) | Blesk vládce hromu (ruka), Zlaté rouno (krk) |
| Biologie | Přírodovědec | Síťka na motýly (ruka) | Ptačí hnízdo (hlava), Dalekohled (krk) |
| Geologie | Badatel podzemí | Horolezecká přilba (hlava) | Geologické kladívko (ruka), Krystal na šňůrce (krk) |
| Chemie | Šílený chemik | Laboratorní brýle (obličej) | Baňka s lektvarem (ruka), Po výbuchu (hlava) |
| Fyzika | Génius | Einsteinův knír (obličej) | Magnet (ruka), Newtonovo jablko (hlava) |
| Výtvarné umění | Umělec | Malířský baret (hlava) | Malířská paleta (ruka), Kroucený knír (obličej) |
| Architektura | Stavitel | Svinovací metr (krk) | Stavební plány (ruka), Tesařská tužka (hlava) |
| Hudba | Rocková hvězda | Mikrofon (ruka) | Hvězdné brýle (obličej), Elektrická kytara (krk) |
| Literatura | Spisovatel | Brk a kalamář (ruka) | Komínek knih (hlava), Půlměsícové brýle (obličej) |
| Film | Filmový fanoušek | 3D brýle (obličej) | Kornout popcornu (ruka), Filmový pás (krk) |
| Sport | Trenér | Sportovní čelenka (hlava) | Píšťalka (krk), Vítězný pohár (ruka) |

### Zeměpis – Cestovatel

Stávající kus: Kompas (krk).

#### 177. `cestovatelsky-klobouk` – Cestovatelský klobouk (hlava) – ✅ dodáno, zapojeno

Odemkne: odznak Objevitel – 300 správných odpovědí v tématu (`tema-zemepis-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A khaki explorer's pith helmet with a thin darker band, worn on the owl's head over its cap, like a 19th-century expedition explorer.
```

#### 178. `globus` – Globus (ruka) – ✅ dodáno, zapojeno

Odemkne: odznak Pán zeměkoule – 1000 správných odpovědí v tématu (`tema-zemepis-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A small desk globe on a curved golden stand, held up in the owl's wing, the oceans in one solid blue color and the continents as simple light shapes without any text.
```

### Vlajky – Praporečník

Stávající kus: Vlaječka (ruka).

#### 179. `namornicka-cepice` – Námořnická čepice (hlava) – ✅ dodáno, zapojeno

Odemkne: odznak Heraldik – 300 správných odpovědí v tématu (`tema-vlajky-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A white sailor's cap with a navy-blue band and a small golden anchor badge on the front, worn slightly tilted on the owl's head.
```

#### 180. `praporky` – Signální praporky (krk) – ✅ dodáno, zapojeno

Odemkne: odznak Pán vlajek – 1000 správných odpovědí v tématu (`tema-vlajky-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A garland of small triangular pennant flags on a thin rope, draped around the owl's neck and chest like a festive necklace, all pennants in one solid color with thin white edges, no symbols or real national flags.
```

### Historie – Vojevůdce

Stávající kus: Svitek s pečetí (ruka).

#### 181. `dvourohy-klobouk` – Dvourohý klobouk (hlava) – ✅ dodáno, zapojeno

Odemkne: odznak Pán času – 300 správných odpovědí v tématu (`tema-historie-300`). Přiložit: `branding/sova-original.jpg`. Prompt je
upravený (klobouk místo čepice): první pokus nechal čepici viditelnou nad kloboukem. Klobouk nahrazuje čepici (`hidesHat`), černá plocha
se přebarvuje jako u cylindru, peří hlavy pod kloboukem a zlatý lem jsou v pevné vrstvě `dvourohy-klobouk-zaklad.webp` (`fixed`).

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A big black bicorne hat worn sideways across the owl's head like a 19th-century general, instead of its cap (the wine-red cap is not visible at all, the hat sits directly on the head feathers), with a small round cockade on the side and thin golden edging.
```

#### 182. `krejzlik` – Krejzlík (krk) – ✅ dodáno, zapojeno

Odemkne: odznak Pán dějin – 1000 správných odpovědí v tématu (`tema-historie-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A large white pleated Renaissance ruff collar around the owl's neck, like in old royal portraits, crisp and round.
```

### Mytologie – Hrdina bájí

Stávající kus: Okřídlená helma (hlava).

#### 183. `blesk` – Blesk vládce hromu (ruka) – ✅ dodáno, zapojeno

Odemkne: odznak Zasvěcenec – 300 správných odpovědí v tématu (`tema-mytologie-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A big golden zigzag lightning bolt held up in the owl's wing like a thunder god, with a few tiny sparks around it.
```

#### 184. `zlate-rouno` – Zlaté rouno (krk) – ✅ dodáno, zapojeno

Odemkne: odznak Pán Olympu – 1000 správných odpovědí v tématu (`tema-mytologie-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A fluffy shining golden fleece draped over the owl's shoulders and around its neck like a short cape, with soft curly wool texture and a little sparkle.
```

### Biologie – Přírodovědec

Stávající kus: Síťka na motýly (ruka).

#### 185. `hnizdo` – Ptačí hnízdo (hlava) – ✅ dodáno, zapojeno

Odemkne: odznak Pán přírody – 300 správných odpovědí v tématu (`tema-biologie-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A cozy round bird's nest of woven twigs sitting on top of the owl's head, with one small speckled egg peeking out of it.
```

#### 186. `dalekohled` – Dalekohled (krk) – ✅ dodáno, zapojeno

Odemkne: odznak Pán života – 1000 správných odpovědí v tématu (`tema-biologie-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A pair of birdwatching binoculars hanging on a strap around the owl's neck, resting on its chest, in one solid color with dark lenses.
```

### Geologie – Badatel podzemí

Stávající kus: Horolezecká přilba (hlava).

#### 187. `kladivko` – Geologické kladívko (ruka) – ✅ dodáno, zapojeno

Odemkne: odznak Pán kamenů – 300 správných odpovědí v tématu (`tema-geologie-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A geologist's rock hammer with a wooden handle and a pointed steel head, held in the owl's wing, with a small chip of rock flying off.
```

#### 188. `krystal` – Krystal na šňůrce (krk) – ✅ dodáno, zapojeno

Odemkne: odznak Pán země – 1000 správných odpovědí v tématu (`tema-geologie-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A large glowing pointed crystal pendant (like an amethyst point) hanging on a thin leather cord around the owl's neck, resting on its chest.
```

### Chemie – Šílený chemik

Stávající kus: Laboratorní brýle (obličej).

#### 189. `banka` – Baňka s lektvarem (ruka) – ✅ dodáno, zapojeno

Odemkne: odznak Alchymista – 300 správných odpovědí v tématu (`tema-chemie-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A glass Erlenmeyer flask held in the owl's wing, filled with a bright bubbling liquid in one solid color, with a few bubbles and a tiny puff of vapor rising from the top.
```

#### 190. `vybuch` – Po výbuchu (hlava) – ✅ dodáno, zapojeno

Odemkne: odznak Pán prvků – 1000 správných odpovědí v tématu (`tema-chemie-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A small comic cloud of grey smoke puffing above the owl's head with a few singed, frizzy feather tufts sticking up, as if a lab experiment just went boom. Keep it funny, no fire.
```

### Fyzika – Génius

Stávající kus: Einsteinův knír (obličej).

#### 191. `magnet` – Magnet (ruka) – ✅ dodáno, zapojeno

Odemkne: odznak Pán energie – 300 správných odpovědí v tématu (`tema-fyzika-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A big red horseshoe magnet with silver tips held in the owl's wing, with two small curved lines showing the magnetic pull and a tiny paperclip stuck to it.
```

#### 192. `jablko` – Newtonovo jablko (hlava) – ✅ dodáno, zapojeno

Odemkne: odznak Pán vesmíru – 1000 správných odpovědí v tématu (`tema-fyzika-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A shiny round apple with one leaf sitting on top of the owl's head, as if it just fell from a tree, with a tiny bump star next to it.
```

### Výtvarné umění – Umělec

Stávající kus: Malířský baret (hlava).

#### 193. `paleta` – Malířská paleta (ruka) – ✅ dodáno, zapojeno

Odemkne: odznak Mecenáš – 300 správných odpovědí v tématu (`tema-umeni-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A wooden painter's palette with a thumb hole held in the owl's wing, with a few dabs of paint and a thin paintbrush tucked into it. Keep the palette wood as the main color.
```

#### 194. `dali-knir` – Kroucený knír (obličej) – ✅ dodáno, zapojeno

Odemkne: odznak Pán galerií – 1000 správných odpovědí v tématu (`tema-umeni-1000`). Přiložit: `branding/sova-bez-monoklu.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A thin, long, glossy black waxed mustache with both ends curled sharply upward like a surrealist painter, placed under the owl's beak. Keep it elegant and funny.
```

### Architektura – Stavitel

Stávající kus: Svinovací metr (krk).

#### 195. `plany` – Stavební plány (ruka) – ✅ dodáno, zapojeno

Odemkne: odznak Pán katedrál – 300 správných odpovědí v tématu (`tema-architektura-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A rolled-up blue blueprint held under the owl's wing, partly unrolled at one end showing simple white lines of a building plan (no text, no numbers).
```

#### 196. `tesarska-tuzka` – Tesařská tužka (hlava) – ✅ dodáno, zapojeno

Odemkne: odznak Pán měst – 1000 správných odpovědí v tématu (`tema-architektura-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A flat carpenter's pencil tucked behind the owl's ear tuft on its head, sharpened tip pointing forward, in one solid color.
```

### Hudba – Rocková hvězda

Stávající kus: Mikrofon (ruka).

#### 197. `hvezdne-bryle` – Hvězdné brýle (obličej) – ✅ dodáno, zapojeno

Odemkne: odznak Mistr tónů – 300 správných odpovědí v tématu (`tema-hudba-300`). Přiložit: `branding/sova-bez-monoklu.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: Big star-shaped rock-star sunglasses worn over the owl's eyes, with a shiny frame in one solid color and dark lenses with a small glint.
```

#### 198. `kytara` – Elektrická kytara (krk) – ✅ dodáno, zapojeno

Odemkne: odznak Pán symfonií – 1000 správných odpovědí v tématu (`tema-hudba-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A small electric guitar hanging on a strap across the owl's chest, the guitar body in one solid bright color, the neck pointing up past the owl's shoulder.
```

### Literatura – Spisovatel

Stávající kus: Brk a kalamář (ruka).

#### 199. `knihy` – Komínek knih (hlava) – ✅ dodáno, zapojeno

Odemkne: odznak Literát – 300 správných odpovědí v tématu (`tema-literatura-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A small wobbly stack of three old hardcover books balanced on top of the owl's head, the books in one main color with lighter page edges and no text.
```

#### 200. `pulmesicove-bryle` – Půlměsícové brýle (obličej) – ✅ dodáno, zapojeno

Odemkne: odznak Pán knihovny – 1000 správných odpovědí v tématu (`tema-literatura-1000`). Přiložit: `branding/sova-bez-monoklu.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: Small half-moon reading glasses perched low on the owl's beak, with a thin golden frame and a thin chain hanging down from the sides, like a wise old professor.
```

### Film – Filmový fanoušek

Stávající kus: 3D brýle (obličej).

#### 201. `popcorn` – Kornout popcornu (ruka) – ✅ dodáno, zapojeno

Odemkne: odznak Režisér – 300 správných odpovědí v tématu (`tema-film-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A striped cinema popcorn bucket overflowing with popcorn, held in the owl's wing, a few popcorn pieces popping out. The stripes in one solid color with white.
```

#### 202. `filmovy-pas` – Filmový pás (krk) – ✅ dodáno, zapojeno

Odemkne: odznak Pán Hollywoodu – 1000 správných odpovědí v tématu (`tema-film-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A strip of old cinema film with sprocket holes draped around the owl's neck like a scarf, the frames empty (no pictures, no text).
```

### Sport – Trenér

Stávající kus: Sportovní čelenka (hlava).

#### 203. `pistalka` – Píšťalka (krk) – ✅ dodáno, zapojeno

Odemkne: odznak Šampion sportu – 300 správných odpovědí v tématu (`tema-sport-300`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A shiny referee whistle hanging on a lanyard around the owl's neck, resting on its chest.
```

#### 204. `pohar` – Vítězný pohár (ruka) – ✅ dodáno, zapojeno

Odemkne: odznak Pán stadionů – 1000 správných odpovědí v tématu (`tema-sport-1000`). Přiložit: `branding/sova-original.jpg`

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A shiny golden trophy cup with two handles held up proudly in the owl's wing, with a small sparkle on it, no text.
```

### Mudrlantova kronika

#### 205. `sova-kronika.png` – Sova s kronikou týdne – ✅ dodáno, zapojeno

Kam: pruh „Tvůj týden v kostce je hotový“ na úvodu (neděle večer a pondělí). Do dodání je v pruhu sova titulu týdne; po dodání stačí v `chronicle.js` nastavit `STRIP_ART = 'sova-kronika'` (a vyrobit barvy obleku). Přiložit: `branding/sova-original.jpg` (postava)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot as the character: keep its face, monocle with chain, white eyebrows and whiskers, golden-brown feathers and wine-red academic robe with cap exactly as they are; change only the pose and props described here. The wine-red color must appear only on the robe and cap: all props must be in other colors (no red, pink or wine-colored props). Subject: The owl mascot happily holding a big open teal leather-bound chronicle book, one page shows a simple row of seven golden check-mark circles and a tiny bar chart with three bars, a golden quill tucked behind its ear, small sparkles around the book. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```
