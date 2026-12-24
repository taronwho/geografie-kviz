## 80. Hádej, kde jsem: víc druhů nápověd, pořadí podle semínka a nápovědy podle toho, co hráč ví z tipů (22. 12. 2026, platí od 23. 12.)

Přání hráče 22. 12. 2026: první nápověda jen druh, kontinent až po menších nápovědách, víc druhů nápověd v logickém pořadí, které
není pokaždé stejné, a celé to promyšlené podle toho, co hráč už ví. Hráč tipl stát Německo, karta ukázala „350 km“ a zároveň
„Jsem uvnitř tohoto státu.“ a další nápověda byla „Ležím v Evropě.“ To už neplatí.

**Platnost:** volná hra hned, hádanka dne od 23. 12. 2026 včetně archivu (`HINTS_V3_FROM` v `hadej-kde.js`). Hádanky dne do
22. 12. 2026 a jejich archiv mají pevný seznam nápověd jako dřív (`hintsFor(item, data, false)`, otisk výstupu hlídá test) a přibývá
`START_HINTS` + počet špatných tipů. Karta tipu (níž) platí všude, je to jen zobrazení a body ani pořadí nemění.

Kód: `hadej-kde-napovedy.js` (plán nápověd, znalost hráče, co prozradí tip), `hadej-kde-oblast.js` (oblast ze všech tipů),
`hadej-kde-psany.js` (napsané město nebo část státu), `hadej-kde.js` (kolo s plánem, odhalování `revealOf`, karta tipu),
`hadej-kde-ui.js` (obrazovky). Testy: `tests/hadej-kde-napovedy.test.js`, `tests/hadej-kde-oblast.test.js`,
`tests/hadej-kde-psany.test.js`.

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

Znalost je poloha jako úseky zeměpisné šířky a délky a příznaky: stát, oblast (stát na jednom kontinentu), kontinent, město,
celek, vzdálenost od Prahy a část státu. Každá nápověda nese, co prozradí, a kdy je zbytečná.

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
- **Tip do 500 km** (`CLOSE_KM`): místo leží v kruhu kolem tipu o poloměru vzdálenosti a zaokrouhlení. Polokoule, pásmo, rovnoběžky a strana od Prahy, které z kruhu plynou, zmizí. Kontinent jen tehdy, když v okolí tipu (vzdálenost + 150 km) není hrané místo z jiného kontinentu ani šev kontinentů (`CONTINENT_SEAMS`). Švy jsou turecké úžiny a pobřeží, Kavkaz, Kaspické moře, Ural, Gibraltar, Ceuta a Melilla, Sicílie a Tunisko, Suez a Sinaj, Rudé moře, Panama, Trinidad, Beringův průliv, Aleuty, Nová Guinea, Timor a Palau a od 23. 12. 2026 i Jáva a Malé Sundy, Makassarský průliv, Sulawesi a Halmahera a Mariany. Vídeň u Mnichova prozradí Evropu, Istanbul u Edirne ne.
- **Každý tip se vzdáleností** (od 23. 12. 2026, níž *Oblast ze všech tipů*): i daleký tip zúží, kde místo může ležet, a z průniku všech tipů plyne šířka, délka, někdy kontinent a vzdálenost od Prahy. Dřív platilo jen do 500 km („dál by šlo o výpočet“). Hlášení hráče 22. 12. 2026 ukázalo, že hráč počítá i s dalekými tipy: po Pekingu 1 700 km věděl, že je to v Asii, a nápověda „Ležím v Asii.“ mu nepomohla.
- **Napsaný tip mimo data hry** nic neprozradí, jen přidá nápovědu. Výjimka je napsané město nebo část státu hledaného místa (níž *Napsané město nebo část státu*).

**Kdy je nápověda zbytečná:**

| Hráč ví | Přeskočí se |
|---|---|
| stát | kontinent (když z něj plyne), část kontinentu (stát na jednom kontinentu), písmeno státu, „Ležím ve státě“, Evropská unie a soused Česka u státu místa, polokoule, pásmo, rovnoběžky a strana od Prahy, když plynou z obdélníku státu |
| město | nejbližší město, „Stojím ve městě“, vzdálenost od Prahy, část státu, „Stojím v hlavním městě státu“ |
| celek | vše kromě čísel a jména |
| kontinent | kontinent |
| vzdálenost od Prahy (z oblasti tipů) | vzdálenost od Prahy |
| část státu (napsaná) | „Část státu, kde ležím, se jmenuje“ |

