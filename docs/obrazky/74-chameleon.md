## 74. Hnízdo – vzácný tvor chameleon pardálí a barva podle nálady (č. 2109–2133)

**Stav: vytvořeno, zapojeno (19. 12. 2026).** Vzácný tvor (`docs/sovicka/56-chameleon.md`): **chameleon pardálí** (*Furcifer pardalis*) ze vzácného vejce. Bez křídel, s pohádkovými barvami a s **měněním barvy podle nálady** pro původní zbarvení.

### Zdroje a postup

- **5 růstových fází (č. 2109–2113)** a **4 výrazy dospělého (č. 2114–2117)**: vygenerováno nástrojem `generate_image` v Antigravity (model `gemini-nano-banana-3`, poměr 1:1, cena v kreditech Antigravity se neuvádí). Styl podle maskota `branding/sova-original.jpg` a `branding/hnizdo/hnizdo-krtnik-5.png`; fáze 1–4 jako nová kresba s plynulým růstem od velkohlavého mláďátka až po dospělého.
- **16 výrazů fází 1–4 (č. 2118–2133)**: přegenerováno přes Gemini REST Batch API s referenčními obrázky (`inlineData`, batch `batches/b4decxl79nznx3fsb9ng15sgjup3riykjms4`, model `gemini-3.1-flash-lite-image`, poměr 1:1, 16/16 úspěšných, cca **6,25 Kč**). Po vizuální kontrole oproti dospělému vzoru a náladovým maskám znovu vygenerovány 2 výrazy přes standardní `generateContent` Lite (`hnizdo-chameleon-1-stastne.png` kvůli mřížce uvnitř víčka a `hnizdo-chameleon-4-velke.png` — podruhé s jedinou referencí `hnizdo-chameleon-4.png`, aby hlava i obrys seděly přesně na pixel bez přesahu na přilbu; cca **2,40 Kč**). Celkem cca **8,65 Kč**.
- **Přebarvení a nálada:** `scripts/hnizdo-barvy.py chameleon` vygeneruje:
  - 14 pohádkových barev (včetně Měsíční, nádechy fází 2–4, výrazy a mrk) s pravidlem `owl: True, paint: True, lmin: 0.22, cmax: 0.4, yellow: (380, 381)` — tyrkysová i korálové pruhy se posunou spolu, bílý boční pruh a tmavý obrys zůstanou;
  - 20 těl podle nálady pro původní barvu (`MOOD_SHIFTS`, `icons/hnizdo/barvy/hnizdo-chameleon-<1–5>-nalada-<stastne|velke|smutne|zavrene>.webp`), počítaných v OKLab ze stejné siluety (nulový posun při prolnutí, oči a bílý pruh chráněné).

| č. | Soubor | Co | Původ |
| --- | --- | --- | --- |
| 2109–2113 | `hnizdo-chameleon-{1..5}.png` | 5 růstových fází | Antigravity `generate_image` |
| 2114–2117 | `hnizdo-chameleon-5-{zavrene,stastne,smutne,velke}.png` | výrazy dospělého | Antigravity `generate_image` |
| 2118–2133 | `hnizdo-chameleon-{1..4}-{zavrene,stastne,smutne,velke}.png` | výrazy fází 1–4 | Gemini `gemini-3.1-flash-lite-image` (Batch `inlineData` + 2× standardní oprava) |

### Hlavní prompt dospělého (č. 2113)

```text
Cartoon sticker illustration in exactly the same art style as the attached reference images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot and the attached green spiky creature ONLY as style references (line thickness, shading, cute chubby cartoon proportions). Do NOT draw an owl or the spiky creature: no monocle, no robe, no clothes, no accessories. Subject: a cute chubby adult panther chameleon from Madagascar (Furcifer pardalis), drawn as a friendly game pet. Pose: standing on its four short grasping feet (each foot split into two mitten-like toe bundles) on an invisible line at about 88 % of the image height, body turned three-quarters to the right so the side of the body is visible, head facing the viewer slightly, a long tail curled into a neat tight spiral behind the body, fully inside the frame. Colors (natural panther chameleon): bright turquoise-green body with four or five soft vertical red-orange bands across the sides, a clear white stripe along the lower side from the mouth to the hind leg, a small low ridged crest along the back, a slight bony ridge over the eyes. Eyes: two big round turret eyes in cone-shaped green eyelid scales, each with a large round dark pupil with a white shine, both looking at the viewer, clearly separated and fully visible, eyes wide open. Mouth closed with a small gentle smile line, calm content expression. No branch, no leaves, no ground, no props, no shadow, no tongue out. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

### Posuny barvy podle nálady (`MOOD_SHIFTS`)

| Nálada / výraz | `dh` | `cmul` | `dl` | Výsledek |
| --- | --- | --- | --- | --- |
| `stastne` | −6° | 1,48 | +0,04 | živá tropická tyrkysová a syté ohnivé pruhy |
| `velke` | −42° | 1,38 | +0,07 | jasně limetková s růžovofialovými pruhy |
| `smutne` | −28° | 0,28 | −0,10 | tlumená olivově šedá |
| `zavrene` | +34° | 0,34 | +0,11 | bledá šedomodrá |
