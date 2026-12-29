## 136. Výchova v Karetním duelu (27. 12. 2026)

Uživatel schválil výchovu z oddílu 135: jídlo posiluje útok nebo výdrž, hraní učí schopnost a obojí si tvor nese do duelu. Hvězdičky z Pouta v duelu tím končí, v Hnízdě talent zůstává. Pouto dál určuje výdrž hrdiny. Tento oddíl popisuje stranu duelu.

### 136.1 Pravidla

**Jídlo posiluje útok, nebo výdrž. Hraní učí schopnost.** Slovo „tělo“ se hráči nikde neukazuje, protože bylo matoucí (připomínka uživatele 27. 12. 2026). Kontroluje to `tests/duel-vychova.test.js`.

| Z Hnízda | V duelu | Pole karty |
|---|---|---|
| Posílený útok | útok o 2 vyšší | `vy: 'a2'` |
| Posílená výdrž | výdrž o 2 vyšší, a při správné odpovědi o 4 | `vy: 'h2'` |
| Posílený útok i výdrž | útok i výdrž o 1 vyšší, a při správné odpovědi dostane tvůj hrdina 1 výdrž (i nad plný počet) | `vy: 'o2'` |
| Rychlost | při správné odpovědi smí zaútočit hned, i na hrdinu | `sk: 'r'` |
| Lov | při správné odpovědi ztratí tvor soupeře s nejvyšším útokem 1 výdrž | `sk: 'l'` |
| Uspávání | při správné odpovědi nesmí tvor soupeře s nejvyšším útokem v příštím tahu útočit | `sk: 's'` |
| Pomoc | při správné odpovědi mají ostatní tvoji tvorové na poli výdrž o 1 vyšší | `sk: 'p'` |
| Ochrana | při správné odpovědi dostane štít: v příštím tahu soupeře mu jednou zachrání až 3 výdrže (místo 5 ztratí 2, místo 3 nic) | `sk: 'b'` |
| Léčení | při správné odpovědi vrátí tvému hrdinovi 2 výdrže, nejvýš do plného počtu | `sk: 'c'` |

Ochranu a Léčení si uživatel přál 27. 12. 2026. Učí je jen hračky (oddíl 138). Schopnost podle povahy zůstala u původních čtyř, protože by se jinak dospělým tvorům bez hraní sama vyměnila.

- Dospívající tvor má jen posílení, dospělý posílení i schopnost, mládě nic. Zdroj je `Nest.duelVychova(c, id)`.
- „Při správné odpovědi“ znamená, že tvor byl zahraný v tahu, ve kterém hráč na otázku odpověděl správně. Stejně jako u bonusů druhu.
- Půjčená karta, karta ze Sbírky a mládě výchovu nemají, i kdyby ji karta nesla.
- Písmeno z Hnízda (`a`, `h`, `V`) převede na písmeno karty `RULES.BODY_FROM_NEST` v `Hnizdo.entriesFromNest`.
- Čísla jsou v `RULES.BODY`, `RULES.BODY_OLD` (136.5), `RULES.SKILLS`, `RULES.SKILL_SWAP` a `RULES.POINTS` v `duel-katalog.js`.

### 136.2 Rozhodnutí v nejasných místech

| Otázka | Rozhodnutí | Proč |
|---|---|---|
| Víc tvorů má stejný nejvyšší útok | ten s nižší výdrží, pak ten, kdo je na poli nejdéle | výsledek je vždy předvídatelný a Lov častěji někoho dorazí |
| Který útok se počítá | ten, který karta právě ukazuje, tedy i s Prostředím a posilou do konce tahu | hráč vidí na ploše totéž, co počítá hra |
| Skrytý tvor | Lov ani Uspávání ho nenajdou | skrytý tvor nejde zasáhnout ani jinou mířenou kartou |
| Vejce | nikdy není cílem a Pomoc mu výdrž nepřidá | vejce se rozbíjí jen útokem |
| Pancíř a Ocas | platí i proti Lovu | je to zranění jako každé jiné |
| Uspávání a tvor, který už spí | vezme dalšího v pořadí | druhé Uspávání by jinak přišlo nazmar |
| Lov a prázdné pole soupeře | nic se nestane a panel karty to řekne předem | hráč ví, že s tvorem může počkat |
| Uspávání, když nemá koho uspat | výdrž o 1 vyšší má zahraný tvor sám | se šesti schopnostmi kleslo Uspávání na 46 %. Lov je i bez náhrady v rozmezí |
| Pomoc bez dalšího tvora na poli | výdrž o 1 vyšší má zahraný tvor sám | bez toho byla Pomoc zřetelně nejslabší (46,3 %) |
| Rychlost u deseti druhů, které hned útočí samy | místo ní útok o 1 vyšší při správné odpovědi | jinak by z naučené schopnosti neměly nic. Karta říká „Zaútočit hned smí vždycky“ |
| Rychlost u výpadu | smí hned zaútočit i na hrdinu | výpad sám smí hned jen na tvora |
| Rychlost u šneka | hned smí jen na tvora | na hrdinu šnek neútočí nikdy |
| Dvojí stejná schopnost (labuť, cikavac, stehlík, drozd a hýl hrdinovi sami přidávají výdrž, tučňák, kareta a další mají Pancíř) | účinky se sčítají, náhrada není potřeba | na rozdíl od Rychlosti nic nepřijde nazmar (hlídá test) |