Čísla a jméno se nepřeskakují nikdy.

**Obrazovka:**
- „nápověda N z M“ i „Zbývá K“ počítají jen nápovědy, které ještě mají smysl: M = odhalené + zbylé smysluplné (`hintsTotal`, `hintsLeft`).
- Výsledek ukáže odhalené nápovědy a za nimi zbylé smysluplné. Výsledek je pro poučení o místě, a přeskočené nápovědy by jen opakovaly, co hráč už ví.
- Vítězný výsledek píše „Nápovědy: N“ s počtem odhalených.

Příklad (Mnichov, volná hra): na začátku „Jsem město.“ a „Ležím jižněji a západněji než Praha.“.
1. Tip Vídeň (350 km): hra započítá Evropu a severní a východní polokouli a přibude vzdálenost od Prahy. Z 13 nápověd jich má smysl 10.
2. Tip Německo (Jsem uvnitř tohoto státu): vypadne „Stát začíná na N“, „Sousedí s Českem“ a „Ležím ve státě Německo“. Přibude počet obyvatel a ze 7 zbývají nejbližší město a jméno.

### Oblast ze všech tipů (`hadej-kde-oblast.js`, 22. 12. 2026, platí od 23. 12.)

Hlášení hráče 22. 12. 2026 (volná hra, ne hádanka dne): hledaný Tchaj-pej, tipy Jakarta „3 800 km na severovýchod“, Peking
„1 700 km na jih“ a Tokio „2 100 km“, a sedmá nápověda byla „Ležím v Asii.“ Podle starých pravidel se počítaly jen tipy do 500 km.
Hádanka dne 22. 12. 2026 to nebyla (Herkulova věž s nápověďmi po staru), pořadí nápověd z hlášení dává volná hra se semínkem `s5`.
Tchaj-pej je od 22. 12. 2026 dopoledne v Lehké, předtím byl ve Střední.

**Oblast:** každý špatný tip se vzdáleností dá mezikruží kolem tipu: nejmenší a největší skutečná vzdálenost, kterou karta ukáže
stejně (zaokrouhlení jako na kartě: pod 100 km po 10, do 1 000 km po 50, dál po 100), s rezervou 2 km a 0,2 %. Od třetího
špatného tipu (kdy karta ukáže směr) i výseč 45° podle strany světa s rezervou 1°. U tipu na stát, ostrov nebo jezero se počítá
od středu a hráč střed přesně nezná, proto rezerva navíc (polovina poloměru kruhu se stejnou plochou, u velkého přírodního místa
bez rozměru 50 km). Odhalená vzdálenost od Prahy je další mezikruží kolem Prahy. Průnik se počítá na mřížce po 0,5° s tím,
co hráč ví z nápověd a tipů (pásma, obdélník státu). Buňka se bere, když v ní místo ležet může, takže oblast je spíš větší.

**Co z oblasti plyne (jen jisté věci, raději nápověda navíc):**
- **šířka a délka:** úseky, ve kterých leží celá oblast. Z nich polokoule, pásmo, rovnoběžky a strana od Prahy, které už hráč ví.
- **kontinent:** všechna hraná i nehraná místa z dat v oblasti a 150 km kolem ní leží na stejném kontinentu jako hledané místo.
  V okolí není šev kontinentů ani obdélník státu z jiného kontinentu (pevnina, kde v datech nejsou místa, třeba sibiřská Arktida).
  Místo bez kontinentu se počítá podle míst stejného státu do 300 km, jinak podle obdélníků států. Státy na dvou kontinentech
  (Rusko, Kazachstán, Turecko, Egypt, Indonésie) mají obdélníky po kontinentech ručně (`SPLIT_BOXES`). Místo bez kontinentu
  v datech (Baku, Ankara) kontinent nedostane nikdy.
- **vzdálenost od Prahy:** celá oblast leží na stejnou stranu od Prahy a rozpětí vzdáleností je nejvýš 3 kroky zaokrouhlení
  nápovědy (u 9 000 km 300 km). Jen u míst, ne u států.
- **pojistka:** když by hledané místo v oblasti neleželo (nemá se stát), z oblasti se nic nevyvozuje.

