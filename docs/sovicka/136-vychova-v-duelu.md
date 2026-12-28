## 136. Výchova v Karetním duelu (27. 12. 2026)

Uživatel schválil výchovu z oddílu 135: jídlo posiluje útok nebo výdrž, hraní učí schopnost a obojí si tvor nese do duelu. Hvězdičky z Pouta v duelu tím končí, v Hnízdě talent zůstává. Pouto dál určuje výdrž hrdiny. Tento oddíl popisuje stranu duelu.

### 136.1 Pravidla

**Jídlo posiluje útok, nebo výdrž. Hraní učí schopnost.** Slovo „tělo“ se hráči nikde neukazuje, protože bylo matoucí (připomínka uživatele 27. 12. 2026). Kontroluje to `tests/duel-vychova.test.js`.

| Z Hnízda | V duelu | Pole karty |
|---|---|---|
| Posílený útok | útok o 1 vyšší | `vy: 'a'` |
| Posílená výdrž | výdrž o 1 vyšší, a při správné odpovědi o 2 | `vy: 'h'` |
| Rychlost | při správné odpovědi smí zaútočit hned, i na hrdinu | `sk: 'r'` |
| Lov | při správné odpovědi ztratí tvor soupeře s nejvyšším útokem 1 výdrž | `sk: 'l'` |
| Uspávání | při správné odpovědi nesmí tvor soupeře s nejvyšším útokem v příštím tahu útočit | `sk: 's'` |
| Pomoc | při správné odpovědi mají ostatní tvoji tvorové na poli výdrž o 1 vyšší | `sk: 'p'` |

- Dospívající tvor má jen posílení, dospělý posílení i schopnost, mládě nic. Zdroj je `Nest.duelVychova(c, id)`.
- „Při správné odpovědi“ znamená, že tvor byl zahraný v tahu, ve kterém hráč na otázku odpověděl správně. Stejně jako u bonusů druhu.
- Půjčená karta, karta ze Sbírky a mládě výchovu nemají, i kdyby ji karta nesla.
- Čísla jsou v `RULES.BODY`, `RULES.SKILLS`, `RULES.SKILL_SWAP` a `RULES.POINTS` v `duel-katalog.js`.

### 136.2 Rozhodnutí v nejasných místech

| Otázka | Rozhodnutí | Proč |
|---|---|---|
| Víc tvorů má stejný nejvyšší útok | ten s nižší výdrží, pak ten, kdo je na poli nejdéle | výsledek je vždy předvídatelný a Lov častěji někoho dorazí |
| Který útok se počítá | ten, který karta právě ukazuje, tedy i s Prostředím a posilou do konce tahu | hráč vidí na ploše totéž, co počítá hra |
| Skrytý tvor | Lov ani Uspávání ho nenajdou | skrytý tvor nejde zasáhnout ani jinou mířenou kartou |
| Vejce | nikdy není cílem a Pomoc mu výdrž nepřidá | vejce se rozbíjí jen útokem |
| Pancíř a Ocas | platí i proti Lovu | je to zranění jako každé jiné |
| Uspávání a tvor, který už spí | vezme dalšího v pořadí | druhé Uspávání by jinak přišlo nazmar |
| Prázdné pole soupeře | nic se nestane a panel karty to řekne předem | hráč ví, že s tvorem může počkat |
| Pomoc bez dalšího tvora na poli | výdrž o 1 vyšší má zahraný tvor sám | bez toho byla Pomoc zřetelně nejslabší (46,3 %) |
| Rychlost u devíti druhů, které hned útočí samy | místo ní útok o 1 vyšší při správné odpovědi | jinak by z naučené schopnosti neměly nic. Karta říká „Zaútočit hned smí vždycky“ |
| Rychlost u výpadu | smí hned zaútočit i na hrdinu | výpad sám smí hned jen na tvora |
| Rychlost u šneka | hned smí jen na tvora | na hrdinu šnek neútočí nikdy |

Kdo je tímto Lovem poražený, ubere svému hrdinovi výdrž jako při každé jiné porážce.

### 136.3 Měření

Skutečný motor, `node scripts/duel-sim.js vychova 12000`, přesnost asi ±1 %.

| Dvanáct dospělých | Výhra |
|---|---|
| náhodná výchova proti dřívějším ★★★ | 51,0 % |
| posílená výdrž u všech proti náhodné výchově | 53,0 % |
| posílený útok u všech proti náhodné výchově | 47,4 % |
| posílení podle rady k druhu proti náhodné výchově | 55,5 % |
| Rychlost u všech proti náhodné výchově | 50,8 % |
| Lov u všech proti náhodné výchově | 49,5 % |
| Uspávání u všech proti náhodné výchově | 46,8 % (v delším měření 30 000 her 47,8 %) |
| Pomoc u všech proti náhodné výchově | 51,2 % |
| náhodná výchova proti půjčeným kartám | 92,3 % (dřív ★★★ 92,0 %) |

