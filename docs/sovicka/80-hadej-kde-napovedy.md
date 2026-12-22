## 80. Hádej, kde jsem: víc druhů nápověd, pořadí podle semínka a nápovědy podle toho, co hráč ví z tipů (22. 12. 2026, platí od 23. 12.)

Přání hráče 22. 12. 2026: první nápověda jen druh, kontinent až po menších nápovědách, víc druhů nápověd v logickém pořadí, které
není pokaždé stejné, a celé to promyšlené podle toho, co hráč už ví. Hráč tipl stát Německo, karta ukázala „350 km“ a zároveň
„Jsem uvnitř tohoto státu.“ a další nápověda byla „Ležím v Evropě.“ To už neplatí.

**Platnost:** volná hra hned, hádanka dne od 23. 12. 2026 včetně archivu (`HINTS_V3_FROM` v `hadej-kde.js`). Hádanky dne do
22. 12. 2026 a jejich archiv mají pevný seznam nápověd jako dřív (`hintsFor(item, data, false)`, otisk výstupu hlídá test) a přibývá
`START_HINTS` + počet špatných tipů. Karta tipu (níž) platí všude, je to jen zobrazení a body ani pořadí nemění.

Kód: `hadej-kde-napovedy.js` (plán nápověd, znalost hráče, co prozradí tip), `hadej-kde.js` (kolo s plánem, odhalování
`revealOf`, karta tipu), `hadej-kde-ui.js` (obrazovky). Testy: `tests/hadej-kde-napovedy.test.js`.

### Druhy nápověd po stupních

Nápovědy mluví za místo („Ležím“, „Jsem“, u stavby „Stojím“), jen pravdivé údaje spočítané z dat, čísla s pevnou mezerou.

| Stupeň | Nápovědy |
|---|---|
| 0 | druh: „Jsem město.“ (vždy první) |
| 1 | polokoule („Ležím na severní polokouli, východně od nultého poledníku.“), pásmo (tropy, mezi obratníkem a polárním kruhem, za polárním kruhem), strana od Prahy („Ležím jižněji a západněji než Praha.“), u států velikost proti Česku a přístup k moři |
| 2 | vzdálenost a směr od Prahy, rovnoběžky po 10° („Ležím mezi 40. a 50. rovnoběžkou severní šířky.“) |
| 3 | kontinent, pak část kontinentu („Ležím ve střední Evropě.“), první písmeno státu („Stát, ve kterém ležím, začíná na U.“), člen Evropské unie a soused Česka (jen v Evropě) |
| 4 | stát (u státu první písmeno hlavního města), nejbližší známé město nebo „Stojím ve městě Brno.“, část státu („Část státu, kde ležím, se jmenuje Bavorsko.“), hlavní město („Jsem hlavní město státu.“, u stavby „Stojím v hlavním městě státu.“), u států úřední jazyk, hlavní město jménem a jeden soused po souši |
| 5 | jméno: první písmeno, pak počet slov nebo písmen a poslední písmeno („Moje jméno končí písmenem a.“) |

První číslo (obyvatelé, výška, rozloha, rok vzniku) je ve stupni 1 nebo 2, druhé ve stupni 3 nebo 4.

Povinné jsou druh, první číslo, vzdálenost od Prahy, kontinent, stát a první písmeno jména. Ostatní se vybírají náhodně podle
váhy: 3 ze stupňů 1 a 2, 2 ze stupně 3, 1 ze stupně 4 a 1 ze stupně 5. Nevyužité místo se převede do dalšího stupně. Celkem je to
nejvýš 13 nápověd (`MAX_HINTS`), například se semínkem „s“ jich má 13 celkem 2 401 míst, 12 jich má 413 míst a 10 až 11 jen 32 míst.

**Kdy nápověda není:**
- u států nejsou údaje o poloze (zámořská území dělají polokouli i pásmo sporné)
- u míst blízko rovníku, poledníku, obratníků, 180. poledníku nebo Prahy chybí příslušný údaj. Rezerva je 0,3° u bodu, u ostrova a jezera se počítá z obdélníku obrysu (`bb`). Velká Británie proto nedostane „východně ani západně od poledníku“
- část kontinentu chybí u států a míst na dvou kontinentech, v Evropě dál než 1 000 km od hlavního města státu (Azory), na západě Číny a východě Indie
- nápověda se jménem místa nebo slovem z něj („Istanbulská provincie“ u Istanbulu) vypadne.

### Pořadí

