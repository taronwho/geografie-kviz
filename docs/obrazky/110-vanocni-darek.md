## 110. Vánoční dárek od Mudrlanta: noc se stromečkem, Mudrlant s dárkem, krabice a víko, přes Gemini (č. 4410–4413)

**Stav: vygenerováno a zapojeno 24. 12. 2026.** Přání uživatele 24. 12. 2026: vánoční balíčky od Mudrlanta mají přijít „s nějakou speciální
hezkou vkusnou vánoční animací“ a odhalení má být „epické“. Použití popisuje `docs/sovicka/101-vanocni-darek.md`.

### Model a cena

| Č. | Soubor v `branding/darky/` | Id v Gemini | Předloha |
| --- | --- | --- | --- |
| 4410 | `vanocni-noc.jpg` | `9df40174896246f98359cd9c7c581aff` | žádná, jen text |
| 4411 | `mudrlant-vanocni-leti.jpg` | `6b01b84c257f43548d738f5adaa3f1bf` | `icons/cisty-den/mudrlant-leti.webp` (úprava) |
| 4412 | `vanocni-krabice.jpg` | `0667eba0b2ae403e93ab770248960140` | `icons/hnizdo/darek-vanoce.webp` (úprava) |
| 4413 | `vanocni-viko.jpg` | `3a67e15999a9461690eced11af74dac3` | `icons/hnizdo/darek-vanoce.webp` (úprava) |

Nano Banana 2 Lite (`lite`), 1K, jednotlivě přes `generate_image` (úpravy potřebují předlohu a na batch nebyl čas). Čtyři obrázky po asi
0,034 $, celkem asi **0,14 $**. Každý se generoval jednou a nic se nezamítlo. ElevenLabs ani Higgsfield se nepoužily.

### Zpracování

- `scripts/vanocni-darek-art.py` vyrobí `icons/darky/`: `vanocni-noc.webp` (768 × 1376, asi 54 kB), `mudrlant-vanocni-leti.webp`
  (480 × 371, asi 38 kB), `vanocni-krabice.webp` a `vanocni-viko.webp` (480 × 480, asi 28 kB).
- **Krabice a víko sedí na sebe**: model nechal polohu i úhel z předlohy, oba mají stejný výřez (60, 56, 964, 960). Víko položené přes
  otevřenou krabici je zavřený dárek a při otevření odletí jen víko.
- Krabice má kolem bílý lem nálepky, který splývá se světlem uvnitř. Vyplňování zvenku proteklo mezerou v obrysu dovnitř a snědlo horní
  půlku krabice, proto se ořezává podle krajních bodů tmavého obrysu v každém řádku a horní roh se dopočítá.
- Hvězda na stromečku je v obrázku na 49,7 % šířky a 19,9 % výšky, pata stromu asi na 64 % výšky. Světýlka scény (`.vd-lights`) leží na
  namalovaných žárovkách. Při výměně pozadí je potřeba tato místa v `src/input.css` a `vanocni-darek.js` přeměřit.
- Mudrlant letí s oběma křídly roztaženými, žádná zdvižená pravice.

### Prompty

**4410** (9:16): Vertical mobile game background, painted storybook style with soft detailed brushwork, matching the mood of a cozy animated film. A quiet magical winter night in a snowy forest clearing on Christmas Eve. In the center stands one tall beautiful fir tree lightly covered with snow, decorated tastefully with small warm golden fairy lights, a few red and gold glass baubles and a simple golden star on the very top. The star is at about 20 percent from the top of the picture, the base of the tree is at about 66 percent from the top. The lower third of the picture is a smooth gentle empty snowdrift, softly lit by the warm light of the tree, with nothing on it (empty space for a present). On both sides dark blue snowy fir trees frame the view, in the far distance a small cottage with one glowing window. Deep blue starry sky with a few bright stars and a faint soft moon glow. Elegant, calm, tasteful, cold blue shadows against warm golden light. No people, no animals, no presents, no text, no letters, no frame, no border.

**4411** (4:3): Edit the attached cartoon owl mascot sticker. Keep the owl exactly the same: same face, same monocle with golden chain, same maroon coat with golden collar and stripes, same golden wings spread in flight, same pose and same flying direction to the right, same thick dark maroon outline, flat bold colors with simple cel shading. Only change the hat: replace the maroon hat with a classic soft red Santa Claus hat with a fluffy white fur brim and a white pompom that flutters back to the left behind the head, and add a small green holly leaf with two red berries on the collar. Remove the cream sticker border around the owl. Whole owl visible with wide empty margin on all sides, nothing cropped. Background is one flat solid pure bright green color #00FF00 without any shadow, gradient or texture. No text.

**4412** (1:1): Edit the attached cartoon gift box sticker. Show the same red gift box with white snowflakes and vertical golden ribbon stripes on the two visible sides, from exactly the same three-quarter view from above, same size and same position, but OPENED: the lid and the bow are completely gone, so we look into the open square box from above. The inside of the box is filled with warm bright golden light, with a soft glow over the opening and a bit of white tissue paper peeking over the rim. Same thick dark maroon outline, same flat bold colors with simple cel shading. No lid anywhere, no bow, no fir, no bell. Remove the cream sticker border. Background is one flat solid pure bright green color #00FF00 without any shadow, gradient or texture. No text.

**4413** (1:1): Edit the attached cartoon gift box sticker. Show ONLY the lid of this gift box, taken off and floating alone: the same red square lid with white snowflakes, seen from exactly the same three-quarter view from above, with the same golden ribbon crossing it, the same big golden bow on top, the same small fir sprig, holly leaves with red berries and tiny golden bell under the bow. The lower box is completely gone, below the lid there is nothing. Same thick dark maroon outline, same flat bold colors with simple cel shading, same size as in the attached picture. Remove the cream sticker border. Whole lid visible with wide empty margin, nothing cropped. Background is one flat solid pure bright green color #00FF00 without any shadow, gradient or texture. No text.
