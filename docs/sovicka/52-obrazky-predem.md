## 52. Rychlejší obrázky: mezipaměť, která přežije nasazení, a stahování předem (14. 12. 2026)

Hráč hlásil, že okna s obrázky se při prvním otevření dlouho načítají, pak už je to dobré.

**Příčina.** Obrázky mimo základ aplikace (`APP_SHELL` v `sw.js`): Hnízdo `icons/hnizdo/` (asi 100 MB v 1 600 souborech),
podklady karet `icons/karty/`, `icons/doplnky/` a písma karet `fonts/`. Service worker je ukládal do mezipaměti verze
(`CACHE_NAME`), kterou každé nasazení (i několikrát denně) smazalo. Navíc každý obrázek nejdřív čekal na síť (`networkFirst`,
na slabém signálu až 4 s). Každé okno s obrázky se tak po každé aktualizaci stahovalo znovu.

**1. Mezipaměť obrázků** (`sw.js`, `IMAGE_CACHE = 'mudrlant-obrazky-v1'`):
- Obrázky a písma mimo základ aplikace (`.webp`, `.png`, `.jpg`, `.gif`, `.svg`, `.avif`, `.woff2` a další) jdou do vlastní
  mezipaměti, kterou nasazení nemaže (`activate` ji nechá stejně jako malé karty alba `mudrlant-album-*`).
- Uložený obrázek se vrátí hned, bez čekání na síť. Poprvé se stáhne ze sítě a uloží se na pozadí (stránka ho dostane hned).
- Ověření: `activate` zapíše čas nasazení (`sw-nasazeno`). Obrázek uložený před posledním nasazením se při použití jednou na
  pozadí ověří u serveru (`cache: 'no-cache'`, nezměněný vrátí jen krátké 304) a uloží s novým časem (`x-mudrlant-ulozeno`).
  Překreslený obrázek se tak ukáže nejpozději při dalším otevření okna po nasazení.
- Přechod: obrázky, které starší verze uložila do své mezipaměti, se při prvním nasazení přenesou (bez času uložení, takže se
  jednou ověří), než se stará mezipaměť smaže. Hráč je tedy nestahuje znovu.
- Nejvýš `IMAGE_MAX` = 3 000 souborů. Každých 100 uložení se smažou ty nejdéle neověřené (pořadí uložení v mezipaměti).
- Přihlašovací stránka Wi-Fi (HTML místo obrázku) ani chyba se neuloží. Bez internetu se vrátí uložený obrázek.
- Jiný název `IMAGE_CACHE` (třeba `-v2`) celou mezipaměť obrázků při dalším nasazení smaže.
- Adresa s parametry (otisk `?v=…`) se hledá přesně (22. 12. 2026). Obrázek, který kód klade přesně na výřez (přední vrstvy
  domovů a krmítka, `nest-domovy-ui.js` `frontSrc`), nese výřez v adrese. Po změně výřezu se tak stáhne nový soubor hned a starý
  se nevtěsná do nového místa (šev přes list v louce, oddíl 72). Adresa bez parametrů hledá jako dřív bez ohledu na ně.

**2. Obrázky Hnízda předem** (nový modul `nest-predem.js`, spouští ho `nest-ui.js` při založení ovladače):
- 4 s po spuštění, až prohlížeč nemá co dělat (`requestIdleCallback`), se po 3 naráz s nízkou prioritou stáhnou obrázky, které
  okna Hnízda ukazují nejčastěji. Pořadí:
  1. tvorové a vejce doma (tělo, výrazy, mrknutí, křídla, masky scény, u vejce masky barvy) a pozadí míst pro denní dobu,
  2. předměty (Tržnice, Zásoba, záložky pod scénou),
  3. pozadí Sovího lesa (je-li v něm někdo) a sovy v lese,
  4. vejce ve skladu a čekající vejce.
- Nejvýš 300 adres. Neběží bez Hnízda, při úspoře dat (`saveData`) ani na 2G. Se stejným seznamem nejvýš jednou za den
  (`localStorage` `mudrlant.hnizdo-predem` = den a otisk seznamu).
- Stažené obrázky uloží service worker do mezipaměti obrázků (bod 1). Okno je pak ukáže hned.
- V automatických testech v prohlížeči (`navigator.webdriver`) neběží, ať neměří cizí provoz; zkouška ho zapne přes
  `window.__mudrlantPredem`.

**Testy**: `tests/nest-predem.test.js` (seznam adres, všechny soubory existují, stahování po 3, otisk) a `tests/e2e.test.js`
(mezipaměť obrázků přežije nasazení, přenos ze starší mezipaměti, jedno ověření po nasazení, bez internetu; stahování předem
po spuštění s vejcem doma a týž den podruhé už ne).

### Překreslený obrázek hned nový (22. 12. 2026)

Hlášení hráče: astrální wyverně se při úsměvu přebarvila hlava, i když oprava byla den nasazená. Telefon měl v mezipaměti obrázků
starou vrstvu. Service worker ji po nasazení ukázal a novou stáhl až na pozadí, takže každá oprava obrázku byla vidět až napodruhé.

- Při nasazení vznikne `obrazky.bin` (`scripts/precache-manifest.js` `imageList`): otisky všech obrázků a písem mimo `APP_SHELL`,
  4 bajty na soubor (první 4 bajty SHA-1 z „cesta\nobsah“, seřazené), v čele otisk názvu verze. Asi 27 tisíc souborů = 107 kB.
- Service worker ho stáhne při instalaci (`installImageList`; selhání instalaci neshodí). Uložený obrázek z doby před posledním
  nasazením se jednou porovná se seznamem (`sameImage`): nezměněný se ukáže bez sítě (dřív dotaz na server u každého obrázku),
  překreslený se hned stáhne. Bez internetu nebo když síť nestihne `NETWORK_WAIT`, poslouží uložený a nový se doplní.
- Bez seznamu (vývoj, chyba stahování, seznam jiné verze) platí dřívější ověření na pozadí. Hlídá `tests/sw.test.js`.

### Uložený obrázek hned: konec procházení celé mezipaměti (23. 12. 2026)

Hlášení hráče: většina obrázků se načítá postupně a někdy to trvá. Měření na skutečné aplikaci (telefon 390×780, procesor
zpomalený 4×, síť 20 Mb/s, 2 900 uložených obrázků) ukázalo, že za to většinou nemohl internet. Hnízdo mělo podruhé všech
38 obrázků v telefonu, ze sítě nestahovalo nic, a poslední se přesto ukázal až za 2,7 s.

**Příčina.** Service worker hledal uložený soubor s možností `ignoreSearch`. Prohlížeč pak nejde po klíči, ale projde všechny
záznamy v mezipaměti, a to u každého obrázku zvlášť. Čím víc hráč hrál, tím bylo vše pomalejší.

**Oprava** (`sw.js`): soubory základu (`APP_SHELL`) i obrázky se hledají přesnou adresou. `ignoreSearch` zůstal jen jako poslední
možnost bez internetu. Hlídá to `tests/sw.test.js`.

| Obrazovka, vše uložené v telefonu | dřív | teď |
|---|---|---|
| Hrát (22 obrázků) | 433 ms | 181 ms |
| Postup (16) | 338 ms | 142 ms |
| Hnízdo (30 až 38) | 2 738 ms | 670 ms |
| jeden obrázek v Hnízdě (medián) | 767 ms | 10 ms |

