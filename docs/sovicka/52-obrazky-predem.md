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
- Nejvýš `IMAGE_MAX` = 6 000 souborů (do 23. 12. 2026 3 000). Každých 100 uložení se smažou ty nejdéle uložené.
- Přihlašovací stránka Wi-Fi (HTML místo obrázku) ani chyba se neuloží. Bez internetu se vrátí uložený obrázek.
- Jiný název `IMAGE_CACHE` (třeba `-v2`) celou mezipaměť obrázků při dalším nasazení smaže.
- Adresa s parametry (otisk `?v=…`) se hledá přesně (22. 12. 2026). Obrázek, který kód klade přesně na výřez (přední vrstvy
  domovů a krmítka, `nest-domovy-ui.js` `frontSrc`), nese výřez v adrese. Po změně výřezu se tak stáhne nový soubor hned a starý
  se nevtěsná do nového místa (šev přes list v louce, oddíl 72). Adresa bez parametrů hledá jako dřív bez ohledu na ně.

**2. Obrázky Hnízda předem** (modul `nest-predem.js`, spouští ho `nest-ui.js` při založení ovladače): popis platné verze je níž
v části „Obrázky předem, verze 2“. První verze (14. 12. 2026) stahovala nejvýš 300 adres po třech, jednou denně podle otisku seznamu.

**Testy**: `tests/nest-predem.test.js` (pořadí skupin, úplnost `COMMON`, všechny sestavené adresy existují, připojení, jen chybějící,
stahování po 3 a 6, práce v klidu), `tests/sw.test.js` (otisk v hlavičce, nezměněný se nepřepisuje, obnova překreslených a smazání 404
jednou za verzi), `tests/e2e.test.js` (mezipaměť přežije nasazení, stahování předem se skutečným service workerem: podruhé jen chybějící,
na mobilních datech jádro, úspora dat a hráč bez Hnízda nic) a `tests/e2e-nest-album.test.js` (malé karty nakreslené v klidu).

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

### Obrázky předem, verze 2 (23. 12. 2026)

Přání hráče: klepnout a mít vše už načtené. Po opravě výš zbývalo, že se při prvním otevření okna obrázky teprve stahovaly
(Hnízdo 28 souborů, Album 61, Tvor v lese a les 26, okno Mudrlanta 31), a album si malé karty teprve kreslilo.

**Co se stáhne** (`nest-predem.js` `groups`, pořadí důležitosti; tučné = jádro, stáhne se i na mobilních datech):
1. **tvorové a vejce doma**: tělo, výrazy, křídla, masky, vrstvy nátěru, scéna, přední okraj pelíšku a nepořádek; u nově získaného
   vejce i vrstvy tří návrhů z okna nátěru (`realOffers` je dané stavem, takže se ví předem),
2. **společné obrázky oken** (`COMMON`: ikony, textury, album, atlas, Burza, balíčky) a přechod do lesa,
3. **scény všech míst, která hráč má** (cedulky v Hnízdě), 4. **předměty**, 5. **pozadí lesa a těla tvorů v lese**,
6. podklady a písma stylů karet, které hráč v albu má (`Card.styleFiles`), 7. výrazy a křídla tvorů v lese, 8. vejce ve skladu,
9. ikony okna Mudrlanta (`MudrlantOwl.iconFiles`), 10. scény na další denní dobu.

**Pravidla**
- Start 2,5 s po spuštění, až prohlížeč nemá co dělat. Po návratu do aplikace znovu, když od posledního stažení uběhlo 30 minut.
- Stahuje se jen to, co v mezipamětech telefonu chybí (`missing` podle adres), takže od druhého spuštění skoro nic.
- Čeká, až stránku ovládá service worker (první spuštění): bez něj by se stažené neuložilo. První verze na to nemyslela.
- Wi-Fi: nejvýš 1 500 adres po 6 naráz. Mobilní data a 3G: jen jádro, nejvýš 300 adres po 3. Úspora dat a 2G: nic. iPhone a počítač
  typ připojení neprozradí, berou se jako Wi-Fi.
