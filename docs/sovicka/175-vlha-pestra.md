## 175. Vlha pestrá: druhý pták z rozšíření českých ptáků (29. 12. 2026, schéma 130)

Druhý druh ze seznamu ptáků vyskytujících se v ČR (celkem 113 druhů v `nest.js`, 80 druhů s přírodním vejcem v Atlasu vajec):

- **Vlha pestrá** (`vlha`, *Merops apiaster*) — vzácný pták (`tier: 'vzacne'`, `bird: true`, `g: 'f'`, `wings: true`, `paint: true`, `sink: [0, 0, 0, 0.03, 0.03, 0.06]`), kód karty `VLP`, talent **Duhový letec** (přinese misku s brouky a 2 peříčka), oblíbené jídlo larvy / kobylky a hračka pírko na proutku.
- **Přírodní vejce (`vejce-prirodni-vlha`):** téměř kulaté, lesklé čistě bílé vejce kladené na konec hluboké nory v písčité stěně (asi 2,6 × 2,2 cm, 5–7 vajec, asi 20 dní).
- **Karetní duel (`duel-katalog.js`, `duel-kroky.js`):** vzácná karta za 3 peříčka, `4/3`, vlastnost **První úder** (`first`), skupina `ptak`. V simulaci `node scripts/duel-sim.js 60000` dosáhla **51,9 %** výher (12 664 balíčků). Od 29. 12. 2026 má `3/3` (49,7 %, oddíl 178), po přidání pětice vycházela nad 53 %.
- **Obrázky a přebarvení:** viz [docs/obrazky/135-vlha-pestra.md](../obrazky/135-vlha-pestra.md). Všech 10 zdrojových obrázků vygenerováno přes vestavěný nástroj Antigravity `generate_image` (0 Kč z externího Gemini API); výrazy F1–F5 složeny procedurálně přes `scripts/hnizdo-vyrazy.py` (`VSE`) s tmavým víčkem v černém pásku přes oko, barvy přes `scripts/hnizdo-barvy.py`.
- **Kontroly:** `python3 scripts/hnizdo-vyrazy.py vlha --barvy` (110 výrazů, 30 obrázků, 5 masek scény — 0 nálezů), `python3 scripts/hnizdo-ochrana.py vlha --vypis` (15 míst — 0 chyb, 0 výjimek), `duel-portrety.py`, `vejce-obrys.py`, `vejce-nater.py`.
- **Databáze (schéma 130):** `supabase/aktualizace-129-na-130.sql`, `supabase/schema.sql`, `app.js` (`REQUIRED_SCHEMA = 130`).