- **Začínající hráč** vyhraje 50,4 % her (280 000 her, náhodná výchova proti náhodné), průměrná hra má 7,3 tahu.
- **Útok proti výdrži podle druhu:** u tvora s útokem 1 je posílený útok lepší o 0,8 bodu, u útoku 2 vyjdou stejně, u útoku 3 je horší o 0,9, u útoku 4 o 1,1 a u útoku 5 o 2,1 bodu. Jedovatým druhům útok nepomůže (−3,3), porazí i s malým.
- **Rada k druhu** (`bodyAdvice`) vychází z tohoto měření. Rada ke schopnosti není, protože rozdíl mezi schopnostmi nebyl u žádné skupiny druhů spolehlivě vidět.
- **Zkoušené a zamítnuté:** Pomoc sobě vždy 57,0 %, Pomoc ostatním o 2 výdrže 56,4 %, Pomoc jen ostatním 46,3 %.

**Proti robotům** se obtížnost nezměnila. Průměr přes devět soupeřů, 1 500 her na každé políčko:

| Hráč | Správně 50 % | 60 % | 75 % |
|---|---|---|---|
| průměrný, dřív s hvězdičkami | 62,3 % | 69,2 % | 78,8 % |
| průměrný, s výchovou | 62,6 % | 69,7 % | 79,4 % |
| s dobrými tvory, dřív s hvězdičkami | 56,3 % | 64,9 % | 76,2 % |
| s dobrými tvory, s výchovou | 56,7 % | 64,6 % | 75,1 % |

### 136.4 Body síly, balíček a roboti

- Vlastní tvor 1 bod, posílení půl bodu, schopnost půl bodu. Dospělý má tedy 2 body jako dřív s ★★★, dospívající 1,5.
- **Doporučený balíček** dá mezi stejně silnými přednost tomu, komu posílení k druhu sedí, a teprve pak vzácnějšímu a dražšímu. Bez toho vybíral drahé silné útočníky s posíleným útokem a hráč s dobrými tvory proti středním a těžkým robotům vyhrával jen 41 % her místo 51 %.
- **Robot** dostane za stejné body stejnou výchovu jako hráč: posílení podle rady k druhu, schopnosti častěji podle své povahy (`STYLES[…].sk` v `duel-boti.js`). Při výběru karty počítá, co schopnost teď udělá, a po špatné odpovědi si ji raději nechá na příště.
- Robot nově ví, že Strakapoud a další druhy, které prorazí Pancíř, prorazí i Ocas. Dřív jejich útok odhadoval špatně.

### 136.5 Rozehrané hry a různé verze

- Karta z doby před výchovou (`st` bez `vy` a `sk`) platí po staru do konce hry. Hvězdičky a výchova se nikdy nesčítají.
- `Duel.VERSION` ani `K.VERSION` se nezvedly. Hra proti lidem se dohraje na svém balíku enginu podle otisku (98.7) a novou hru začnou oba na stejné nové verzi.
- **Odveta** po staré hře vezme vlastním tvorům dnešní sílu z Hnízda (`Hnizdo.renewDeck`). Tvor, který mezitím odešel, zůstane, jak byl.

### 136.6 Co hráč vidí

- **Karta v ruce:** naučená schopnost je zelená fajfka se znakem (blesk, zásah, zzz, vlajka), protože platí při správné odpovědi. Na poli symbol zmizí, schopnost už proběhla.
- **Panel karty:** „Bonus za správnou odpověď“ sečte bonus druhu, výdrž i schopnost do jedné věty. Když se celá nevejde, řekne schopnost jménem.
- **Detail (podržení):** blok **Výchova z Hnízda** s posílením a schopností. Na poli řekne, jestli schopnost proběhla. Všech 1 552 kombinací druhu, posílení, schopnosti a strany se vejde na 360 × 640 i 390 × 780. Nejdelší texty mají na nízkém displeji menší kartu (`du-detail-full`).
- **Průběh:** bonus i schopnost jsou jeden krok s popiskem u zahraného tvora, jiskry letí k zasaženému a nad ním stojí číslo. Záznam říká „Máš bonus za správnou odpověď, Labuť použila schopnost Lov. Labuť má výdrž o 1 vyšší, Čáp ztratil 1 výdrž.“ a v pásu je, kdo a koho.
- **Návod** má třináctou stránku **Tvoji tvorové z Hnízda** se stejnými symboly a slovy jako na kartě.

### 136.7 Pro profil v Hnízdě

`duel-texty.js` nabízí `bodyName(vy)`, `bodyText(vy)`, `skillText(sk, idDruhu)` a `bodyAdvice(idDruhu)` (`'a'`, `'h'` nebo `''`, když je to jedno). Věty jsou bez jména, `skillText` začíná „Když ho zahraješ po správné odpovědi, “ (nebo ji, podle druhu) a `bodyText(vy, idDruhu)` má stejné zájmeno, bez druhu slovo tvora. Profil má „po správné odpovědi“, detail karty ve hře „v tahu se správnou odpovědí“, obojí znamená totéž (136.1).

### 136.8 Testy

`tests/duel-vychova.test.js` (pravidla, texty, záznam, balíček, roboti, server a telefon dají totéž), `tests/duel-hnizdo.test.js` (síla z Hnízda a odveta) a `tests/e2e-duel-vychova.test.js` (symboly, panel, všechny detaily, průběh a záznam v prohlížeči).
