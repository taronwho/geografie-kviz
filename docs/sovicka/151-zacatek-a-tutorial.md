## 151. Začátek pro nováčky a celý tutoriál (28. 12. 2026)

Dřív nový hráč nejdřív prošel dvanáct kroků výkladu a teprve pak hrál, první vejce dostal až třetí den. Schválený postup
(uživatel 28. 12. 2026) je opačný: **nejdřív hrát, hned odměna, pak teprve nabídka prohlídky**, a zbytek se vysvětlí ve chvíli,
kdy ho hráč potřebuje. Texty tutoriálu mají být stručné a jednoznačné.

### Průchody (`FLOWS` v `tutorial.js`)

- **`first`** (první spuštění): uvítání, otázka (nápověda, odpověď, výsledek), vejce, nabídka prohlídky, prohlídka, závěr.
- **`full`** (tlačítko Tutoriál na záložce Já a v Nastavení): jen prohlídka, na konci vlevo **Zkusit otázku**.
- **`question`**: jen otázka (z konce prohlídky).

Krok má `id`, díl `part` (`start`, `try`, `tour`), způsob `mode` a cíl `target` (seznam selektorů, rámeček je obejme všechny):
`card` okno uprostřed, `info` zvýraznění, na které se klepnout nedá, `tap` prvek jde použít, `quiet` tutoriál na stránce není.

| Krok | Text |
|---|---|
| uvítání | Zahraj si první otázku. Hned po ní dostaneš dárek. |
| nápověda | Když nevíš, klepni na Nápovědu. Každá ti ubere bod. |
| odpověď | Klepni na odpověď, která je podle tebe správná. (psaní: Napiš odpověď a potvrď ji.) |
| výsledek | Tady vidíš, jak to dopadlo a kolik XP dostáváš. |
| vejce | (okno „Mudrlant něco našel“, pak Hnízdo s vlastním průvodcem, oddíl 42) |
| nabídka | Ukázat ti celou hru? Krátká prohlídka ti ukáže, kde co najdeš. |
| Úroveň a XP | Za hraní dostáváš XP a postupuješ na vyšší úroveň. Klepnutím na sovu otevřeš zajímavost dne. |
| Série a ochrana | Plamínek počítá, kolik dní v řadě hraješ Kvíz dne nebo Dnešní otázky. Štít zachrání sérii, když den vynecháš. |
| Soutěž dne | Tyhle hry mají všichni hráči stejné. Boss týdne se mění každé pondělí, ostatní každý den. |
| Hry dne | Krátké hry, každý den nové. Pod tlačítkem Všechny hry najdeš i ty dohrané a hry z minulých dnů. |
| Hnízdo | Odtud se dostaneš ke svému vejci a tvorům. Starej se o ně, stačí jedna krátká návštěva denně. |
| Hrát | Tady hraješ, kolik chceš: mix všech témat, jedno téma, nebo některý z režimů pod nimi. |
| Soupeři | bez přihlášení: Karetní duel s boty si zahraješ hned. Hry proti jiným hráčům se otevřou, když se přihlásíš přes Google. |
| | přihlášení: Tady hraješ proti ostatním: Výzvy, Dobývání, Turnaje a Karetní duel. Duel a Dobývání jdou hrát i s boty. |
| Postup | Tady najdeš svou úroveň, odznaky a sbírky. Za cíle týdne a stupně sezóny dostáváš odměny. |
| Já | bez přihlášení: Přihlas se tady, jinak se postup uloží jen v tomhle zařízení. Najdeš tu i nastavení hry a oblékání Mudrlanta. |
| | přihlášení: Tady upravíš svůj profil, oblékneš Mudrlanta a změníš nastavení hry. |
| závěr | Začni třeba zvýrazněnou hrou. Tutoriál najdeš kdykoli na záložce Já úplně dole. |

- **Pravidla pro texty** (hlídá `tests/tutorial.test.js`): nejvýš dvě věty a 115 znaků, bez středníků a tří teček. Čistý den je
  překvapení, vzácnosti a počty tvorů se neprozrazují, takže v tutoriálu nejsou.
- **Prohlídka přepíná záložky doopravdy** (dřív jen ukazovala spodní lištu): hráč při textu o záložce vidí její obsah.
- **Počítadlo** jde po dílech („Krok 1 z 3“, „Krok 1 z 9“). Co hráč nemá (Hnízdo bez vejce, dohraná Soutěž dne), se
  vynechá a do počítadla se nepočítá (`off`, spočítá se u prvního kroku prohlídky).
- **Oznámení** nahoře se při každém novém kroku schová (`hush`), jinak by leželo přes zvýrazněnou hlavičku.

### Vejce hned po první otázce

`OFFER_AFTER_DAYS` v `nest.js` je **1** (dřív 3 dny hraní). Kdo vejce odmítne, dostane nabídku znovu za týden, nejvýš třikrát.
U okna s vejcem a v Hnízdě tutoriál mlčí a jeho prvek na stránce není, aby neblokoval průvodce Hnízdem. Ozve se, až je hráč
zase na záložce Dnes. Průvodce vejcem má tři kroky (oddíl 42): zahřátí, kdy se vylíhne, Tržnice a Víc.

### Kdy se spouští a co se pamatuje

- Uloženo v `mudrlant.tutorial`: `{how:'running', v:2, flow, at, off}` (krok podle `id`, ne podle čísla) nebo `{how:'done'|'skipped'}`.
  Starší zápis s číslem kroku: kdo už hrál, dostane nabídku prohlídky, ostatní uvítání.
- Hráč, který už odpověděl aspoň na jednu otázku, uvítání nedostane (na nové zařízení mohl přijít postup z účtu).
- Obnovení stránky nebo Zpět uprostřed otázky: bez odpovědi znovu uvítání, po odpovědi rovnou vejce.
- Když se otázka nenačte do 8 s, bublina nabídne **Přeskočit krok** a pokračuje se dál.
- Přeskočit i Escape ukončí celý tutoriál a řekne, kde ho hráč najde.
- První otázka se nikdy nevybere na mapě (nemá nápovědu ani možnosti).

### Vysvětlení při prvním otevření her

Prošly se všechny hry. Dost jasné vysvětlení napoprvé měly Dnešní otázky, Kvíz dne, Tajemná otázka, Boss týdne, Řetězovka,
Řazení, Skládačka, obě Hádej, Bleskovka, Přežití, Učení, Karetní duel, Dobývání i Turnaje. Doplněno a opraveno:

- **Váhy** žádné neměly: okno **Jak se hraje** (`RULES` ve `vahy-ui.js`) se ukáže jednou hráči, který Váhy ještě nedohrál, pak ho
  otevře otazník v hlavičce. Čas hry při otevřeném okně stojí. Klíč `mudrlant.vahy.pravidla` platí jen pro zařízení.
- **Hádej, co jsem**: místo „Cena je na žetonu, položená otázka uvolní místo.“ je „Číslo u otázky říká, kolik bodů stojí.“
- **Hádej, kde jsem**: místo „Neznámé místo nic nestojí.“ je „Název, který hra nezná, se nepočítá.“

Testy: `tests/tutorial.test.js`, `tests/e2e-tutorial.test.js`, `tests/nest-pruvodce.test.js`, `tests/e2e-nest-pruvodce.test.js`,
`tests/vahy-ui.test.js`, `tests/e2e-vahy.test.js`.
