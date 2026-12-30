## 151. Hnízdo – křivka obecná, brkoslav severní a králíček obecný

*30. 12. 2026*

Tři noví běžní ptáci z ČR ze seznamu [`docs/sovicka/58-planovani-tvorove.md`](../sovicka/58-planovani-tvorove.md):
**křivka obecná** (`krivka`), **brkoslav severní** (`brkoslav`) a **králíček obecný** (`kralicek`).

## Generování přes Gemini Batch API

Všech **30 obrázků** vzniklo na první pokus bez jediné opravy přes model `gemini-3.1-flash-lite-image` (Batch API):

| Dávka | ID | Obsah | Vstup | Výstup | Celkem |
|---|---|---|---:|---:|---:|
| 1 | `batches/nvuxir2jqp896gb9fj3cio15rb6z5hdkn6dz` | 3× dospělý (`*_5`) + 3× přírodní vejce | 12 437 | 8 899 | 21 336 |
| 2 | `batches/x38h0scvhj8cogj2pgzdyzlne4parnzhzf77` | 12× fáze 1–4 (`*_1..4`) | 17 337 | 17 851 | 35 188 |
| 3 | `batches/8gkyl578aq7mhl5c0d251n9n2loi3box92kf` | 12× roztažená křídla (`*_2..5_kridla`) | 15 916 | 17 191 | 33 107 |
| **Celkem** | **3 dávky** | **30 obrázků** | **45 690** | **43 941** | **89 631** |

Odhadovaná cena celkem: **~11,5 Kč**.

## Normalizace a zpracování

- `normalize_kbk.py` vytvořil 30 čistých PNG v `branding/hnizdo/` se sjednocenými výškami `349–350 / 407–409 / 456–457 / 497 / 539 px` a vejci `514×667 px`.
- U `brkoslav_3` a `brkoslav_3_kridla` odstraněn 10px krémový vnější rámeček (`bg=[45, 48, 52]`).
- `scripts/hnizdo-vyrazy.py`: procedurální výrazy (`zavrene`, `stastne`, `smutne`, `velke`) pro všech 15 snímků (60 PNG). U `brkoslav-2..5` oči přesně zaměřeny mimo černou oční masku.
- `scripts/hnizdo-art.py`: `LIGHT_OUTLINE` `170` pro všechny 3 druhy; vygenerováno 147 ptačích WebP + 18 WebP vajec/skořápek (`icons/hnizdo` celkem 94,66 MB).
- `scripts/vejce-obrys.py`: 187 vajec do `nest-lihnuti-ui.js`.
- `scripts/vejce-nater.py krivka brkoslav kralicek`: 96 druhů, 56 vzorů do `nest-nater.js` (`brkoslav` 10,14 %, `kralicek` 3,96 %, `krivka` 3,76 %).
- `scripts/hnizdo-mezery.py`: 25 seedů v `MEZERY`, kontrola **0 nevyříznutých mezer**.

## Opravy po kontrole (30. 12. 2026)

- **Křivka** dostala zkřížený zobák (fáze 2–5, tělo i křídla), podle kterého se v přírodě pozná. Domalovaný ve zdrojích, bez generování.
- **Křídla křivky 4 a brkoslava 2–4** měla uříznutý a posunutý ocas, chybějící část je domalovaná. Z hrudi křivky 4 zmizel zbytek složeného křídla.
- **Brkoslav** má zavřené oko tmavé jako černá maska, dřív na něm byl béžový kotouč.
- **Nohy:** vyříznuté světlé mezery mezi nohama křivky a mladého brkoslava, souvislý dlouhý prst brkoslava 2–5 a králíčka 2.
- **Dlask 5 s křídly** (starší dávka) neměl ocas, je domalovaný podle těla.
- **Mladší dlask a zvonek s křídly** (starší dávka, opraveno z hotového těla bez generování): dlask 2 a zvonek 2 mají celý ocas, zvonek 2 jen jedno oko a celou hlavu, z hrudi dlaska 4 zmizel zbytek složeného křídla, vzdálené křídlo dlaska 3 a zvonka 4 navazuje na hruď.
- **Zadní prst čížka a zvonka 2–5** maska scény ukrajovala a nechávala jen tečku vedle nohy. `scripts/hnizdo-mezery.py` má nově tabulku `PRSTY` (mnohoúhelník, ve kterém se tenké kresbě bez obrysu vrátí krytí), stejně drží ocas čížka 2 s křídly.
- **Barvy šesti pěvců (dlask, zvonek, čížek, křivka, brkoslav, králíček)** jsou celé přegenerované. Místa očí a zobáků v pravidlech i v `scripts/hnizdo-ochrana.json` byla zapsaná ze zdroje děleného dvěma, jenže hotový obrázek je o 2 až 6 bodů níž (`hnizdo-art.py` tvora usazuje). Nad okem proto zůstával flek původní barvy, spodek zobáku se přebarvil a kontrola to neviděla, protože měřila stejně posunutá místa. **Souřadnice pro barvy a kontrolu se vždy odečítají z hotového `icons/hnizdo/hnizdo-<druh>-<fáze>.webp`.**
- Smutné oko chrání mnohoúhelník pod šikmým víčkem, víčko se přebarví s peřím. Dlask 5 má na tmavém křídle nižší práh, takže v barvách nemá kostičky, a černé hrdlo chrání vlastní mnohoúhelník.
