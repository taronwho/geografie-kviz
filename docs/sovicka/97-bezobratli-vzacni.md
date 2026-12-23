## 97. Devět bezobratlých ze super vzácných mezi vzácné (23. 12. 2026, schéma 101)

Přání uživatele z 22. 12. 2026: beruška, vážka, světluška, tarantule, roháč, šnek, ruměnice, tesařík a goliáš nemají být super vzácní,
ale vzácní, a mají mít „maximálně realistické vajíčka“ jako ostatní vzácné druhy. Nic, co hráč má, se nesmí ztratit ani zhoršit.

### Co se pro hráče mění

| | Dřív | Od 24. 12. 2026 |
| --- | --- | --- |
| Kde se vezmou | vlastní super vzácné vejce, vzácně překvapení | vzácné vejce, jeden z 33 vzácných druhů |
| Vejce | Jantarové, Vážčí a další (starší vejce) | přírodní vejce druhu s nátěrem (oddíl [82](82-realisticka-vejce.md)) |
| Barvy | Původní, 10 běžných, 2 vzácné, Zlatá | totéž a Měsíční, beruška dál i Zlatotečka a Vitrážová |
| Sovím les | bez hnízdění | dva stejného druhu můžou být pár a mít vejce |
| Karetní duel | jen vlastní | i půjčení, vzácná karta se stejnými čísly |
| Domov | louka, jezírko, prales, starý kmen | beze změny |

Vážka se celým jménem jmenuje **Šídlo královské** (*Anax imperator*, tak se druh česky jmenuje), krátké jméno Vážka zůstalo.

### Co hráči zůstane

- **Starší vejce** ve skladu, v hnízdě i v nabídce Burzy je dál super vzácné: stejný obrázek, jméno, cena, líhnutí i vlastní druh. Tvary
  mají v `EGG_SHAPES` příznak `old: true`: nikde nepadají (`LIVE_SUPER`), v Atlasu vajec je vidí jen ten, kdo je má nebo měl.
- **Tvor**, který se vylíhl před `BUG_FROM` nebo je ze staršího vejce, má dál vše jako super vzácný: třídu karet, šance na barvy, cenu,
  pravidla darování i nápis na kartě. Rozhoduje `rankOf(c)`, ne `SPECIES[sp].tier`.
- **Karty** ve Sbírce karet z doby před přesunem zůstanou super vzácné (`sbTier`).
- **Neotevřený balíček** získaný před přesunem dá starší super vzácné vejce. Balíček složený po přesunu má u bezobratlého značku `b: 1`
  a dá vzácné vejce (`packTier(sp, p)`). Pravděpodobnosti vzácností v balíčku jsou stejné.
- Ustálená barva dospělého se nemění, vzory berušky taky ne.

Burza, výměny a dárky (`Nest.cardDay`, test v `tests/nest-bezobratli.test.js`):

- **Tvor a vejce** nesou den líhnutí i svůj tvar, takže starší zůstane super vzácný i u kupujícího.
- **Karta** v nabídce nese jen druh, styl, barvu a pózu (`nest_market_card`, `nest_card_item`). O vzácnosti proto rozhoduje den nabídky
  (`created_at`): z doby před přesunem je u nového majitele super vzácná, i když se dražba či výměna vyřídí až po něm, pozdější je vzácná.
- Náhled bere týž den jako přijetí (`dataOf` v `nest-burza-karta-ui.js`), takže nový majitel dostane přesně kartu, kterou viděl. Vlastní
  karta v okně prodeje a výměny se ukáže tak, jak ji dostane druhá strana, a u potvrzení prodeje je věta, že na kartě kupujícího bude
  „vzácný druh“ (`Nest.cardDrops`). Ve Sbírce karet a u tvora zůstane majiteli super vzácná.
- **Balíček karet**: neotevřený balíček prodat nejde. Hráčův starší balíček dá dál super vzácné karty, balíček od Mudrlanta se losuje až při
  převzetí, takže je bezobratlý v něm vzácný. Jednotlivá karta od Mudrlanta se řídí dnem dárku.

