## 75. Hnízdo – vzácný tvor ještěrka obecná přes Gemini Batch API (č. 2134–2158)

**Stav: vygenerováno přes Batch API, zapojeno (19. 12. 2026).** Vzácný tvor (`docs/sovicka/57-jesterka.md`): **ještěrka obecná** (*Lacerta agilis*) ze vzácného vejce.

### Důležité zjištění: Batch API bere předlohy

Obal `submit_image_batch` v `gemini-obrazky-v2.zip` posílal jen textové prompty, ale samotné **Gemini REST Batch API** (`models/gemini-3.1-flash-lite-image:batchGenerateContent`) přijímá i **`inlineData` referenční obrázky** přímo v `inlinedRequests` (do 20 MB celkového požadavku). Celá ještěrka tak vyšla na **poloviční cenu** a každá dávka doběhla za 2 až 3 minuty.

### Přehled a cena (kurz cca 23 Kč / 1 USD)

- **Dospělá (č. 2134):** běžné volání `gemini-3.1-flash-lite-image`, cca **0,80 Kč**.
- **Vlna 1 (batch `batches/coyvxubnw3jx6hr3ahe3km5nyitcbzr5srj5`, 8 obrázků):** fáze 1–4 a 4 výrazy dospělé, cca **3,10 Kč** (všechny 8/8 uspěly; fáze 3 přegenerována ve vlně 2 kvůli tmavšímu pruhu na temeni).
- **Vlna 2 (batch `batches/tkm1pliuwh0o6iaxm3ne2njzb9o27ku9xm3y`, 13 obrázků):** nová fáze 3 (mezi fází 2 a 4) a 12 výrazů fází 1, 2 a 4, cca **5,10 Kč** (13/13 uspělo).
- **Vlna 3 (batch `batches/nemfwpo52fu5xlr9tjnsvqa8bnpgjhf1f0si`, 4 obrázky):** 4 výrazy nové fáze 3, cca **1,55 Kč**.
- **Celková cena za celou ještěrku (25 obrázků + 1 oprava):** cca **10,55 Kč** (místo běžných cca 21 Kč).

| č. | Soubor | Co | Zdroj |
| --- | --- | --- | --- |
| 2134 | `hnizdo-jesterka-5.png` | dospělá ještěrka | `generateContent` Lite |
| 2135–2138 | `hnizdo-jesterka-{1..4}.png` | fáze 1–4 (fáze 3 opravená ve vlně 2) | Batch API `inlineData` Lite |
| 2139–2142 | `hnizdo-jesterka-5-{zavrene,stastne,smutne,velke}.png` | výrazy dospělé | Batch API `inlineData` Lite |
| 2143–2154 | `hnizdo-jesterka-{1,2,4}-{zavrene,stastne,smutne,velke}.png` | výrazy fází 1, 2, 4 | Batch API `inlineData` Lite |
| 2155–2158 | `hnizdo-jesterka-3-{zavrene,stastne,smutne,velke}.png` | výrazy fáze 3 | Batch API `inlineData` Lite |

Přebarvení do 14 pohádkových barev (včetně Měsíční a nádechů fází 2–4, bez křídel): `scripts/hnizdo-barvy.py jesterka` (`owl: True, paint: True, lmin: 0.22, cmax: 0.4, yellow: (380, 381)`).
