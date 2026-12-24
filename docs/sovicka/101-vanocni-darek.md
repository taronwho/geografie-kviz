## 101. Vánoční dárek od Mudrlanta: přílet, scéna a odhalení věc po věci (24. 12. 2026)

Přání uživatele 24. 12. 2026: „Stihneš ještě do 12 h udělat aby odeslané vánoční balíčky od mudrlanta přišly s nějakou speciální hezkou
vkusnou vánoční animací“ a „To odhalení by mělo být epické, jsou tam dost velké dárky“. Platí pro každý dárek ve Vánočním obalu
(`vanoce`, oddíl [34c](34c-rozbaleni-darku.md)), ostatní obaly mají okna beze změny. Scéna sama server nepotřebuje, schéma 106 jen hlídá, aby ji nedostala stará aplikace (101.5). Obrázky a prompty jsou
v `docs/obrazky/110-vanocni-darek.md`, modul je `vanocni-darek.js`, styly `.vd-*` v `src/input.css`.

### 101.1 Scéna

Štědrovečerní noc: zasněžená mýtina, stromeček se zlatou hvězdou a blikajícími světýlky, v dálce chaloupka, padá sníh. Je vždy noční,
i ve světlém režimu. Kryje celý telefon, na širokém displeji stojí uprostřed a do stran se vytrácí do tmavě modré. Dárek stojí ve sněhu
nad kartou s textem, takže ho dlouhá poznámka nezakryje (`layout`, proměnná `--vd-ground`).

### 101.2 Okno s dárkem na Dnes

Okno z oddílu [34b](34b-mudrlant.md) je u Vánočního obalu přes celou obrazovku. Mudrlant v červené čepici přiletí zleva s dárkem, nad
pasekou ho pustí a odletí, dárek dopadne do sněhu a pak poskakuje se světlem pod víkem. Dole je „Krásné Vánoce“, „Mudrlant ti poslal
balíček“, poznámka, kde dárek čeká, a tlačítka **Ukázat** a **Později** vedle sebe. Texty i pravidla, kdy se okno ukáže, jsou stejné.

### 101.3 Rozbalení po Přijmout

Kroky jsou v `data-unwrap` na okně `#nest-unwrap`:

| Krok | Co se děje | Délka |
| --- | --- | --- |
| `wait` | čeká se na obrázky scény | nejvýš 1,6 s |
| `fly` | přílet Mudrlanta, jen jednou za spuštění aplikace (když ho hráč neviděl v okně na Dnes) | 2,9 s |
| `shut` | dárek poskakuje, víko nadskakuje a zpod něj prosvítá světlo | 1,9 s |
| `loose` | nádech před otevřením | 0,4 s |
| `burst` | víko odletí, z krabice vyšlehne zlaté světlo a jiskry vyletí ke hvězdě na stromečku, ta se rozzáří | 1,45 s |
| `small` | peříčka a předměty vyletí z krabice jeden po druhém jako zlaté ozdoby s počtem | 1,25 s a 0,15 s za každou věc |
| `hero` | velké věci po jedné veprostřed v paprscích a s názvem | 1,65 s, poslední 2,9 s |
| `open` | „Krásné Vánoce“ a panel s celým obsahem jako u ostatních obalů, dál sněží, **Hotovo** | do klepnutí |

- **Pořadí velkých věcí**: pomůcky (víc druhů naráz), balíčky karet, karty (víc než dvě naráz), tvorové a nakonec vejce od běžného po
  legendární. Super vzácné vejce má fialové paprsky, legendární zlaté, poslední věc dostane navíc tři ohňostroje jisker.
- **Nic se neprozradí**: u vejce je jen vzácnost („Super vzácné vejce“) a „Co se z něj vylíhne, ukáže až líhnutí.“, u mláděte ne barva
  dospělého.
- **Klepnutí** přeskočí na další krok, z čekání rovnou na otevření. Escape skočí na obsah a pak okno zavře.
- Balíček s jedenácti druhy věcí, třemi pomůckami a vejcem se rozbalí asi za 14 s.

### 101.4 Bez pohybu, bez sítě, výkon

- `prefers-reduced-motion`: scéna stojí, sníh je jeden nakreslený snímek a po chvíli se ukáže obsah. V okně na Dnes dárek rovnou stojí pod
  stromečkem.
- Obrázky (asi 150 kB) nejsou v precache. Jakmile server řekne, že dárek ve Vánočním obalu čeká, stáhnou se předem (`preload` z
  `gift-notice.js`). Když se krabice nebo víko nenačte, ve scéně stojí obrázek obalu, a když se nenačte nic, zůstane tmavě modré pozadí se
  sněhem.
- Sníh, jiskry a kometu kreslí jeden canvas (nejvýš dvojnásobné rozlišení, 110 vloček a 420 jisker) a zastaví se, jakmile okno zmizí.

Rozbalení teď dobarví i namalované běžné vejce (`tint`), dřív bylo v okně rozbalení šedé u všech obalů.

### 101.5 Dárek až pro aplikaci, která scénu umí (schéma 106)

Přání uživatele 24. 12. 2026: „Nebylo by možné aby balíček prošel s novou animací až potom co se hráčovi načte nová verze aplikace, byli by
škoda aby o to přišel“.

- Aplikace posílá do `nest_gift_inbox(p_app)` číslo `GIFT_APP` (`social.js`, teď 1). Starší aplikace volá `nest_gift_inbox()` bez čísla,
  tedy 0. `nest_gift_wrap_app(obal)` říká, jaké číslo obal potřebuje (Vánoční 1, ostatní 0).
- **Stará aplikace** dostane místo dárku zástupce: vlastní id, obsah jen 1 peříčko a poznámku „Překvapení ještě balím. Zavři okno a chvilku
  počkej, aplikace se sama načte znovu a dárek tu bude.“ Skutečný obsah v odpovědi není. Přijmout ani odmítnout zástupce nejde
  (`nest_gift_wait_check`), hráč uvidí „Dárek se otevře až v nové verzi aplikace“ s návodem. Nová verze se stahuje na pozadí a aplikace se
  sama načte, jakmile hráč zavře okno.
- **Pojistka**: tři dny po doručení dostane dárek i stará aplikace, aby o něj nikdo nepřišel.
- **Až přibude další obal s vlastní scénou**: zvýšit `GIFT_APP` a obalu dát stejné číslo v `nest_gift_wrap_app` (nová verze schématu).
- Nová aplikace proti databázi bez schématu 106 zavolá schránku bez čísla a funguje jako dřív.

Testy: `tests/sql-nest-darek-uprava.test.js` (zástupce, přijetí, tři dny), `tests/vanocni-darek.test.js` (scéna, pořadí, kroky, přeskočení, okno na Dnes) a `tests/e2e-nest-mudrlant.test.js` (kroky v prohlížeči,
okno na Dnes, 360×640 světle a tmavě, 390×780 tmavě).
