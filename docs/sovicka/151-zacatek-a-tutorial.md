## 151. Začátek pro nováčky a celý tutoriál (28. 12. 2026)

Dřív nový hráč nejdřív prošel dvanáct kroků výkladu a teprve pak hrál, první vejce dostal až třetí den. Schválený postup
(uživatel 28. 12. 2026) je opačný: **nejdřív hrát, pak nabídka prohlídky, a Hnízdo až po nějaké době hraní**. Zbytek se vysvětlí
ve chvíli, kdy ho hráč potřebuje. Texty tutoriálu mají být stručné a jednoznačné.

### Průchody (`FLOWS` v `tutorial.js`)

- **`first`** (první spuštění): uvítání, otázka (nápověda, odpověď, výsledek), nabídka prohlídky, prohlídka, závěr.
- **`full`** (tlačítko Tutoriál na záložce Já a v Nastavení): jen prohlídka, na konci vlevo **Zkusit otázku**.
- **`question`**: jen otázka (z konce prohlídky).

Krok má `id`, díl `part` (`start`, `try`, `tour`), způsob `mode` a cíl `target` (seznam selektorů, rámeček je obejme všechny):
`card` okno uprostřed, `info` zvýraznění, na které se klepnout nedá, `tap` prvek jde použít.

| Krok | Text |
|---|---|
| uvítání | Zahraj si první otázku. Pak ti ukážu, co všechno tu najdeš. |
| nápověda | Když nevíš, klepni na Nápovědu. Každá ti ubere bod. |
| odpověď | Klepni na odpověď, která je podle tebe správná. (psaní: Napiš odpověď a potvrď ji.) |
| výsledek | Tady vidíš, jak to dopadlo a kolik XP dostáváš. |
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

### Vejce až po 15 otázkách

První verze z 28. 12. dopoledne dávala vejce hned po první otázce a posílala hráče do Hnízda. Uživatel ji zkusil jako nový hráč: „hráč pak
nebude vědět, co má dělat“, „to vejce je moc brzo, někteří hráči to budou chtít hrát jen jako kvízovou hru“, „nemusí to být až druhý den,
ale až po nějaké době hraní“. Proto:

- Mudrlant vejce nabídne po **15 odpovězených otázkách** v kterékoli hře (`OFFER_AFTER_ANSWERS` v `nest.js`), klidně hned první den. Kdo hraje
  hlavně hry bez otázek (Váhy, Skládačka, Hádej), dostane nabídku **třetí den hraní** (`OFFER_AFTER_DAYS`).
- **Okno „Mudrlant něco našel“ se na Dnes jednou otevře samo** (`offerSoon` v `nest-pruvodce-ui.js`), nikdy přes rozehranou hru, oslavu ani
  jiné okno (stejná pravidla jako okno s dárkem, `giftPopupCalm` v `app.js`). Zavřené okno se samo nevrátí, na Dnes zůstane řádek
  **Mudrlant něco našel**. Že se už otevřelo, je ve stavu Hnízda (`nap.prvniVejce`) a platí pro všechna zařízení.
- Okno říká, že **Hnízdo je dobrovolné** a všechny hry jdou hrát i bez něj. Kdo klepne na Teď ne, dostane nabídku znovu za týden, nejvýš třikrát.
- Hnízdo vysvětlí vlastní průvodce, až do něj hráč poprvé přijde (oddíl 42): u vejce celé Hnízdo i cestu zpátky ke hrám, po vylíhnutí péči o tvora.

### Kdy se spouští a co se pamatuje

- Uloženo v `mudrlant.tutorial`: `{how:'running', v:2, flow, at, off}` (krok podle `id`, ne podle čísla) nebo `{how:'done'|'skipped'}`.
  Starší zápis s číslem kroku: kdo už hrál, dostane nabídku prohlídky, ostatní uvítání.
- Hráč, který už odpověděl aspoň na jednu otázku, uvítání nedostane (na nové zařízení mohl přijít postup z účtu).
- Obnovení stránky nebo Zpět uprostřed otázky: bez odpovědi znovu uvítání, po odpovědi nabídka prohlídky.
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