### V kódu

- `SPECIES[sp].bug: true` a `isBugSp(sp)`: bezobratlý není sova, pták ani plaz. Fáze mají jména tvorů (`CREATURE_PHASES`), karta nápis
  „Vzácný tvor“, texty o hnízdění v páru mluví o tvorech, ne o ptácích.
- `BUG_FROM = '2026-12-24'` (`nest.js`): den po nasazení, aby tvor vylíhnutý v den nasazení ještě starou verzí o nic nepřišel. Když se
  nasazení posune, posune se i den. Pozdější datum nikomu neublíží, jen je pár nových kusů super vzácných.
- `wasSuper(sp, day)` je vzácnost druhu v daný den, `rankOf(c)` vzácnost konkrétního tvora. **Nový kód nesmí u konkrétního tvora
  číst `SPECIES[c.sp].tier`**, jinak starší tvorové přijdou o výhody.
- **Šance skupin se nemění** (`LEGEND_CHANCE`, `SURPRISE_RARE`, `SURPRISE_SUPER`, `SUPER_FROM_RARE`, `SUPER_DAILY`): super vzácné vejce vybírá
  z menšího počtu druhů, takže zbylé super vzácné druhy padají častěji, a vzácné vejce z 33 druhů místo 24.
- **Měsíční barva** má u každého bezobratlého vlastní pravidlo (`scripts/hnizdo-barvy.py`, `docs/obrazky/83-prebarveni.md`).
- **Přírodní vejce** jsou v `REAL_EGGS` (`nest-realvejce.js`), obrázky v `docs/obrazky/106-prirodni-vejce-bezobratlych.md`. Všech devět je
  ve skupině G nebo H, v atlasu mají místo Sezení řádek Líhnutí. U sklípkana a tesaříka dobu líhnutí věrohodný zdroj
  neuvádí, řádek proto chybí.

### Karetní duel

V `duel-katalog.js` má devět druhů `t: 'V'`, čísla a schopnosti karet se nezměnily, takže `VERSION` zůstala 2 a rozehrané hry se nezahodí.
Vzácné karty se půjčují, proto je bezobratlých v balíčcích víc. Simulace balíčků hráčů (`hraci`, 60 000 her, 80 druhů) před změnou a po ní:

| Skupina | Před | Po |
| --- | --- | --- |
| Bezobratlí | 51,1 % | 50,2 % |
| Ptáci | 49,8 % | 49,8 % |
| Sovy | 50 % | 49,9 % |
| Plazi a obojživelníci | 49,9 % | 50 % |
| Bájní tvorové | 53,1 % | 53,1 % |
| Savci | 51,2 % | 52,3 % |

Všechny skupiny jsou v pásmu 46 až 54 %. Podíl bezobratlých v balíčcích stoupl z 3,1 na 12,8 %. Po druzích: roháč 47,9, světluška 49,1,
tesařík 49,1, ruměnice 50, vážka 50,1, beruška 50,5, goliáš 51,2, hlemýžď 51,6 a sklípkan 52,2 %. Hlemýžď byl před změnou na 53,3 %, nižší
váhu při půjčování proto nepotřebuje.

### Server (schéma 101)

`nest_admin_catalog()`: devět druhů je `vzacne` s paletou `malba`, paleta nově připojí i vlastní vzory druhu (beruška). Starší tvary vajec
zůstávají `super`, takže nabídky v Burze a vejce od správce se nemění. Tabulky ani data hráčů se nemění.
`supabase/aktualizace-100-na-101.sql`, ověřeno 98 → 101, 99 → 100 → 101 i 100 → 101 (dvakrát po sobě) proti celému `schema.sql`.

### Testy

`tests/nest-bezobratli.test.js` (starší vejce, tvorové, karty a balíčky, nové kusy, šance, atlas, páry), počty druhů v `tests/nest.test.js`,
`tests/nest-atlas.test.js` a `tests/nest-barvy.test.js`, katalog v `tests/sql-nest-mudrlant.test.js`.
