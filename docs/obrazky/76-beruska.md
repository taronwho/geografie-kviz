## 76. Hnízdo – super vzácný tvor beruška a Jantarové vejce (č. 2159–2184)

**Stav: vytvořeno, zapojeno (19. 12. 2026).** Super vzácný tvor (`docs/sovicka/59-beruska.md`): **slunéčko sedmitečné** (*Coccinella septempunctata*) s věrnou proměnou přes 5 fází (larva → větší larva → kukla → čerstvá žlutá bez teček → dospělá červená se 7 tečkami) a vlastním **Jantarovým vejcem** (`vejce-jantarove`).

### Zdroje a postup

- **Dospělá beruška (`hnizdo-beruska-5.png`)**: vygenerováno přes standardní Gemini API (`gemini-3.1-flash-lite-image`, poměr 1:1, cca **0,80 Kč**) se stylovými předlohami `branding/sova-original.jpg` a `branding/hnizdo/hnizdo-chameleon-5.png`.
- **Jantarové vejce (`vejce-jantarove.png`)**: 2 pokusy přes standardní Gemini API (`gemini-3.1-flash-lite-image`, cca **1,60 Kč**) — první verze měla klasický slepičí tvar, druhá verze má biologicky věrný protáhlý souměrný tvar elipsoidu (nahoře i dole stejně zaoblený zlatooranžový ovál bez teček).
- **Batch #1 (`batches/2zp6suk47fneajdxknqbrswjtzx9t3ig6baw`, 8 obrázků, cca 3,15 Kč)**: fáze 1–4 (`hnizdo-beruska-{1..4}.png`) + 4 výrazy dospělé (`hnizdo-beruska-5-{zavrene,stastne,smutne,velke}.png`), 8/8 úspěšných na první pokus.
- **Batch #2 (`batches/fz15yiotu9gg59760ghjedn1sja5y249yc27`, 16 obrázků, cca 6,25 Kč)**: všech 16 výrazů fází 1–4 (`hnizdo-beruska-{1..4}-{zavrene,stastne,smutne,velke}.png`), 16/16 úspěšných na první pokus (pixlová odchylka `frac>30` jen 0,47 %–1,91 %, bez hvězdiček v odlescích).
- **Speciální vzory dospělé (`hnizdo-beruska-5-zlatotecka.png`, `hnizdo-beruska-5-vitrazova.png`)**: vygenerováno přes standardní Gemini API (`gemini-3.1-flash-lite-image`, cca **1,60 Kč**); obě sedí na pixel na `hnizdo-beruska-5.png`, takže sdílejí čisté masky výrazů i `scena.webp`.
- **Celková cena obrázků:** cca **13,40 Kč** (včetně dvou epických vzorů dospělé).
- **Přebarvení (`scripts/hnizdo-barvy.py beruska`):** pravidlo `hue: [(0, 100), (345, 360)], cmin: 0.08, lmin: 0.28, iris: (0.1, 0.55)` — přebarví červené/žlutooranžové krovky, kuklu i oranžové skvrny larvy (13 pohádkových barev u dospělé, 12 nádechů u fází 2–4, bez `mesicni`), zatímco černé tečky, tmavá hlava, nohy, bílé skvrny na štítu a obrys zůstanou.

| č. | Soubor | Co | Původ |
| --- | --- | --- | --- |
| 2159 | `vejce-jantarove.png` | Jantarové vejce (biologicky věrný elipsoid) | Gemini `gemini-3.1-flash-lite-image` |
| 2160–2163 | `hnizdo-beruska-{1..4}.png` | larva, větší larva, kukla, čerstvá žlutá bez teček | Gemini Batch #1 `inlineData` |
| 2164 | `hnizdo-beruska-5.png` | dospělá červená beruška se 7 tečkami | Gemini `gemini-3.1-flash-lite-image` |
| 2165–2168 | `hnizdo-beruska-5-{zavrene,stastne,smutne,velke}.png` | výrazy dospělé | Gemini Batch #1 `inlineData` |
| 2169–2184 | `hnizdo-beruska-{1..4}-{zavrene,stastne,smutne,velke}.png` | výrazy fází 1–4 | Gemini Batch #2 `inlineData` |
| 2185–2186 | `hnizdo-beruska-5-{zlatotecka,vitrazova}.png` | speciální vzory dospělé (Zlatotečková, Vitrážová) | Gemini `gemini-3.1-flash-lite-image` |
