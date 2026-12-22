## 89. Tři noví tvorové: užovka stromová, varan krajkový a ježura (22. 12. 2026, schéma 97)

Uživatel je vybral z návrhu pro Karetní duel (oddíl 85.26). Dva vzácní plazi padají ze vzácných vajec jako chameleon a ještěrka,
ježura je super vzácná a má vlastní **Bodlinkové vejce** (`bodlinkove`). Obrázky, prompty a cena jsou v
`docs/obrazky/97-uzovka-varan-jezura.md`. Všichni tři jsou bez křídel: protřepání se dělá kódem (načepýření) jako u ještěrky a ptakopyska.

| | Užovka stromová | Varan krajkový | Ježura australská |
| --- | --- | --- | --- |
| Klíč | `uzovka` | `varan` | `jezura` |
| Latinsky | *Zamenis longissimus* | *Varanus varius* | *Tachyglossus aculeatus* |
| Vzácnost a rod | vzácná, ona | vzácný, on | super vzácná, ona |
| Vejce | vzácné vejce, přírodní `vejce-prirodni-uzovka` | vzácné vejce, přírodní `vejce-prirodni-varan` | Bodlinkové (`vejce-bodlinkove`) |
| Barvy | 13 pohádkových, Původní a Měsíční | 13 pohádkových, Původní a Měsíční | 13 pohádkových a Původní |
| Domov | Kamenná zídka (`zidka`) | Australský potok (`potok`) | Australský potok (`potok`) |
| Oblíbené jídlo a hračka | myší sušenka, šiška | maso, míček z peří | brouci, klubíčko |
| Talent strážce | Lezkyně bez rukou (myší sušenka) | Pán stromů (maso) | Lepkavý jazyk (brouci a 2 peříčka) |
| Karetní duel | Plazi, cena 3, 2/5, Přelet, Škrcení | Plazi, cena 4, 4/4, Lovec ptáků | Savci, cena 4, 3/5, Svine se, Bodliny |

### Pravidla ve hře

- **Šance se nemění.** Vzácné vejce vybírá z 24 vzácných druhů místo 22 a super vzácné z 21 celoročních nelegendárních vajec místo 20.
  `LEGEND_CHANCE`, `SUPER_FROM_RARE`, `SUPER_DAILY` ani překvapení při líhnutí se nezměnily.
- **Domov:** v jednom domově bydlí vždy jen jeden mladý tvor. U Australského potoka jsou teď tři druhy (ptakopysk, varan, ježura), takže
  další vejce počká ve skladu, než první dospěje. Vlastní domov (třeba Blahovičníkový háj s termitištěm) jde přidat později: stačí nový
  řádek v `DOMOVY` (`nest-domovy.js`), přesun druhů do něj a zápis `varan: 'potok'`, `jezura: 'potok'` do `MOVED`. Text oblíbené péče
  u potoka se změnil z „Zalovit v potoce“ na „Zalovit u potoka“, ať sedí i na varana a ježuru.
- **Super vzácný vzor ježury** zatím není (`nest-kresba.js`), čeká na výběr uživatele.
- **Jméno:** česká Wikipedie druh vede jako ježura australská, seznam v oddílu 58 jako ježura krátkozobá. Ve hře je Ježura australská,
  jméno se mění jen v `SPECIES.jezura.name` v `nest.js`.
- **Oprava při tom:** osm bezobratlých (vážka, světluška, sklípkan, roháč, šnek, ruměnice, tesařík, goliáš) nemělo ve větách 4. pád
  a hra psala „sovičku“ (`ACC` v `nest-ui.js`). Doplněno.
- **Server (schéma 97):** nové řádky v `nest_admin_catalog()` a `nest_domov_of()`, `supabase/aktualizace-96-na-97.sql`. Tabulky ani data
  hráčů se nemění.

### Fakta a zdroje

| Údaj | Ve hře | Zdroje |
| --- | --- | --- |
| Užovka: výskyt | Nejvzácnější had Česka, Poohří a Podyjí, přes metr dlouhá, není jedovatá, šplhá po stromech | cs.wikipedia Užovka stromová, en.wikipedia Aesculapian snake |
| Užovka: Asklépios | Had na holi boha lékařství | en.wikipedia Aesculapian snake |
| Užovka: potrava a vejce | Hlavně myši a hraboši, kořist stiskne závity, 5 až 11 vajec, líhnutí asi po 8 týdnech | cs.wikipedia, en.wikipedia |
| Varan: velikost a potrava | Až 2 metry, hmyz, ještěrky, vejce, ptáci i mrtvá zvířata, vybírá ptačí hnízda | en.wikipedia Lace monitor, NSW National Parks |
| Varan: vejce v termitišti | 6 až 12 vajec, termiti díru zalepí, líhnutí asi po 8 měsících (6 až 9) | NSW National Parks, Museums Victoria |
| Varan: Bellova forma | Druhá přirozená podoba se širokými žlutými a tmavými pruhy | en.wikipedia Lace monitor |
| Ježura: vejce | Jedno vejce ve vaku na břiše, líhnutí asi za 10 dní, kožovitá skořápka, 13 až 17 mm | cs.wikipedia Ježura australská, en.wikipedia Short-beaked echidna |
| Ježura: jazyk a obrana | Jazyk až 18 cm, nemá zuby, mravenci a termiti, svine se nebo se zahrabe | cs.wikipedia, en.wikipedia |

Přesné rozměry vajec užovky (asi 4 cm) a varana (asi 5 cm) se ve zdrojích nenašly, v atlasu vajec je proto „asi“ a oddíl 82 je vede
mezi údaji k ověření.
