## 211. Žluva hajní, špaček obecný a střízlík obecný

*31. 12. 2026, schéma 145*

Uživatel chtěl tři české ptáky z plánu (oddíl 58, část 8). Jsou běžní, líhnou se z běžných vajec a podíl šance si dělí s ostatními běžnými druhy.

| Druh | Id | Vzácnost | Domov | Čím je jiný |
|---|---|---|---|---|
| Žluva hajní | `zluva` | běžná | `koruna` | zlatožlutá s černými křídly |
| Špaček obecný | `spacek` | běžný | `koruna` | kovový lesk a světlé tečky, mládě je hnědé |
| Střízlík obecný | `strizlik` | běžný | `koruna` | malá kulička s ocáskem vztyčeným nahoru |

### Ověřená fakta

- **Žluva:** 3 až 5 vajec, 30 × 21 mm, bílá s řídkými černými skvrnami, sezení 14 až 17 dní. Hnízdo visí ve vodorovné vidlici větví. Přilétá na přelomu dubna a května.
- **Špaček:** 4 až 6 vajec, 29,4 × 21,1 mm, světle modrá bez skvrn, sezení 12 až 13 dní. Hnízdí v dutinách a budkách, napodobuje jiné ptáky i stroje.
- **Střízlík:** 5 až 8 vajec, 16 × 13 mm, bílá se slabými skvrnami, sezení 14 až 16 dní. Kulovité hnízdo s vchodem z boku, váží 6 až 12 g a zpívá velmi hlasitě.
- Zdroje: česká Wikipedie ([žluva](https://cs.wikipedia.org/wiki/Žluva_hajní), [špaček](https://cs.wikipedia.org/wiki/Špaček_obecný), [střízlík](https://cs.wikipedia.org/wiki/Střízlík_obecný)) a BTO ([golden oriole](https://www.bto.org/learn/about-birds/birdfacts/golden-oriole), [starling](https://www.bto.org/learn/about-birds/birdfacts/starling), [wren](https://www.bto.org/learn/about-birds/birdfacts/wren)).

### Schéma 145

`aktualizace-144-na-145.sql` jen přidá tři druhy do seznamů (vejce, burza, dárky, karty duelu). Zároveň doplňuje, že leguán bydlí v pralese (`nest_domov_of`), bez toho by nešel nabídnout na Burze. Data hráčů nemění.

### Opravy káně, orla a leguána (oddíl 210)

Kontrola po přidání našla a opravila:

- **Vrstva křídel orla** měla useknutý ocas a posunutou hlavu. Křídla jsou nově složená z fáze 5 za celou postavu bez nového generování.
- **Masky scény** ukusovaly nohy a nechávaly krémové kousky mezi nohama a letkami (`LIGHT_OUTLINE`, `SCENE_REACH_OF`, `MEZERY`). Maska těla ve vrstvě křídel teď používá stejný práh jako samotné tělo.
- **Oči:** přesné elipsy ve všech výrazech, víčka se přebarví celá, zobáky a nohy zůstanou v přírodní barvě. Barevné vrstvy jsou přegenerované.
- **Vejce** dostala vínovou linku a stín, vejce káně už není zelené, ale křídové.
- **Doplněno, co chybělo:** nepořádek a pohybový zvuk leguána, tvary „káni“, „orla“ a „leguána“ v nápovědě, druhá oblíbená jídla (dřív stejná jako první), ověření karet v testu.
- **Texty:** překlep „Bytrý hlídač“ a hlášky, které se nevešly nebo nedávaly smysl.
