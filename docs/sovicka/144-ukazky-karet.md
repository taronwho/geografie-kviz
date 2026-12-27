## 144. Ukázky stylů karet ve výběrech (27. 12. 2026)

Hlášení uživatele: „Pořád mi trvá strašně dlouho než se načtou ty karty v režimu dárek od mudrlanta“. Výběr stylu karty ukazoval skutečné karty a každou z 215 si telefon musel celou nakreslit (1080 × 1512 bodů, podklady, písma), jednu po druhé. Do té doby bylo vidět jen prázdné místo s tvorem. Zmenšování ani trvalá mezipaměť ve vývojářském okně nepomohly: první kreslení bylo pomalé vždycky a jiný tvor znamenal kreslit znovu.

### 144.1 Jak to funguje
- `icons/karty/ukazky/<styl>.webp`: hotový malý obrázek stylu (200 × 280, dohromady asi 1,8 MB) bez tvora, místo jména „Jméno“. Načítá se líně, až když je dlaždice poblízku, a service worker si ho uloží.
- `nest-karty-ukazky.js`: `MISTA` = kam se na kartě kreslí tvor (v procentech karty), `html(styl, obrázek tvora)` = ukázka s tvorem v jeho barvě. Místo je v SVG, protože inline styly aplikace nedovolí. Tři styly tvora přebarvují (`BARVA`: noviny, linoryt, jantar), dělá to třída `hn-ukazka-<styl>`.
- **Výběr stylu v Od Mudrlanta** (Karta v dospělosti, Karta hned, Styl karty) i **Styl karty ve vývojářském okně** ukazují jen ukázky, nic se nekreslí. Skutečná karta je nahoře u vybraného stylu (Teď) a klepnutím se zvětší.
- **Ostatní malé karty** (Burza, dárky, výměny, dlaždice skládačky) ukážou hned ukázku a skutečná karta ji po nakreslení vystřídá.
- Póza karty na ukázkách není vidět, vybírá se na skutečné kartě (oddíl 143).

### 144.2 Nový nebo změněný styl
`node scripts/karty-ukazky.js` dodělá styly bez ukázky, `vse` nakreslí všechny znovu (asi 25 s), jde vypsat i jen některé. Kreslí je skutečný kód hry v prohlížeči, nic se neplatí. Místo tvora se změří samo (karta se nakreslí s průhledným a s plným čtvercem místo tvora), ručně jsou jen pas a noviny (`RUCNE`). Styl, který tvora přebarvuje a není v `BARVA`, skript ohlásí. Že má ukázku každý styl, hlídá `tests/nest-karty-ukazky.test.js`.
