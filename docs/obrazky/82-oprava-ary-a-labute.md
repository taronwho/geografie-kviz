## 82. Hnízdo: oprava oka ary a křídel labutě (č. 2427)

Kontrola obrázků devíti vzácných ptáků ze schématu 86 (dělal agent Antigravity) 20. 12. 2026 našla dvě chyby, které hlídá
`tests/hnizdo-art.test.js` (snímky křídel a díry v obličeji). **Stav: opraveno.**

- **Ara, fáze 2:** duhovka oka byla průhledná (odstranění pozadí ji vzalo jako pozadí), takže okem prosvítalo pozadí hnízda. Týkalo se
  těla, výrazu `velke`, masek scény (`-scena`, `-kridla-scena`) a všech 24 přebarvení v `icons/hnizdo/barvy`. Díra (uzavřená průhledná
  plocha v oku, asi 600 px) se vyplnila tmavou barvou oka `#2e1c22` (masky scény plnou neprůhledností), poloprůhledný okraj díry se složil
  přes tuto barvu. Bez generování, bez kreditů. Zdroj `branding/hnizdo/hnizdo-ara-2.png` zůstal, při novém převodu přes
  `scripts/hnizdo-art.py` by se díra vrátila a je potřeba ji vyplnit znovu.
- **Labuť, fáze 4, křídla:** zdrojový snímek `hnizdo-labut-4-kridla.png` byl zrcadlově otočený (hlava vlevo, tělo vpravo), takže vrstva
  křídel obsahovala celou druhou labuť a při protřepání měla labuť dvě hlavy a tři nohy. Nový snímek přes `generate_image` s tělem fáze 4
  jako předlohou, pak `python3 scripts/hnizdo-art.py hnizdo-labut-4-kridla` a `python3 scripts/hnizdo-barvy.py labut --phases=4`
  (12 přebarvených křídel).

**Zdroj a cena:** Gemini, model Nano Banana 2 Lite (`lite`), 1K, jeden obrázek přes `generate_image`, asi 0,034 $. ElevenLabs kredity se nepoužily.

#### 2427. `hnizdo-labut-4-kridla.png` – labuť fáze 4 se zvednutými křídly – ✅ použito

Předloha: `https://raw.githubusercontent.com/taronwho/geografie-kviz/6863c46cb8f367a45d59eab3afd729dade52b9d5/branding/hnizdo/hnizdo-labut-4.png`.

```
Edit the attached swan image. Keep absolutely everything identical – the same young swan facing to the right, pose, size, position, head, face, eyes, beak, long neck, body, legs, feet, tail, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the wings: both wings slightly lifted away from the body and spread a little outward, as in the middle of a quick happy shake. The wings stay attached at the same shoulders and keep their colors and markings; the thick dark outline and the thin cream sticker border follow the new wing outline. Do not mirror or flip the image: the head and beak still point to the right. Do not move, resize, crop or redraw anything else: the head, neck, face, eyes, beak, chest, legs, feet and tail stay exactly in place, pixel for pixel. Only two feet. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```