**Ochrana** (`c.sh`, v enginu `hurt` a `startOfTurn`):

| Otázka | Rozhodnutí | Proč |
|---|---|---|
| Kdy platí | jen v příštím tahu soupeře, na začátku dalšího tahu svého hráče štít zmizí, i nepoužitý | štít bez konce vyhrával 61 až 68 % her |
| Kolik zachytí | nejvýš 3 výdrže, zbytek tvor ztratí a štít zmizí | návrh „poprvé neztratí nic“ vyhrával po přidání osmi nových druhů 53,4 a 54,3 % her. Štít s číslem zná hráč z Pancíře, tam ubírá 1 z každého zranění |
| Odveta ve vlastním tahu | nechrání | kdyby chránila i ve vlastním tahu, vyšlo 55 %. Odveta tvora soupeře, na kterého hráč zaútočí, je jeho vlastní volba |
| Co všechno zachytí | první ztrátu výdrže v tahu soupeře, ať je z útoku, schopnosti, Pomůcky, Prostředí nebo Lovu | jedno pravidlo bez výjimek. Slabý útok nebo Lov štít sundá stejně jako silný |
| Jed | když štít zachytí celou ztrátu, jed nepůsobí. Když z ní něco zbude, jed tvora porazí | jed působí jen přes útok, který tvora zranil, stejně jako u Pancíře. Odveta v podobě Hořké kapky (beruška) platí dál, ta tvora posílá domů, i když sám nic neztratí |
| Pancíř | počítá se dřív. Útok, který celý zastavil Pancíř, štít nespotřebuje | jinak by štít Pancíři škodil |
| Ocas (ještěrka) | ztrátu do 3 zachytí štít a Ocas zůstane, větší zastaví Ocas a zůstane štít | nic se neplýtvá |
| Hraje mrtvého, Fénix a Lest Dělá mrtvého | přijdou na řadu, až když tvora porazí to, co štít nezachytil | štít přijde první |
| Kdo proráží Pancíř (strakapoud, ara a další) | prorazí i štít a nespotřebuje ho | „Modrý štít proti němu nepomůže“ platí i tady |
| Skrytý tvor | štít má a zachytí i účinek na celé pole | nikdo jiný ho zasáhnout nemůže |
| Útok 0 | tvor s útokem 0 nezaútočí, nulová ztráta štít nespotřebuje | nic se nestalo |
| Uspaný tvor, tvor po útoku na hrdinu | štít chrání dál | štít na útoku tvora nezávisí |
| Návrat do ruky, Fénix | štít zmizí. Po novém zahrání z ruky schopnost platí znovu | na kartě zůstává jen schopnost |
| Jak je vidět | modrý štít s trojkou na kartě na poli. Když zachytí všechno, praskne a u tvora stojí „Neztrácí nic, štít zmizel“, jinak „−2 výdrže, místo 5“ | stejný symbol a stejná slova jako u Pancíře |

**Léčení:**

| Otázka | Rozhodnutí | Proč |
|---|---|---|
| Plný hrdina (vždy na začátku hry) | výdrž o 1 vyšší má zahraný tvor sám | stejná náhrada jako u Pomoci a Uspávání, schopnost nepřijde nazmar |
| Hrdinovi chybí jen 1 výdrž | vrátí se 1, tvor nedostane nic | jedno pravidlo, žádné dělení |
| Hrdina má víc než plný počet (stehlík, drozd, hýl) | počítá se jako plný a nic neztratí | léčení nikdy neubírá |
| Hrdinu v témže zahrání porazila únava z prázdného balíčku | neléčí se | porážka už nastala, náhled by jinak ukazoval záchranu z nuly |

Kdo je tímto Lovem poražený, ubere svému hrdinovi výdrž jako při každé jiné porážce.