Stát ani část kontinentu se z oblasti neodvozují: hranice v datech nejsou a obdélníky států se překrývají.

**Příklady (volná hra):**

| Hledané místo a tipy | Co hráč ví | Jak se změnilo pořadí |
|---|---|---|
| Tchaj-pej (`s5`): Jakarta 3 800 km, Peking 1 700 km, Tokio 2 100 km na jihozápad | po Jakartě východ od Prahy a jih od Prahy (mezikruží od Indie po Tichý oceán), po Pekingu Asie a pásmo 20. až 30. rovnoběžky, po Tokiu vzdálenost od Prahy | strana od Prahy, pásmo a „Ležím v Asii.“ se přeskočí, polokoule se zkrátí na „Ležím na severní polokouli.“, pak vzdálenost od Prahy a „Ležím ve východní Asii.“ |
| Tchaj-pej (`s5`) jako v hlášení: dva dřívější tipy, pak Jakarta na severovýchod, Peking na jih, Tokio na jihozápad | po Jakartě Tchaj-wan, Filipíny, moře a Yap v Mikronésii (kontinent ne), po Pekingu Asie, po Tokiu vzdálenost od Prahy | sedmá nápověda je „Ležím ve východní Asii.“ místo „Ležím v Asii.“ |
| Istanbul: Edirne 200 km | šířka a délka kolem Bosporu, kontinent ne (šev) | „Ležím v Evropě.“ zůstane |
| Jekatěrinburg: Moskva, Astana, Novosibirsk | šířka a délka u Uralu, kontinent ne (šev Uralu) | „Ležím v Asii.“ zůstane |
| Casablanca: Praha 2 600 km, Londýn 2 100 km na jih | Maroko, ale do 150 km je Gibraltar, kontinent ne | „Ležím v Africe.“ zůstane |
| Lisabon: Kapské Město 8 600 km, Reykjavík 3 000 km | Pyrenejský poloostrov, moře a sever Maroka, kontinent ne | „Ležím v Evropě.“ zůstane |

**Rychlost:** mřížka míst z dat se připraví hned s daty (`Kde.prepare`, asi 5 ms ze 40 ms), tip pak prochází jen sloupce, kam
sahá nejmenší mezikruží, a jen ty, které leží ve známé délce. Obdélníky států se kontrolují přímo proti masce oblasti. V Node
v novém procesu první tip 4 až 9 ms, další tipy 1 až 3 ms. Na 30 tisících tipech náhodných kol medián 0,3 ms, 99 % pod 1,3 ms
a nejdelší tip 8 ms (měřeno při plném vytížení kontejneru jinými testy).

### Napsané město nebo část státu (`hadej-kde-psany.js`, 22. 12. 2026)

Hlášení hráče 22. 12. 2026: „Hádal jsem správné město a neuznalo to, že jsem na správném místě.“ Hádanka dne byla Herkulova věž
v A Coruñi, město ve hře jako místo není a napsané „a Coruna“ i „Coruña“ skončily jako špatný tip „Tady nejsem.“

- **Shoda:** bez diakritiky a velikosti písmen, bez členu na začátku (a, la, el, the a další) a s překlepem jako v našeptávači (od 4
  znaků jedno písmeno, od 8 znaků dvě). „a Coruna“, „Coruña“, „La Coruña“ i „Corunna“ sedí na A Coruña.
- **Město hledaného místa** (pole `c`, u místa ve městě z dat jeho jméno): karta „Jsem v tomto městě.“ a „Tipni si místo v něm.“,
  štítek „ve městě“, jako město z nabídky. V kole s plánem nápověd hráč ví město a stát a místo leží v kruhu 80 km.
- **Část státu** (pole `rg`, třeba Galicie, nebo pole `c`, které nese spíš část státu: Kalifornie, Yorkshire): karta „Jsem v této
  oblasti.“ a „Tipni si místo v ní.“, štítek „v oblasti“, bez vzdálenosti. Nápověda s jménem části státu se pak přeskočí.
- **Platnost:** od pravidel 22. 12. 2026 (`rulesV2`), tedy i v hádance dne 22. 12. 2026 a v archivu. Zápis zůstává `['t', text]`
  a vyhodnocení se jen dopočítá, takže body, výsledek, pořadí ani přehrání zápisu se nemění. Hádanky dne do 22. 12. 2026 nemají plán
  nápověd, napsané město tam nápovědy nemění.
