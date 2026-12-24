## 111. Hnízdo – 4 realističtí tvorové (havran polní, krkavec velký, kareta obrovská, chobotnice karibská) a jejich přírodní vejce přes Gemini (č. 4420–4540)

**Stav: vytvořeno, zapojeno (24. 12. 2026, schéma 107).** Čtyři noví realističtí tvorové s věrnými přírodními vajíčky (`vejce-prirodni-*`), 5 fázemi růstu, výrazy očí, roztaženými křídly (ptáci) a pohádkovým přebarvením (`paint: true`, včetně Měsíční):

- **Havran polní** (`havran`, *Corvus frugilegus*, `tier: 'bezne'`, `bird: true`, `wings: true`, dub) — *přírodní vejce* světle modrozelené s olivově hnědými tečkami (`g: 'C'`, `z: 'M'`).
- **Krkavec velký** (`krkavec`, *Corvus corax*, `tier: 'vzacne'`, `bird: true`, `wings: true`, dub) — *přírodní vejce* zelenavé s výraznými tmavohnědými skvrnami (`g: 'C'`, `z: 'L'`).
- **Kareta obrovská** (`kareta`, *Chelonia mydas*, `tier: 'vzacne'`, `reptile: true`, `wings: false`, `laguna`) — *přírodní vejce* dokonale kulaté matné pergamenově bílé jako pingpongový míček (`g: 'F'`, `z: 'L'`).
- **Chobotnice karibská** (`chobotnice`, *Octopus briareus*, `tier: 'vzacne'`, `bug: true`, `wings: false`, `laguna`) — *přírodní vejce* štíhlá průsvitná mléčně-perleťová kapsle (`g: 'G'`, `z: 'S'`).

*(Červenka obecná `cervenka` byla ve hře již dříve — oddíl 99.)*

### Model, dávky a cena

Vše generováno modelem **`gemini-3.1-flash-lite-image`** (1:1, 1K; Batch API ≈ 0,39 Kč/obrázek, jednotlivá oprava ≈ 0,80 Kč/obrázek):

- **Batch #1 (`batches/3ebpjr5zk37xj2p6281p2hx7wkz78zl24b47`, 8 obr., ≈ 3,12 Kč):** 4 dospělí (`hnizdo-*-5.png`) + 4 přírodní vejce (`vejce-prirodni-*.png`), 8/8 úspěšných.
- **Oprava tvarů vajec (2 obr., ≈ 1,60 Kč):** `vejce-prirodni-kareta.png` (dokonale kulaté) a `vejce-prirodni-chobotnice.png` (štíhlá symetrická průsvitná kapsle).
- **Batch #2 (`batches/nffdeu7uvczsdnmnn7dcclyavb7bioi50cbc`, 16 obr., ≈ 6,24 Kč):** fáze 1–4 všech 4 tvorů, 16/16 úspěšných.
- **Batch #2b (`batches/f5d47ga5tfxtzglgo6dtmxkct3a6l4ps4vqk`, 8 obr., ≈ 3,12 Kč):** přegenerování fází 3–4 všech 4 tvorů pro zřetelnější rozdíl růstu vůči dospělým, 8/8 úspěšných.
- **Batch #3 (`batches/q41i2wrbur5r2umasih81j465ox82o920u5n`, 88 obr., ≈ 34,32 Kč):** 80 výrazů očí (`zavrene`, `stastne`, `smutne`, `velke` pro F1–F5) + 8 snímků roztažených křídel (`havran` a `krkavec` F2–F5), 88/88 úspěšných.
- **Oprava křídel (1 obr., ≈ 0,80 Kč):** `hnizdo-krkavec-4-kridla.png` (roztažení křídel za tělem bez překrytí hlavy).
- **Celková cena:** **123 obrázků**, cca **49,20 Kč** (přibližně 2,14 USD při kurzu 23 Kč/USD).

### Zpracování, nátěry a přebarvení

- `scripts/hnizdo-art.py`: všechny 4 druhy v `SCENE_CREAM_FLOOD` a `HEAD_HOLE_FILL`; `havran`, `krkavec`, `kareta`, `chobotnice-4`, `chobotnice-5` v `WINK_MAIN_EYE`.
- `scripts/vejce-obrys.py`: zapsány obrysy všech 4 přírodních vajec do `nest-lihnuti-ui.js`.
- `scripts/vejce-nater.py`: vygenerovány podklady nátěrů do `icons/hnizdo/nater/` a zapsány do `nest-nater.js`.
- `scripts/hnizdo-barvy.py`: `havran` a `krkavec` (`dark: True`, `paint: True`), `kareta` (`hue: [(35, 145)]`, `paint: True`), `chobotnice` (`hue: [(155, 255)]`, `paint: True`); vizuálně ověřeno složení těl a zavřených víček přes všech 15 barev.
