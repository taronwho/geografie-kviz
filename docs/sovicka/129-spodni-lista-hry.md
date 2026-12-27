## 129. Spodní lišta u Hádej a Na mapě nemizí (27. 12. 2026)

Přání uživatele 26. 12. 2026: „U her Na mapě a Kde jsem zmizí spodní lišta.“

**Příčina:** `placeBar` v `app.js` lištu schová, když by se s ní obsah nevešel o pár pixelů. Úvod Hádej, kde jsem se s ní nevešel na 390×780, 360×640 ani 360×600, závěr výpravy Na mapě na výškách 680 až 720 px. Výsledek hádanky (obě hry Hádej) lištu neměl vůbec.

- **Úvody Hádej a Na mapě a závěr výpravy** (`KEEP_BAR`): lišta je vidět vždy. Když se obsah nevejde, dostane obrazovka třídu `s-listou-tesno` (`src/input.css`): nižší obrázek, menší mezery, bez drobné poznámky o XP. Teprve na opravdu malém displeji (320×568, 360×600) se obsah o kousek posouvá.
- **Hra Na mapě a Hádej, kde jsem** (`MAP_PLAY`): na displeji nad 770 px je lišta vidět i při hře. Rozehraná výprava i hádanka se ukládá a po návratu pokračuje, takže klepnutí na lištu nic nezahodí. Na nižším displeji má přednost mapa. S otevřenou klávesnicí je displej nízký, lišta tedy ustoupí i jí.
- **Výsledek hádanky** (`[data-hadej="done"]`): lišta je vidět, když pod ní zbude aspoň 5,5 rem na seznam nápověd nebo stop (na 360×640 u delšího výsledku ustoupí).
- Ostatní hry beze změny: během odpovídání lišta není (Váhy, Seřaď to, Skládačka, Hádej, co jsem, Kvíz dne).

**Testy:** `tests/e2e-hadej.test.js` (úvod, hra a výsledek obou her na pěti velikostech), `tests/e2e-mapa-hra.test.js` (otázka, výsledek místa, závěr a úvod s rozehranou výpravou na 360×640 a 390×780).
