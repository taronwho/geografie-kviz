## 118. Seřaď to: Mudrlantova knihovna přes Gemini (č. 4987–4989)

26. 12. 2026, Gemini-obrazky, model `lite` v 1K, `generate_image`, každý napoprvé, asi 0,034 $ za obrázek. Zdroje `branding/razeni/`,
převod `scripts/razeni-art.py` → `icons/razeni/`.

| č. | soubor | co to je | předloha |
|---|---|---|---|
| 4987 | `knihy.jpg` | sedm hřbetů kožených knih → `kniha-0` až `kniha-6` | bez |
| 4988 | `knihovnik.jpg` | Mudrlant knihovník se stohem knih → `knihovnik`, `knihovnik-hlava` | `icons/uvody/serad-to.webp` |
| 4989 | `knihovna.jpg` | prázdná ořechová skříň zepředu → `knihovna` (rám i vnitřek) | bez |

Prompty (zkráceně):

- 4987: Game UI asset sheet: exactly 7 antique leather-bound books lying flat, stacked vertically with gaps, only each book's spine visible,
  raised bands and thin gold lines near both ends, large smooth empty middle, burgundy red, navy blue, forest green, chocolate brown, deep purple,
  dark teal, dark rust orange, no text, pure flat white background.
- 4988: The owl mascot as a cozy old librarian with small round golden reading glasses, burgundy velvet cap and vest, hugging a stack of antique
  books on a wooden desk, candle-lit old library, dark empty right side. No raised wings. No text.
- 4989: The inside of an empty antique walnut wooden bookcase cabinet seen exactly from the front, carved frame with thin gold inlay and gold leaf
  corners, warm light inside, empty, no books, no text.

Řezy pro border-image: kniha 150 vlevo a 36 vpravo (celá výška), skříň 102 ze všech stran.

Přebarvení ve skriptu (26. 12. 2026, bez generování): zelená `kniha-2` je okrová, tyrkysová `kniha-5` grafitová a ze zelené vznikla smaragdová
`kniha-ok` pro knihu na správném místě.
