## 105. Okna po návratu do Hnízda a pár, který drží pohromadě (24. 12. 2026)

Opravy z kontroly Hnízda (místa a přechody tvorů).

### Pár v lese

- **Chyba:** tvor, kterému hráč nevybral větev (`pe` -1), sedí na první volné. Když z lesa odešel kdokoli před ním (domů, do divočiny, na
  Burzu), všichni za ním se o místo posunuli a pár na sousedních větvích se rozpadl. Námluvy pak běžely znovu od začátku.
- **Oprava** (`nest-par.js` `keepPerch`): při vzniku páru si oba zapamatují větev, na které sedí. Platí i pro pár, který už je. Čas výběru
  (`peAt`) se posune jen o pár jednotek: při sloučení přebije starý stav bez větve, výběr hráče ho přebije vždy. Starší verze aplikace
  poli rozumí. Dvě zařízení, která viděla pár na jiných větvích, vyberou po sloučení stejně.
- Ostatním tvorům se větev nezapisuje, sedají si na první volnou jako dřív.
- **Testy:** `tests/nest-par.test.js`.

### Pravdivé texty

- **Vzít domů** (profil dospělého v lese, Další; `nest-profile.js` `bringText`): když na všech místech bydlí dospělí, text řekne, kdo místo
  uvolní: „Vrátí se do hnízda. Beta odtud odejde do Sovího lesa.“ S víc obsazenými hnízdy „Vybereš si, kam půjde. Kdo tam teď bydlí, odejde
  do Sovího lesa.“ Kdo by odešel, říká `Nest.bringSwap`. Totéž zopakuje i zpráva po návratu.
- **Vypustit** (potvrzení, `nest-les-ui.js` `rolesLost`): u parťáka a strážce hnízda okno napíše, že o ně hráč přijde.
- **Testy:** `tests/nest-okna-navrat.test.js`.
