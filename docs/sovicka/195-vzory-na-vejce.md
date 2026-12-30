## 195. Vzory na vejce: základní zdarma, další za peříčka nebo za hraní (30. 12. 2026, schéma 140)

Přání uživatele: hezčí vzory nátěru, základní má každý, další si hráč koupí jednou a používá je napořád na všech svých vejcích. Modul `nest-vzory.js` (logika) a `nest-vzory-ui.js` (okno Vzory na vejce v Tržnici, záložka Vejce).

| Skupina | Jak se získá |
| --- | --- |
| 5 základních (hladké, kropenaté, pruhované, puntíkaté, vlnkované) | má každý |
| 20 malovaných | za 120, 250 nebo 400 peříček |
| 12 luxusních v plných barvách | jen koupí za 800, 1 200 nebo 2 000 peříček |
| 16 vzorů okruhů | 150 poznaných položek v okruhu (4. hvězdička Mistrovství), koupit nejdou |
| 4 vzory z truhly | náhodně z truhly, koupit nejdou |

- **Cena nátěru:** první nabarvení je zdarma. Změna vzoru na vlastněný nestojí nic, platí se jen změna barvy (20 peříček běžné vejce, 40 vzácné).
- **Zápis:** vlastněný vzor je klíč `vzor|<id>` ve `state.g`, takže se při spojení dvou zařízení nikdy neztratí ani nesečte.
- **Vzor na vejci, které už ho má,** zůstává i bez vlastnictví (starší vejce, dárky).
- **Server:** tvary `ovalne-<id>` v `nest_admin_catalog`, `nest_market_find` přijme delší seznam vajec.

Obrázky a prompty: `docs/obrazky/147-malovane-vzory.md`.