Stupně jdou za sebou, uvnitř stupně se nápovědy zamíchají podle semínka kola (`round.seed`). Hra dne má semínko stejné pro všechny,
takže i stejné pořadí, a obnovení hry dá totéž.

Pevná pravidla:
- první je druh
- polokoule, pásmo, rovnoběžky a strana od Prahy jsou před kontinentem
- vzdálenost od Prahy je před kontinentem
- kontinent je před státem a před částí kontinentu
- jméno je na konci
- obecnější údaj o poloze je před přesnějším. Když strana od Prahy plyne z polokoule nebo naopak, jde obecnější dřív.

Plán neobsahuje nic, co plyne z dřívějších nápověd: po jižní polokouli se strana od Prahy zkrátí na „Ležím východněji než Praha.“

### Co hráč ví a které nápovědy mají smysl

Znalost je poloha jako úseky zeměpisné šířky a délky a příznaky: stát, oblast (stát na jednom kontinentu), kontinent, město
a celek. Každá nápověda nese, co prozradí, a kdy je zbytečná.

**Odhalování:**
1. Na začátku se ukážou 2 nápovědy.
2. Po každém špatném tipu se nejdřív započítá, co tip prozradil, a pak přibude další nápověda v pořadí, která ještě má smysl.
3. Zbytečné nápovědy se přeskočí natrvalo. Odhalené zůstanou, i když je pozdější tip udělá zbytečnými.
4. Údaj o poloze, který hráč už ví, se z textu vypustí: po tipu na Brazílii zůstane „Ležím na jižní polokouli.“
5. Obnovení hry přehraje zápis tipů, takže dá totéž.

**Co prozradí tip:**
- **Tip na stát, ve kterém místo leží** (Jsem uvnitř tohoto státu): stát. Když stát leží jen na jednom kontinentu a je stejný jako u místa, i kontinent (Francie a Paříž ano, Rusko a Moskva ne). K tomu obdélník státu na tom kontinentu (`sx`). Polokoule a pásmo pak zmizí, jen když celý stát leží na jedné polokouli nebo v jednom pásmu (Brazílie leží přes rovník, jižní polokoule zůstane).
- **Tip na město, ve kterém místo leží:** město a stát, poloha v kruhu 40 km.
- **Tip na místo, které leží v hledaném místě** (To místo leží ve mně): celek, hráč ví, co hledá. Zbudou jen čísla a jméno.
- **Tip blíž než 1 km:** poloha v kruhu 5 km, stát (je-li stejný) a město (je-li stejné).
- **Tip do 500 km** (`CLOSE_KM`): místo leží v kruhu kolem tipu o poloměru vzdálenosti a zaokrouhlení. Polokoule, pásmo, rovnoběžky a strana od Prahy, které z kruhu plynou, zmizí. Kontinent jen tehdy, když v okolí tipu (vzdálenost + 150 km) není hrané místo z jiného kontinentu ani šev kontinentů (`CONTINENT_SEAMS`). Švy jsou turecké úžiny a pobřeží, Kavkaz, Kaspické moře, Ural, Gibraltar, Ceuta a Melilla, Sicílie a Tunisko, Suez a Sinaj, Rudé moře, Panama, Trinidad, Beringův průliv, Aleuty, Nová Guinea, Timor a Palau. Vídeň u Mnichova prozradí Evropu, Istanbul u Edirne ne.
- **Proč 500 km:** do té vzdálenosti hráč sám pozná, že je „kousek od tipu“ (velikost menšího státu). Dál by šlo o výpočet, ne o to, co hráč ví, a nápověda o polokouli by mu ještě pomohla. Tip na stát, který místo neobsahuje, se počítá od středu státu.
- **Napsaný tip mimo data hry** nic neprozradí, jen přidá nápovědu.

**Kdy je nápověda zbytečná:**

| Hráč ví | Přeskočí se |
|---|---|
| stát | kontinent (když z něj plyne), část kontinentu (stát na jednom kontinentu), písmeno státu, „Ležím ve státě“, Evropská unie a soused Česka u státu místa, polokoule, pásmo, rovnoběžky a strana od Prahy, když plynou z obdélníku státu |
| město | nejbližší město, „Stojím ve městě“, vzdálenost od Prahy, část státu, „Stojím v hlavním městě státu“ |
| celek | vše kromě čísel a jména |
| kontinent | kontinent |

Čísla a jméno se nepřeskakují nikdy.

