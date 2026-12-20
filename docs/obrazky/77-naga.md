## 77. Hnízdo – legendární tvor Nága a Nefritové vejce (č. 2187–2213)

**Stav: vytvořeno, zapojeno (19. 12. 2026).** Legendární tvor (`docs/sovicka/60-naga.md`): **Nága** (čistě zvířecí podoba z klasické indické a jihovýchodní asijské mytologie) z **Nefritového vejce** (`vejce-nefritove`) se speciálním vzorem dospělé **Chrámová** (`chramova`).

### Zdroje a postup

- **Dospělá Nága (`hnizdo-naga-5.png`)**: vygenerováno přes standardní Gemini API (`gemini-3.1-flash-lite-image`, poměr 1:1, cca **0,80 Kč**). *(Pro srovnání vznikl i 1 nepoužitý náhled half-human verze, cca **0,80 Kč**, ale pro jednotný styl Hnízda byla vybrána čistě zvířecí verze.)*
- **Batch #1 (`batches/2m2zfexhrdjvckt51hvbnhoi16cqwx1x9cho`, 9 obrázků, cca 3,55 Kč)**: `vejce-nefritove.png`, fáze 1–4 (`hnizdo-naga-{1..4}.png`) + 4 výrazy dospělé (`hnizdo-naga-5-{zavrene,stastne,smutne,velke}.png`), 9/9 úspěšných na první pokus.
- **Batch #2 (`batches/bmqzsb76pkj7pncqguavh505gh4v5r4kzina`, 17 obrázků, cca 6,65 Kč)**: všech 16 výrazů fází 1–4 (`hnizdo-naga-{1..4}-{zavrene,stastne,smutne,velke}.png`, `frac>30` jen 0,51 %–1,14 %) + legendární vzor dospělé **`hnizdo-naga-5-chramova.png`**, 17/17 úspěšných na první pokus.
- **4 výrazy Chrámové (`barvy/hnizdo-naga-5-{zavrene,stastne,smutne,velke}-chramova.png`)**: vygenerováno paralelně přes standardní Gemini API (`gemini-3.1-flash-lite-image`, cca **3,20 Kč**), aby měla tmavá obsidiánová víčka místo tyrkysových.
- **Celková cena obrázků:** cca **15,00 Kč** (včetně porovnávacího náhledu a vlastních očí Chrámové).
- **Přebarvení (`scripts/hnizdo-barvy.py naga`):** pravidlo `hue: [(135, 225)], cmin: 0.05, lmin: 0.22, iris: (0.1, 0.55)` — přebarví tyrkysovo-smaragdové šupiny a kobří límec (13 barev u dospělé, 12 nádechů u fází 2–4), zatímco zlatá korunka, krémové bříško, korálové drahokamy a tmavý obrys zůstanou.

| č. | Soubor | Co | Původ |
| --- | --- | --- | --- |
| 2187 | `vejce-nefritove.png` | Nefritové vejce se zlatými žilkami | Gemini Batch #1 `inlineData` |
| 2188–2191 | `hnizdo-naga-{1..4}.png` | 4 růstové fáze od mláďátka po dospívající | Gemini Batch #1 `inlineData` |
| 2192 | `hnizdo-naga-5.png` | dospělá Nága | Gemini `gemini-3.1-flash-lite-image` |
| 2193–2196 | `hnizdo-naga-5-{zavrene,stastne,smutne,velke}.png` | výrazy dospělé | Gemini Batch #1 `inlineData` |
| 2197–2212 | `hnizdo-naga-{1..4}-{zavrene,stastne,smutne,velke}.png` | výrazy fází 1–4 | Gemini Batch #2 `inlineData` |
| 2213 | `barvy/hnizdo-naga-5-chramova.png` | legendární vzor dospělé (Chrámová) | Gemini Batch #2 `inlineData` |
| 2214–2217 | `barvy/hnizdo-naga-5-{zavrene,stastne,smutne,velke}-chramova.png` | vlastní obsidiánové oči Chrámové | Gemini `gemini-3.1-flash-lite-image` |
