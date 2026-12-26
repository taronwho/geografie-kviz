## 125. Roky před naším letopočtem: v datech astronomicky, na obrazovce jak se píšou (26. 12. 2026)

Do 26. 12. 2026 ukazovala aplikace většinu roků před naším letopočtem o rok menší (založení Říma 752 místo 753, smrt Caesara 43 místo 44).

- **Data témat** (`data/*.json`) mají roky astronomicky, jak je počítá Wikidata v SPARQL: rok 0 = 1 př. n. l., −43 = 44 př. n. l. Rozdíly let
  tak sedí i přes začátek letopočtu (Váhy, otázky na věk a dobu). Ověřeno proti letopočtům v popisech položek: 51 sedí po posunu o rok, bez posunu žádný přesný.
- **Zobrazení**: `formatYear` v `quiz-core.js` přes `eraYear` (−752 → „753 př. n. l.“). Roky dělitelné padesáti, a před rokem 1000 př. n. l.
  i deseti, jsou v datech zaokrouhlený odhad a ukážou se beze změny (−500 → „500 př. n. l.“). `yearFromEra` je opačný převod.
  Rozpětí v Historii a v otázkách na čas a pohlednice Hádej, kde jsem používají stejný převod.
- **Přibližné roky na desítky** po roce 1000 př. n. l. (Eurípidés kolem 480, Persepolis kolem 510) a ručně zapsané roky srovnal
  `scripts/oprava-pnl.mjs`. Po novém sestavení dat ho pusť znovu, opakované spuštění nic nezmění. Nejisté životopisy zůstaly vyřazené
  z otázek na čas (`ROUND_LIFE` v `time-questions.js`), u děl s „kolem“ se desítky neposouvají.
- **Rok, jak se píše** (−44 = 44 př. n. l.), mají jen orientační události na časových osách (`anchors`, `WORLD_EVENTS`) a vlastní data
  Řazení (`serad-zname.js`).
- Testy: `tests/quiz-core.test.js`, `tests/time-questions.test.js`, `tests/topics.test.js`.