**Obrazovka:**
- „nápověda N z M“ i „Zbývá K“ počítají jen nápovědy, které ještě mají smysl: M = odhalené + zbylé smysluplné (`hintsTotal`, `hintsLeft`).
- Výsledek ukáže odhalené nápovědy a za nimi zbylé smysluplné. Výsledek je pro poučení o místě, a přeskočené nápovědy by jen opakovaly, co hráč už ví.
- Vítězný výsledek píše „Nápovědy: N“ s počtem odhalených.

Příklad (Mnichov, volná hra): na začátku „Jsem město.“ a „Ležím jižněji a západněji než Praha.“.
1. Tip Vídeň (350 km): hra započítá Evropu a severní a východní polokouli a přibude vzdálenost od Prahy. Z 13 nápověd jich má smysl 10.
2. Tip Německo (Jsem uvnitř tohoto státu): vypadne „Stát začíná na N“, „Sousedí s Českem“ a „Ležím ve státě Německo“. Přibude počet obyvatel a ze 7 zbývají nejbližší město a jméno.

### Karta tipu (všude, i v hádankách dne do 22. 12. 2026)

- **Tip na stát, ve kterém místo leží:** jen „Jsem uvnitř tohoto státu.“ a „Tipni si místo v něm.“, bez vzdálenosti. Štítek tipu říká „uvnitř“.
- **Tip na místo v hledaném celku:** „To místo leží ve mně.“ a „Tipni si stát (město, celek), ve kterém leží.“, bez vzdálenosti a bez směru. Směr by ukazoval jen ke středu. Štítek tipu říká „leží ve mně“.
- **Tip na stát, který místo neobsahuje:** vzdálenost od středu státu (bod státu v datech, u Ruska Sibiř), na kartě „750 km od středu“, na štítku „Kazachstán 750 km od středu“.
- **Hledaný stát a tip na místo:** „od mého středu“. Dva státy: „mezi středy“. Kratší tvar než „od středu státu“ se vejde na kartu vedle kompasu i na 360 px a „Tip: Kazachstán“ je přímo nad ním.
- **Sousední stát po souši:** „Ležím v sousedním státě.“ (u hledaného státu „Sousedím s tímto státem.“) se šipkou směru. Na štítku „soused · 750 km od středu“.
- **Tip blíž než 1 km:** „méně než 1 km“ a „Jsem úplně blízko.“ jako dřív.

### Data (`scripts/build-hadej-kde-v3.mjs`, `scripts/lib/hadej-kde-v3.mjs`)

Pole doplní skript do `data/hadej-kde.json`. Místa, úrovně ani čísla starých nápověd se nemění.

**Pole z odpovědí Hádej, co jsem** (`data/hadej-co.json`, sporné hodnoty tam odpověď nemají):
- `hl` hlavní město
- `rg` část státu
- `mo` moře
- `ja` jediný úřední jazyk
- `eu` Evropská unie
- `so` soused Česka.

**Pole z obrysů** (`data/mapa-tvary.json`):
- `bb`: obdélník ostrova nebo jezera.
- `sx`: obdélník státu podle kontinentu z kroužků obrysu a míst státu. Kroužek patří kontinentu nejbližšího hraného místa státu do 800 km, jinak kontinentu státu do 1 500 km. Zámořské území bez místa se vynechá, takže Francie v Evropě nemá Guyanu.

**Pole `nb` (sousedé po souši):** z Wikidat (P47, s `BUILD_CACHE` z mezipaměti). P47 uvádí i hranice po moři (Japonsko a Rusko), proto platí jen dvojice, jejichž obrysy jsou do 10 km od sebe. K tomu ruční opravy `BORDER_FIX`:
- přidané: San Marino, Vatikán, Kaliningrad, Rusko s Norskem, Estonskem a Gruzií, Ceuta a Melilla, Kazungula
- ubraný: Singapur s Malajsií (spojuje je jen most).

Výsledek je 317 dvojic, Česko má 4 sousedy.

### Co jsme vědomě nedělali

- **„Největší město státu“:** města proti aglomeracím a chybějící města v datech by údaj dělaly nespolehlivým.
- **Počet obyvatel a výška proti Praze:** číslo v nápovědě to říká přesněji a srovnání by bylo jen opakování.
- **Vzdálenost od rovníku:** totéž řeknou rovnoběžky po 10°.
- **„Nemám souseda po souši“:** sousedé chybějí i kvůli mezerám v datech (Kypr a britské základny).
- **Vzdálenost od Prahy se do znalosti nepočítá.** Z „900 km na západ“ dítě rovnoběžku nespočítá, takže rovnoběžky po ní zůstanou.