### 136.3 Měření

(Schopnosti a jeden bod z jídla, stav do 29. 12. 2026. Dva body jsou v oddílu 136.9.)

Skutečný motor se 105 druhy a šesti schopnostmi, `N=30000 node scripts/duel-sim.js vychova`, přesnost asi ±0,6 %. Druhé číslo u schopností je nezávislé opakování s jinými hrami. Každá schopnost musí být mezi 47 a 53 %.

| Dvanáct dospělých | Výhra |
|---|---|
| náhodná výchova proti dřívějším ★★★ | 52,5 % |
| posílená výdrž u všech proti náhodné výchově | 51,9 % |
| posílený útok u všech proti náhodné výchově | 48,0 % |
| posílení podle rady k druhu proti náhodné výchově | 55,6 % |
| Rychlost u všech proti náhodné výchově | 48,2 % (47,9 %) |
| Lov u všech proti náhodné výchově | 48,8 % (49,1 %) |
| Uspávání u všech proti náhodné výchově | 50,3 % (50,5 %) |
| Pomoc u všech proti náhodné výchově | 49,9 % (49,7 %) |
| Ochrana u všech proti náhodné výchově | 49,5 % (49,4 %) |
| Léčení u všech proti náhodné výchově | 49,5 % (49,5 %) |
| náhodná výchova proti půjčeným kartám | 92,4 % (dřív ★★★ 91,3 %) |

Žádná schopnost se nevyplatí všem tvorům, pět ze šesti vychází lehce pod 50 %. Nejspíš proto, že různé schopnosti se v balíčku doplňují (zvlášť se to neměřilo).

Následující tři body jsou z prvního měření se čtyřmi schopnostmi a 97 druhy, znovu se neměřily:

- **Začínající hráč** vyhraje 50,4 % her (280 000 her, náhodná výchova proti náhodné), průměrná hra má 7,3 tahu.
- **Útok proti výdrži podle druhu:** u tvora s útokem 1 je posílený útok lepší o 0,8 bodu, u útoku 2 vyjdou stejně, u útoku 3 je horší o 0,9, u útoku 4 o 1,1 a u útoku 5 o 2,1 bodu. Jedovatým druhům útok nepomůže (−3,3), porazí i s malým.
- **Rada k druhu** (dřív `bodyAdvice`, dnes jen vnitřní `bodyHint`) vychází z tohoto měření. Rada ke schopnosti není, protože rozdíl mezi schopnostmi nebyl u žádné skupiny druhů spolehlivě vidět.
- **Zkoušené a zamítnuté:** Pomoc sobě vždy 57,0 %, Pomoc ostatním o 2 výdrže 56,4 %, Pomoc jen ostatním 46,3 %.
- **Ochrana, zkoušené a zamítnuté** (3 000 až 9 000 her): štít, dokud se nepoužije 68 %, totéž se ztrátou jen o 2 menší 59 %, o 1 menší 49,5 % (slabé a nesrozumitelné), štít bez konce, ale jen v tahu soupeře 61 %, štít do začátku dalšího tahu i proti odvetě 55 %, štít v příštím tahu soupeře na celou první ztrátu 52,6 %, po přidání koníka, mloka, žab a Yatagarasu 53,4 a 54,3 %, totéž jen proti útokům 54 %, ztráta nejvýš 1 výdrže 47,4 %, zachytí 4 výdrže 50,7 a 50,2 % (v rozmezí, ale blíž horní mezi).
- **Léčení, zkoušené a zamítnuté** (3 000 až 9 000 her): 3 výdrže 51 % (stlačilo Rychlost na 46,8 %), 4 výdrže 53 %, 3 výdrže a náhrada o 2 výdrže 56 %.
- **Uspávání bez náhrady** vyšlo se šesti schopnostmi 46,0 a 45,4 %, proto má nově náhradu. Lovu náhrada nechybí.

**Proti robotům** se obtížnost téměř nezměnila. Průměr přes devět soupeřů, 1 500 her na každé políčko, poslední řádek každého hráče 700 her:

| Hráč | Správně 50 % | 60 % | 75 % |
|---|---|---|---|
| průměrný, dřív s hvězdičkami | 62,3 % | 69,2 % | 78,8 % |
| průměrný, s výchovou | 62,6 % | 69,7 % | 79,4 % |
| průměrný, se šesti schopnostmi | 63,4 % | 70,9 % | 80,4 % |
| s dobrými tvory, dřív s hvězdičkami | 56,3 % | 64,9 % | 76,2 % |
| s dobrými tvory, s výchovou | 56,7 % | 64,6 % | 75,1 % |
| s dobrými tvory, se šesti schopnostmi | 57,8 % | 65,1 % | 75,7 % |