- Po klepnutí stahování 1,2 s počká, ať má linku okno, které hráč otevřel. Kdo nemá Hnízdo, nestahuje nic.
- Na konci (jen na Wi-Fi) dostane service worker zprávu `obrazky-obnov`: uložené obrázky, které nová verze překreslila, stáhne znovu,
  smazané (404) odstraní, jednou za verzi. Uložený obrázek nese otisk v hlavičce `x-mudrlant-otisk`, takže se nepočítá znovu
  a nezměněný se nepřepisuje.
- Nový soubor `ikona-*`, `album-*`, `atlas-*`, `burza-*`, `textura-*`, `ozdoba-*`, `balicek-*` patří do `COMMON` (hlídá test).

**Malé karty alba v klidu.** První otevření alba kreslilo každou kartu plátnem v plné velikosti. Teď se chybějící malé karty (nejvýš 12
najednou, `cardsAhead` v `nest-sbirka-ui.js`) nakreslí předem do trvalé mezipaměti alba: jen v Hnízdě nebo hlavní nabídce bez okna, když
na telefon 3 s nikdo nesáhl, po jedné a jen na Wi-Fi. Kreslení běží na hlavním vlákně (na zpomaleném procesoru 0,2 až 0,6 s na kartu),
proto nikdy ne při hře.

**Měření** (telefon 390×780, procesor zpomalený 4×, síť 20 Mb/s s odezvou 60 ms, 37 tvorů, první otevření po spuštění):

| Okno | ze sítě dřív | teď | poslední obrázek dřív | teď |
|---|---|---|---|---|
| Hnízdo | 28 | 0 | 2 403 ms | 669 ms |
| Tržnice | 0 | 0 | 62 ms | 54 ms |
| Soví les | 18 | 0 | 527 ms | 396 ms |
| Tvor v lese | 22 | 0 | 2 541 ms | 787 ms |
| Album, první list karet hotový | 61 | 0 | 6,0 až 8,0 s | 0,2 až 0,7 s |
| okno Mudrlanta | 31 | 0 | 1 793 ms | 87 ms |

- U Hnízda je po 244 ms v okně všech 18 viditelných obrázků, zbytek do 669 ms je příprava lesa na pozadí, která není vidět. Na snímcích
  po 17 ms se scéna i cedulky ukážou naráz, dřív cedulky naskakovaly jedna po druhé ještě 0,4 s po scéně.
- Album je měřené po 40 s v aplikaci, stará a nová verze střídavě ve stejných podmínkách. Jen se staženými obrázky, bez karet
  nakreslených předem, trvá první list 3,7 s; hned po spuštění je nová verze stejně rychlá jako stará (6 až 10 s).
- Na stroji zatíženém dalším během (střídavě stará a nová, dvakrát): Hnízdo 2,4 až 2,6 s a teď 0,7 až 1,8 s, Tvor v lese 1,5 až 2,5 s
  a teď 0,8 s, okno Mudrlanta 0,3 až 0,4 s a teď 0,1 až 0,2 s. Ze sítě v nové verzi vždy nula.

| První spuštění stáhne | Wi-Fi | mobilní data | úspora dat |
|---|---|---|---|
| 37 tvorů | asi 640 souborů, 13 MB | asi 180 souborů, 6,2 MB | nic |
| nový hráč s vejcem | asi 205 souborů, 3,8 MB | asi 120 souborů, 2,8 MB | nic |
| bez Hnízda | nic | nic | nic |

Hraní to nezpomalí: během stahování trval cizí obrázek 71 ms (po dostažení 72 ms) a klepnutí na záložku 102 ms (96 ms).

**Co zůstává**: album otevřené dřív, než se karty stihnou nakreslit (hned po spuštění, na mobilních datech, po změně karty), kreslí jako
dřív. Obrázky mimo Hnízdo a základ aplikace (`icons/duel`, `icons/avatars`, erby) se předem nestahují.
