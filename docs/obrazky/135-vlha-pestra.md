## 135. Hnízdo – vlha pestrá (ptáci z ČR): fáze 1–5, roztažená křídla a přírodní vejce (č. 5115–5124)

Datum: **29. 12. 2026**  
Model: **Antigravity vestavěný `generate_image` (Gemini Nano Banana 3)** — 0 Kč z externího Gemini API (10 finálních obrázků + 1 přegenerovaná fáze 4 pro výraznější věkový rozdíl mezi F4 a F5).

### Vygenerované podklady (č. 5115–5124)

| Č. | Soubor v `branding/hnizdo/` | Poznámka k promptu |
|---|---|---|
| 5115 | `hnizdo-vlha-5.png` | Dospělá vlha pestrá (*Merops apiaster*), profil doprava, tyrkysové břicho, žluté hrdlo s černým límcem, kaštanový hřbet, černý pásek přes oko, složená křídla |
| 5116 | `vejce-prirodni-vlha.png` | Realistické lesklé čistě bílé, mírně kulatější vejce vlhy pestré (hnízdí v norách) v kresleném stylu hry, oblý obrys |
| 5117 | `hnizdo-vlha-1.png` | Fáze 1: drobné kulaté prachové mládě, krátký rovný zobáček, velké oko, kratičký ocásek, složená křídla |
| 5118 | `hnizdo-vlha-2.png` | Fáze 2: chlupaté odrostlejší mládě s náznakem černého pásku a olivového hřbetu, složená křídla |
| 5119 | `hnizdo-vlha-3.png` | Fáze 3: štíhlejší mladý pták v přírodním zelenavém šatu bez černého límce, střední zobák, složená křídla |
| 5120 | `hnizdo-vlha-4.png` | Fáze 4 (v2): dospívající vlha napůl cesty mezi zelenou F3 a dospělou F5 — olivovo-kaštanové temeno, jen jemné černé tečky pod hrdlem, kratší ocas než F5, složená křídla |
| 5121 | `hnizdo-vlha-2-kridla.png` | Roztažená křídla F2 na přesně zachovaném těle F2, bez složeného křídla pod nimi |
| 5122 | `hnizdo-vlha-3-kridla.png` | Roztažená křídla F3 na přesně zachovaném těle F3 |
| 5123 | `hnizdo-vlha-4-kridla.png` | Roztažená křídla F4 na přesně zachovaném těle F4 |
| 5124 | `hnizdo-vlha-5-kridla.png` | Roztažená křídla F5 na přesně zachovaném těle F5 |

### Výrazy, přebarvení a opravy

- **Výrazy (20 PNG):** složeny procedurálně přes `scripts/hnizdo-vyrazy.py` (`VSE`, `_CERNY_S` s parametrem `vicko` pro tmavý oční pásek; pro F3 a F4 ztmaveno `vicko` na 0,18 a 0,08, aby víčko barevně sedělo s tmavým páskem i ve světlé barvě Slunečná).
- **Usazení (`sink`):** F3–F5 mají dlouhý špičatý ocas sahající pod úroveň chodidel, proto je v `nest.js` nastaveno `sink: [0, 0, 0, 0.03, 0.03, 0.06]`.
- **Přebarvení:** `scripts/hnizdo-barvy.py` (`BIRD`, `lmin: 0.24`, `even: 0.55`, `spread: 0.28`, `eyefit: True`, `eyes` a `cut` pro zobák a nohy, `mesicni` `lset: 0.80`).
- **Ověření:**
  - `python3 scripts/hnizdo-vyrazy.py vlha --barvy`: **110 výrazů, 30 obrázků, 5 masek scény — 0 nálezů**.
  - `python3 scripts/hnizdo-ochrana.py vlha --vypis`: **15 míst — 0 chyb, 0 výjimek** (oči 0,0–0,7 %, zobák 0,0 %, nohy 0,0 %, obrys max 5,0 %).
  - Vizuálně zkontrolovány 2× kontaktní archy očí (`eyes_2x.png`), růstu a křídel (`wings_check.png`) i všech 15 barevných variant (`barvy_preview.png`) na světlém i tmavém pozadí.
- **Kontrola po sloučení (29. 12. 2026):** mládě (fáze 1) mělo zavřené a šťastné oko světle šedé jako brýle, protože se barva víčka brala z tyrkysového proužku nad okem. Barva se teď bere z tmavého pásku (`kuze: (532, 499)`). Fáze 3 a 4 v barvách se přegenerovaly, aby seděly k aktuálním tělům. Druhé oblíbené jídlo jsou kobylky, cvrček není jídlo.