- **Hledané město nebo stát:** napsaný tip se nevyhodnocuje.
- **Co jsme nedělali:** napsané město jiného místa (pole `c` jinde) vzdálenost nedává. Pole `c` nese i části států a ostrovy
  (Kalifornie, Yorkshire, Athos), většinou u jediného místa, takže nejde poznat, kde město leží. Stejné jméno mají různá města
  (Richmond, León). Napsaný stát nebo část státu jiného místa také ne: stát je v nabídce a část státu nemá v datech polohu.
- **Hádej, co jsem:** napsané město tam smysl nedává. Hráč hádá, co věc je, ne kde leží, a blízký napsaný tip už hodnotí
  `hadej-co-tip.js` (část názvu, příbuzný druh).

### Karta tipu (všude, i v hádankách dne do 22. 12. 2026)

- **Tip na stát, ve kterém místo leží:** jen „Jsem uvnitř tohoto státu.“ a „Tipni si místo v něm.“, bez vzdálenosti. Štítek tipu říká „uvnitř“.
- **Tip na místo v hledaném celku:** „To místo leží ve mně.“ a „Tipni si stát (město, celek), ve kterém leží.“, bez vzdálenosti a bez směru. Směr by ukazoval jen ke středu. Štítek tipu říká „leží ve mně“.
- **Tip na stát, který místo neobsahuje:** vzdálenost od středu státu (bod státu v datech, u Ruska Sibiř), na kartě „750 km od středu“, na štítku „Kazachstán 750 km od středu“.
- **Hledaný stát a tip na místo:** „od mého středu“. Dva státy: „mezi středy“. Kratší tvar než „od středu státu“ se vejde na kartu vedle kompasu i na 360 px a „Tip: Kazachstán“ je přímo nad ním.
- **Sousední stát po souši:** „Ležím v sousedním státě.“ (u hledaného státu „Sousedím s tímto státem.“) se šipkou směru. Na štítku „soused · 750 km od středu“.
- **Tip blíž než 1 km:** „méně než 1 km“ a „Jsem úplně blízko.“ jako dřív.
- **Napsané město nebo část státu hledaného místa** (od pravidel 22. 12. 2026): „Jsem v tomto městě.“ nebo „Jsem v této oblasti.“, štítek „ve městě“ nebo „v oblasti“. Jiný napsaný tip zůstane „Tady nejsem.“ se jménem bez vzdálenosti.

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

### Změny od hádanky 26. 12. 2026 (oddíl 111)

- Směr od Prahy i směr tipů je podle mapy, ne nejkratší cestou po kouli. Výseče v *Oblast ze všech tipů* počítají se stejným směrem.
- Kontinent odpadne, když plyne ze vzdálenosti od Prahy. Mírné pásmo je až ve druhém stupni a ne spolu s rovnoběžkami, „Nesousedím
  s Českem“ odpadlo a první písmeno se bere ze slova, které neopakuje druh.
- Indonésie kromě Nové Guineje leží v Asii, švy světadílů se podle toho posunuly.
- Nová karta „Ležím na hranici tohoto státu.“ (štítek „na hranici“). Napsaná část státu se pozná i u hledaného města a státu.
- Jméno, které hra vůbec nezná, nestojí pokus a nepřidá nápovědu.

### Co jsme vědomě nedělali

- **„Největší město státu“:** města proti aglomeracím a chybějící města v datech by údaj dělaly nespolehlivým.
- **Počet obyvatel a výška proti Praze:** číslo v nápovědě to říká přesněji a srovnání by bylo jen opakování.
- **Vzdálenost od rovníku:** totéž řeknou rovnoběžky po 10°.
- **„Nemám souseda po souši“:** sousedé chybějí i kvůli mezerám v datech (Kypr a britské základny).
- **Vzdálenost od Prahy z nápovědy sama nic nepřeskočí.** Z „900 km na západ“ dítě rovnoběžku nespočítá, takže rovnoběžky po ní zůstanou. Od 23. 12. 2026 se ale počítá do oblasti spolu s tipy (mezikruží kolem Prahy).
- **Stát a část kontinentu z oblasti tipů:** hranice států v datech nejsou a obdélníky států se překrývají, jistota by byla jen výjimečně.