### 136.4 Body síly, balíček a roboti

- Vlastní tvor 1 bod, posílení 1,5 bodu (do 29. 12. 2026 půl bodu), schopnost půl bodu. Dospělý má tedy 3 body, dospívající 2,5. Proč, je v 136.9.
- **Doporučený balíček** dá mezi stejně silnými přednost tomu, komu posílení k druhu sedí, a teprve pak vzácnějšímu a dražšímu. Bez toho vybíral drahé silné útočníky s posíleným útokem a hráč s dobrými tvory proti středním a těžkým robotům vyhrával jen 41 % her místo 51 %.
- **Robot** dostane za stejné body stejnou výchovu jako hráč: posílení, které se k druhu hodí (`bodyHint`), schopnosti častěji podle své povahy (`STYLES[…].sk` v `duel-boti.js`). Při výběru karty počítá, co schopnost teď udělá, a po špatné odpovědi si ji raději nechá na příště.
- Robot nově ví, že Strakapoud a další druhy, které prorazí Pancíř, prorazí i Ocas. Dřív jejich útok odhadoval špatně.

### 136.5 Rozehrané hry a různé verze

- Karta z doby před výchovou (`st` bez `vy` a `sk`) platí po staru do konce hry. Hvězdičky a výchova se nikdy nesčítají.
- **Hra rozehraná před 29. 12. 2026** má na kartách písmena `a` a `h`. Ta dál znamenají jeden bod (`RULES.BODY_OLD`), i s původními texty, takže se dohraje beze změny. Nové karty mají jiná písmena (`a2`, `h2`, `o2`), stará už nikdy nevzniknou.
- `Duel.VERSION` ani `K.VERSION` se nezvedly. Hra proti lidem se dohraje na svém balíku enginu podle otisku (98.7) a novou hru začnou oba na stejné nové verzi.
- **Odveta** po staré hře vezme vlastním tvorům dnešní sílu z Hnízda (`Hnizdo.renewDeck`, starou kartu pozná `Duel.isDated`). Tvor, který mezitím odešel, zůstane, jak byl.

### 136.6 Co hráč vidí

- **Karta v ruce:** naučená schopnost je zelená fajfka se znakem (blesk, zásah, zzz, vlajka, štít, náplast), protože platí při správné odpovědi. Na poli symbol zmizí, schopnost už proběhla. Zůstane jen modrý štít Ochrany, dokud chrání.
- **Panel karty:** „Bonus za správnou odpověď“ sečte bonus druhu, výdrž i schopnost do jedné věty. Když se celá nevejde, řekne schopnost jménem. Když by schopnost teď neudělala to hlavní, řekne to předem: „Lov teď nemá na koho zapůsobit.“, „Uspávání: nemá koho uspat, výdrž o 1 vyšší má sám.“, u Pomoci a Léčení stejně.
- **Detail (podržení):** blok **Výchova z Hnízda** s posílením a schopností. Na poli řekne, jestli schopnost proběhla. Všech 2 520 kombinací druhu, posílení, schopnosti a strany se vejde na 360 × 640 i 390 × 780. Nejdelší texty mají menší kartu (`du-detail-full`, do výšky 800 px).
- **Průběh:** bonus i schopnost jsou jeden krok s popiskem u zahraného tvora, jiskry letí k zasaženému a nad ním stojí číslo. Záznam říká „Máš bonus za správnou odpověď, Labuť použila schopnost Lov. Labuť má výdrž o 2 vyšší, Čáp ztratil 1 výdrž.“ a v pásu je, kdo a koho.
- **Návod** má stránky **Tvoji tvorové z Hnízda** (posílený útok, výdrž a obojí, co schopnost je, čím se učí) a **Schopnosti z hraní** (všech šest) se stejnými symboly a slovy jako na kartě. Na jednu stránku se osm řádků na 360 × 640 nevešlo.

### 136.7 Pro profil v Hnízdě

`duel-texty.js` nabízí `bodyName(t)`, `bodyText(t)` (`t` je písmeno z Hnízda: `a`, `h`, `V`) a `skillText(sk, idDruhu, rod)`. Věty jsou bez jména, `skillText` začíná „Když ho zahraješ po správné odpovědi, “ (nebo ji, podle druhu) a `bodyText(t, idDruhu)` má stejné zájmeno, bez druhu slovo tvora. `rod` ('m' nebo 'f') je pohlaví konkrétního tvora z Hnízda, bez něj platí rod druhu. Profil má „po správné odpovědi“, detail karty ve hře „v tahu se správnou odpovědí“, obojí znamená totéž (136.1).

