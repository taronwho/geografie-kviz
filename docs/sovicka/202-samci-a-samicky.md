## 202. Samci a samičky vypadají jinak (plán, 30. 12. 2026)

Uživatel 30. 12. 2026: „U těch kteří se liší bude potřeba udělat rozdílené vzhledy, minimálně u dospívajících a dospělých podle toho jaké jim bude přiřazeno pohlaví, tak aby to maximálně odpovídalo realitě.“

Prošly se všechny skutečné druhy ve hře podle nakresleného dospělého. Popis druhé podoby se před kreslením ověří u každého druhu ve dvou zdrojích.

### 202.1 Velký rozdíl: druhá podoba fází 4 a 5
| Druh | Nakreslený je | Jak vypadá druhý |
|---|---|---|
| Kos černý | samec | samice hnědá, zobák nahnědlý |
| Vrabec domácí | samec | samice šedohnědá, bez černé náprsenky, světlý proužek za okem |
| Kachna divoká | samec | samice hnědě skvrnitá, zobák oranžový s tmavou skvrnou, modré zrcátko má také |
| Pěnkava obecná | samec | samice šedohnědá, bílé pásky na křídle má také |
| Páv korunkatý | samec | samice hnědá s bílým břichem, zelený krk, bez vlečky |
| Vlhovec červenokřídlý | samec | samice hnědá, hustě čárkovaná |
| Poštolka obecná | samec | samice celá rezavě hnědá s příčnými proužky, hlava i ocas hnědé |
| Sovice sněžná | samec s málo skvrnami | samice bílá s hustým tmavým příčným vlnkováním |
| Kolibřík rubínový | samec | samice bez rubínového hrdla, hrdlo bílé |
| Hýl obecný | samec | samice má šedohnědou hruď, černou čepičku také |
| Slepice domácí | samice | kohout: velký hřeben a laloky, dlouhý srpovitý ocas |
| Pštros dvouprstý | samec | samice šedohnědá |
| Kvesal chocholatý | samec | samice bez dlouhých ocasních per, hlava kouřově šedá, červená jen vzadu na břiše |
| Kachnička mandarinská | samec | samice šedá, s bílým kroužkem kolem oka |
| Chameleon pardálí | samec | samice menší a jednobarevná, do broskvova nebo hněda |
| Ještěrka obecná | samec v jarní zeleni | samice hnědá s řadami tmavých skvrn |
| Šídlo královské | samec | samice má zelený zadeček s tmavým pruhem |
| Světluška větší | samec s krovkami | samice bez křídel, podobná larvě, svítí víc |
| Roháč obecný | samec | samice má kusadla krátká, bez „parohů“ |
| Goliáš obrovský | samec | samice bez růžku, hlava klínovitá na hrabání |

### 202.2 Malý rozdíl: stačí úprava stejného obrázku
Strakapoud velký (samice bez červené skvrny v týle), ledňáček říční (samice má spodní čelist červenou), kakadu žlutočečelatý (samice má duhovku hnědočervenou, samec skoro černou), sýkora koňadra (samice má užší pruh na břiše), agama vousatá (samec má tmavší vousy), tesařík alpský (samice má kratší tykadla), kareta obrovská (samec má delší ocas), mořský koník (samec má na břiše vak, samička ne), drozd stěhovavý (samice má hlavu světlejší).

### 202.3 Rozdíl, který hráč na obrázku nepozná
Ostatní ptáci, sovy, žáby a měkkýši se liší jen velikostí nebo skoro vůbec, takže zůstanou stejní. Hlemýžď je obojetník, vyobrazení se nemění.

### 202.4 Jak to postavit
- Podoba se řídí pohlavím, které tvor už má (`Nest.creatureSex`), a platí od fáze 4. Mladší fáze jsou společné, mláďata se v přírodě také neliší. Ukládat není potřeba nic nového a schéma se nemění.
- Vzhled `Nest.lookOf` dostane za barvu značku druhé podoby, druh se dál čte `split('~')[0]`.
- `FIXED_SEX` u hýla, slepice, kvesala a mandarinky se uvolní jen pro nově vylíhnuté, ať se nikomu nezmění pohlaví ani jméno tvora, kterého už má.
- Každá podoba potřebuje tělo, výrazy a křídla ve fázi 4 a 5 a všechny barvy ze `scripts/hnizdo-barvy.py`. Pohádkové barvy platí i pro samice.
- Obrázek dospělého v albu, na kartě a v duelu ukazuje podobu konkrétního tvora, obecná karta druhu zůstává.
- Pořadí: nejdřív druhy, které hráči už mají, pak ostatní z 202.1, nakonec 202.2.
