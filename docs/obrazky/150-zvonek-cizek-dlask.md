## 150. Hnízdo – zvonek zelený, čížek lesní a dlask tlustozobý (ptáci z ČR): fáze 1–5, roztažená křídla a přírodní vejce (30. 12. 2026)

Podle seznamu [../sovicka/58-planovani-tvorove.md](../sovicka/58-planovani-tvorove.md) byli přes **Gemini REST Batch API** (`gemini-3.1-flash-lite-image`) vygenerováni tři další běžní čeští ptáci:
- **zvonek zelený** (`zvonek`, *Chloris chloris*),
- **čížek lesní** (`cizek`, *Spinus spinus*),
- **dlask tlustozobý** (`dlask`, *Coccothraustes coccothraustes*).

### Dávky Gemini Batch API a cena

| Dávka | ID | Počet | Vstupní tokeny | Výstupní tokeny | Celkem | Obsah |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `batch1` | `batches/kl3m7jvcfsdoivcjccmaqsdizd6fddiyktcl` | 6 | 12 473 | 8 936 | 21 409 | dospělí (`zvonek_5`, `cizek_5`, `dlask_5`) a 3 přírodní vejce |
| `batch2` | `batches/304rxqvbl2qtpwupdsy8cbrkztz6lvogpkct` | 12 | 17 393 | 17 633 | 35 026 | fáze F1–F4 všech tří ptáků |
| `batch3` | `batches/1sw5ryee9mekfjsee5q8f3fyedcnvrlwe2ju` | 12 | 16 488 | 17 771 | 34 259 | roztažená křídla F2–F5 |
| `batch3b` | `batches/2fmr9jbkmz4npx4cdmstdds4jcchrefpziz4` | 3 | 4 097 | 4 459 | 8 556 | opravy křídel (`zvonek_4`, `dlask_4`, `cizek_2`) |
| `batch3c` | `batches/7pxisvppot5x08w225gdsm5w1lhoo92bqtre` | 8 | 10 594 | 11 378 | 21 972 | opravy zmenšených/posunutých křídel (`zvonek_3,5`, `cizek_3,4,5`, `dlask_2,3,5`) |
| **Celkem** | **5 dávek** | **41** | **61 045** | **60 177** | **121 222** | 30 schválených + 11 oprav křídel (~0,39 Kč/obrázek, celkem ~16 Kč) |

### Normalizace, výrazy a masky
- **Pozadí a výřezy (`normalize_zcd.py`):** tmavé pozadí `#2d3034` vyčištěno šířením od rohů přes krémový lem (`dist < 28`), největší alfa komponenta ponechána bez RGB prahu (aby nezmizely tmavé modročerné letky dlaska). Výšky fází `349 / 408 / 456 / 497 / 539 px`, nohy `feet_cx = 511..512`, `feet_bot = 900`. Přírodní vejce `514×667` / `516×667` na šabloně pěnkavy (stojí svisle, užší konec nahoře, skvrny hlavně dole).
- **Zarovnání křídel:** `dlask` F2 a F5 z Batch 3c byly rovnoměrně zmenšené (~0,81×) — srovnány pomocí SIFT na oblasti hlavy (`scale ≈ 1,23`). Všechna křídla 12/12 mají `eyeMax = 0,00`, `eyeMean = 0,00`.
- **Výrazy (`scripts/hnizdo-vyrazy.py`):** všech 15 fází má 1 viditelné oko, vygenerováno 60 procedurálních výrazů (`zavrene`, `stastne`, `smutne`, `velke`). Pro `cizek-4/5` přidán `kuze_z` na olivové peří tváře (`(585, 468)` a `(588, 426)`, nejvýše `16,5` napříč všemi 16 barvami). Pro `cizek-2` a `zvonek-2` přidána výjimka do `SPECKS_KEEP` pro jemnou kresbu peří na světlé hrudi, kterou by jinak přepsalo `clean_layer`.
- **Obrys a maska scény (`scripts/hnizdo-art.py`):** všichni tři ptáci mají teplý hnědavý obrys světlejší než výchozí mez `120`. Do `LIGHT_OUTLINE` přidáno `170` pro `zvonek-1..5` a `cizek-1..5` a `190` pro `dlask-1..5`, funkce `scene_alpha` ve větvi `dark_any` nyní respektuje `limit` (i v `wing_frame`).
- **Mezery (`scripts/hnizdo-mezery.py`):** 19 bodů pro `cizek-1`, `cizek-3-kridla`, `cizek-5`, `cizek-5-kridla`, `dlask-2-kridla`, `dlask-4-kridla`, `dlask-5`, `dlask-5-kridla`, `zvonek-1`, `zvonek-2-kridla`, `zvonek-3`, `zvonek-3-kridla`, `zvonek-4-kridla`, `zvonek-5-kridla`.
- **Přebarvení a ochrana (`scripts/hnizdo-barvy.py`, `scripts/hnizdo-ochrana.json`):** vygenerováno 1 050 barevných WebP (`3 × 350`, u dlaska navíc maska `white` pro bílé pole na křídle).

### Kontroly
- `python3 scripts/hnizdo-mezery.py --kontrola zvonek cizek dlask`: **27 masek, 0 nevyříznutých mezer**.
- `python3 scripts/hnizdo-ochrana.py zvonek cizek dlask --vypis`: **48 míst u 3 druhů: 0 chyb, 0 výjimek** (nejvýše `10,3 %` u `zvonek 5 obrys mesicni`).
- `python3 scripts/hnizdo-vyrazy.py zvonek cizek dlask --barvy`: **Zkontrolováno 330 výrazů, lem 90 obrázků a 15 masek scény, nálezů 0**.
- `python3 scripts/vejce-obrys.py`: **184 vajec**; `python3 scripts/vejce-nater.py zvonek cizek dlask`: **93 druhů, 56 vzorů** (`cizek` a `dlask` přidány do `EVEN_RIM`).
