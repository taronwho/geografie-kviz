## 138. Hnízdo – sýkora modřinka (ptáci z ČR): fáze 1–5, roztažená křídla a přírodní vejce (č. 5125–5134)

- **Datum:** 30. 12. 2026
- **Nástroj / model:** vestavěný Antigravity `generate_image` (bez externího Gemini API, cena v externím API 0 Kč; 10 obrázků v rámci 5h kvóty).
- **Druh:** `modrinka` (*Cyanistes caeruleus*, běžný pták z ČR).

### Vygenerované obrázky (č. 5125–5134)
1. **č. 5125 (`hnizdo-modrinka-5.png`)** — Dospělá sýkora modřinka v 3/4 pohledu zprava, kobaltově modrá čepička, bílé tváře s tmavým očním proužkem, modrá složená křídla a ocas, citrónově žluté bříško, jemný styl ilustrace Hnízda na světlém pozadí `#f4eedc`.
2. **č. 5126 (`vejce-prirodni-modrinka.png`)** — Realistické vejce sýkory modřinky: čistě oblé oválné bílé vejce poseté drobnými rezavočervenými a červenohnědými skvrnkami hustšími u tupého konce.
3. **č. 5127 (`hnizdo-modrinka-1.png`)** — Čerstvě vylíhlé prachové ptáče (fáze 1), drobné šedobílé chmýří s jemným žlutavým nádechem, velké kulaté oči.
4. **č. 5128 (`hnizdo-modrinka-2.png`)** — Malé mládě (fáze 2), rozcuchané prachové peří s prvními modravými špičkami na křídlech a krémově žlutou hrudí, složená křídla.
5. **č. 5129 (`hnizdo-modrinka-3.png`)** — Odrostlé mládě / mladý pták (fáze 3), náznak světlejší modré čepičky a žlutavých tváří, zřetelně větší tělo, složená křídla.
6. **č. 5130 (`hnizdo-modrinka-4.png`)** — Dospívající modřinka (fáze 4), výraznější modrá čepička a oční proužek, sytější žluté bříško, delší ocas, složená křídla.
7. **č. 5131–5134 (`hnizdo-modrinka-2..5-kridla.png`)** — Vrstvy roztažených křídel pro fáze 2 až 5 (odpovídající pozice hlavy, těla a nohou, křídla široce roztažená bez viditelného složeného křídla pod nimi).

### Zpracování, výrazy, barvy a opravy
- **Výrazy (20 PNG):** procedurálně přes `scripts/hnizdo-vyrazy.py` (`_KOI`, tmavě hnědá linka `(62, 24, 34)`).
- **Ořez scény (`scripts/hnizdo-art.py`):** kvůli bílým tvářím není `modrinka` v `SCENE_CREAM_FLOOD` a pro všech 9 obrázků těla/křídel má `SCENE_REACH_OF = 12` (odstranilo nakusování obrysu).
- **Přebarvení (`scripts/hnizdo-barvy.py`):** 14 pohádkových barev + `mesicni` (350 WebP). Během kontroly se u F3 a F4 v `pulnocni` objevil drobný rozdíl odstínu víčka proti bílé tváři; opraveno rozšířením `white` prahu pro F3 a F4 na `(0.84, 0.90, 0.065, 0.078)`.
- **Kontroly:**
  - `python3 scripts/hnizdo-vyrazy.py modrinka --barvy`: 110 výrazů, 30 obrázků, 5 masek scény — **0 nálezů**.
  - `python3 scripts/hnizdo-ochrana.py modrinka --vypis`: 16 míst — **0 chyb, 0 výjimek** (oči ≤ 0,3 %, zobák ≤ 0,2 %, nohy ≤ 1,2 %, obrys ≤ 4,9 %).
  - Vizuální kontrola 2× kontaktních archů (oči, křídla, všechny barvy) bez vad.