### 136.8 Testy

`tests/duel-vychova.test.js` (pravidla, texty, záznam, balíček, roboti, server a telefon dají totéž), `tests/duel-hnizdo.test.js` (síla z Hnízda a odveta) a `tests/e2e-duel-vychova.test.js` (symboly, panel, všechny detaily, průběh a záznam v prohlížeči).

### 136.9 Dva body z jídla: měření (29. 12. 2026)

Skutečný motor, dvanáct dospělých, „volba u všech proti náhodné směsi všech tří“, 30 000 her na číslo (±0,3), 60 % správných odpovědí. Cíl byl 48 až 52 %.

| Pravidlo | Útok | Výdrž | Obojí |
|---|---|---|---|
| dřív jeden bod (výdrž 1, po správné odpovědi 2) | 48,5 % | 51,9 % | |
| **platí:** útok 2, výdrž 2 a po správné odpovědi 4, obojí 1 a 1 a po správné odpovědi 1 výdrž hrdinovi | **49,0 %** | **51,3 %** | **52,0 %** |

Zkoušené a zamítnuté (menší počty her, 3 000 až 30 000):

| Pravidlo | Útok | Výdrž | Obojí |
|---|---|---|---|
| čistě 2, 2, 1 a 1 | 58,2 % | 39,0 % | 53,6 % |
| výdrž po správné odpovědi 3, obojí bez bonusu | 53,8 % | 47,3 % | 49,9 % |
| výdrž po správné odpovědi 4, obojí bez bonusu | 51,1 % | 53,2 % | 47,0 % |
| výdrž po správné odpovědi 4, obojí po správné odpovědi výdrž o 1 | 46,2 % | 48,7 % | 56,4 % |
| výdrž vždy 3, obojí bez bonusu | 52,7 % | 49,7 % | 49,1 % |

Poslední řádek je nejkratší pravidlo a nezávisí na odpovědích, výdrž by ale dostala tři body místo dvou.

Závěrečné měření hotovým kódem (`N=20000 node scripts/duel-sim.js vychova`): útok 48,7, výdrž 51,3, obojí 51,7 %, Rychlost 50,3, Lov 48,4, Uspávání 51,8, Pomoc 49,7, Ochrana 49,8, Léčení 49 %. Náhodná výchova porazí půjčené karty v 97,4 % her (dřív 92,4 %).

- **Podle odpovědí:** s 50 % správných vychází útok 51,8, výdrž 46,9 a obojí 52,3 %, s 85 % správných 46,3, 53,8 a 51,6 %. Stejně to měl i jeden bod (útok 50,2 a 46,4, výdrž 49,7 a 53,8 %).
- **Podle druhů** (150 000 her, asi 10 800 na políčko): s útokem o 2 je nejvýš sýkora (54,4 %), žádný druh nepřesáhl 55 %. Legendární druhy mají 48,3 % s útokem, 49,7 % s výdrží a 49,5 % s obojím. S výdrží vychází nejvýš jedovatí tvorové, dvoubarva a ptakopysk 57,1 % (dřív 54,9 a 55,8), strašná 55,6 %. Nejníž je salamandra (45,9 %).
- **Hra:** začínající vyhraje 50,4 % (dřív 50,6), hra má 7,5 tahu jako dřív, únava rozhodne 3,3 % her (dřív 2,5).
- **Skrytá úroveň** (`RULES.POINTS.body` 0,5 → 1,5):

| Balíček | Dřív | Teď |
|---|---|---|
| 1 dospělý proti půjčeným kartám | 55,2 % | 58,8 % |
| 3 dospělí proti půjčeným kartám | 66,6 % | 73,5 % |
| 5 dospělých proti půjčeným kartám | 75,2 % | 83,7 % |
| 12 dospělých proti půjčeným kartám | 92,3 % | 97,5 % |

- **Roboti** (průměr přes devět soupeřů hotovým kódem, 700 her na políčko, při 50, 60 a 75 % správných): hráč s dobrými tvory vyhraje 56,1, 64,1 a 74,7 % (dřív 56,9, 65,2 a 75,9), průměrný 63,5, 69,5 a 78,6 % (dřív 62,5, 69,5 a 78,5). Bez `bodyHint` v doporučeném balíčku a u robota měl hráč s dobrými tvory 60,3 %, proto tam vnitřní údaj zůstal. Robot dává schopnost jen tvorovi s posílením, jak to je i u hráče.
