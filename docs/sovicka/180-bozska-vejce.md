## 180. Božská vejce: první tři (30. 12. 2026)

Nový stupeň vajec nad legendárními. Rozhodnutí uživatele 30. 12. 2026: první tři vejce, péče hvězdami, jeden vzhled bez barev, v duelu karta prostředí, předem je vidět jen obrys a cíl. Prahy a ověřená fakta o tvorech jsou v oddílu [139](139-bozska-vejce-za-cile.md), obrázky v [docs/obrazky/139-bozska-vejce.md](../obrazky/139-bozska-vejce.md).

### 180.1 Vejce, cíle a tvorové
| Vejce | Id | Cíl (dospělí doma u hráče) | Tvor | Karta prostředí |
|---|---|---|---|---|
| Vejce chaosu | `bozske1` | 2 různí super vzácní nebo legendární | Pchan-ku (`pchanku`) | Zrod světa (`zrod`) |
| Vejce úsvitu | `bozske2` | 10 různých ptáků včetně sov | Velký Kejhal (`kejhal`) | První svítání (`svitani`) |
| Vejce Nilu | `bozske3` | 3 různí bezobratlí | Cheprer (`cheprer`) | Cesta slunce (`cesta`) |

- Počítají se druhy z `Nest.raised(state)`, tedy i tvorové vychovaní dřív. Práh se smí jen snížit. Božský tvor se do cílů nepočítá.
- Vejce nepadá náhodně, není v balíčcích, Tržnici ani v daru od Mudrlanta (jen vývojářské okno). Darovat, vyměnit ani prodat ho nejde, ani vylíhlého tvora. Server je v katalogu nemá, takže takovou nabídku odmítne, a schéma se kvůli nim nemění.
- Každé vejce dostane hráč jednou. Id vejce i klíč odměny jsou pevné (`bozske1`, `bozske|bozske1`), takže dvě zařízení nevyrobí dvě vejce.

### 180.2 Péče: živí se věděním
Vejce se nezahřívá. Za každý den s aspoň jednou správnou odpovědí v kterékoli hře se rozsvítí jedna hvězda (`Nest.divineStar`, volá `app.js` ze zápisu statistik), i když je vejce ve skladu. S 21 hvězdami se líhne. Vynechaný den nic nebere a vejce nevychladne. Hvězdy jsou dny růstu (`c.grown`), takže se mezi zařízeními sčítají. Tvor pak roste jako ostatní, dospělý je za 63 dní péče po vylíhnutí.

### 180.3 Domov a obrazovky
- Každý tvor má svůj domov: Pchan-ku Hvězdný kruh (`hvezdnykruh`), Velký Kejhal První pahorek (`pahorek`) a Cheprer Zlaté duny (`duny`). Vejce jde od 30. 12. 2026 rovnou do domova svého tvora (`Domovy.ownHomeEgg`, stejná cesta jako Novoroční vejce na louku), při obsazeném domově do skladu. Vejce, které dřív leželo v Tajemném hnízdě, se přestěhuje samo. Dospělý tvor v domově zůstane, do Sovího lesa neodchází (oddíl 198).
- Část `nest-bozske-ui.js`: okno za splněný cíl, panel s hvězdami místo zásoby (malovaná obloha podle vejce a 21 hvězd spojených do souhvězdí, `SKIES`, obrázky v oddílu 154 `docs/obrazky/154-hvezdna-obloha.md`), zpráva o nové hvězdě a cíl s postupem v Atlasu vajec (oddíl Božská). Dokud hráč vejce nemá, vidí jen obrys, cíl a postup.
- Cheprer má křídla až jako brouk (`wingsFrom: 4`), larva a kukla se jen zavrtí.

### 180.4 Karetní duel
Božský tvor nebojuje, není hrdinou ani kartou tvora a jídlo s hraním ho do duelu nic neučí (`bezVychovy`). Kdo ho má doma nebo v lese dospělého, má při stavbě balíčku jeho kartu prostředí. Karta stojí 2 a platí pro oba hráče, dokud ji nenahradí jiné prostředí:
- **Zrod světa:** každý tvor na poli má výdrž o 1 vyšší.
- **První svítání:** kdo na začátku svého tahu odpoví správně, vezme si z balíčku o 1 kartu víc.
- **Cesta slunce:** na konci tahu dostane každý zraněný tvor hráče, který je na tahu, zpět 1 výdrž.

Síla podle `node scripts/duel-sim.js prostredi`: hráč s kartou vyhrál 47,3 až 47,8 % her, u dosavadních prostředí (Jezírko, Louka, Skála) 47,5 až 47,6 %.

### 180.5 Co přijde
Fanés, Pariacaca, Quetzalcoatl a tajný Símurgh (oddíl 139). Obrázky až po svolení uživatele.
