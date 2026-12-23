## 19. Barvy tvorů, barevné pamlsky a Album sbírky (30. 11. 2026)

Rozhodnutí hráče (logika `nest.js` `COLORS` a okolí, obrazovky `nest-album.js` a pár míst v `nest-ui.js`, obrázky
`scripts/hnizdo-barvy.py`, vzhled `src/input.css`, testy `tests/nest-barvy.test.js`):
- **Komu**: super vzácní tvorové (dráček, fénix, axolotl, tučňák, robot Šroubek, raptor, pterodaktyl, albatros, slepice,
  pštros, ptakopysk, hýlek, od oddílu 21 i želvička); sovy od 1. 12. 2026 jen své skutečné barevné formy a Měsíční (oddíl 27). Super vejce s pevným druhem taky.
- **Barvy** (jméno je přídavné jméno k slovu barva, takže sedí ke každému tvorovi: „Barva: Půlnoční“): běžné **Původní,
  Půlnoční, Mechová, Korálová, Levandulová, Slunečná, Mandarinková, Tyrkysová, Růžová, Čokoládová, Popelavá** (posledních šest
  přibylo 30. 11. 2026 na přání hráče, viz níž), vzácné **Rubínová, Ledová**, třpytivá **Zlatá třpytivá**; připravené vzory
  **Kostlivá** (dráček), **Duhová** (fénix), **Hvězdná** (axolotl) mají vlastní obrázky (`docs/OBRAZKY.md` oddíl 50, vygenerované
  30. 11. 2026) a padají spolu s třpytivou barvou (super vzácné, dohromady 5 %; nový vzor bez obrázků dostane `ready: false`
  a nenabízí se). Druh má 14 barev, dráček, fénix a axolotl 15. Od 22. 12. 2026 má vlastní vzor každý super vzácný tvor kromě
  bezobratlých (ti jsou od 24. 12. 2026 vzácní, vzory má jen beruška, oddíl [97](97-bezobratli-vzacni.md)): **Sopečná** (pterodaktyl, chladnoucí láva), **Polární** (tučňák, polární záře),
  **Plechová** (robot Šroubek, stará plechová hračka), **Bažantí** (raptor, peří bažanta), **Příbojová** (albatros, vlna jako
  japonský dřevořez), **Kraslicová** (slepice), **Žirafí** (pštros), **Svítivá** (ptakopysk, srst svítí v UV světle),
  **Perníková** (hýl, zdobený perník) a **Paprsčitá** (želvička, krunýř paprsčité želvy). Obrázky a prompty jsou v
  `docs/OBRAZKY.md` oddíl 93, v katalogu serveru od schématu 95. Ježura má od schématu 98 vzor **Pastelková**
  (bodliny jako barevné pastelky, oddíl 93, obrázky oddíl 100). Tihle tvorové mají teď 15 barev jako dráček.
- **Kdy a jak**: barva se **ustálí, když tvor dospěje** (`settle`, `rollColor`), uloží se do `c.col` a pak se nemění.
  Ze semínka hráče a id tvora (`rand`), takže je stejná na všech zařízeních. Šance: třpytivá 5 %, vzácná 25 %, jinak běžná
  (asi 70 %). Mezi běžnými má každá váhu 1, barva vejce přidá 4 té podobné (`EGG_PULL`, `EGG_LEAN`: modré vejce → Půlnoční,
  šedé → Popelavá, zelené → Mechová, růžové → Růžová, zlatavé → Slunečná, fialové → Levandulová, hnědé → Čokoládová, krémové →
  Původní; super vejce má `eg.c` vždy krémovou, proto se bere jeho `tone`, jak vypadá: Ledové vejce modré, Šupinaté zelené,
  kamenné Vejce s otisky šedé…) a pamlsky v běžném losu přidají `30 · d / (d + 10)` za d dní s pamlskem dané barvy (`TREAT_PULL`; roste, ale
  nevynutí: 40 dní krevetek dá Korálovou asi ve 40 % případů, bez pamlsků asi v 5 %). S 11 běžnými barvami (dřív 5) jsou tah
  vejce (dřív 2) i pamlsků (dřív 20) silnější, aby jich bylo pořád znát; vejce dá své barvě asi 23 % (ostatní běžné asi 5 %).
  Tvorům, kteří ještě nedospěli, se tím může změnit nádech, ustálené barvy zůstávají. Vzácné a třpytivé
  zůstávají hlavně náhoda: občasné pamlsky zvednou šanci nejvýš o 5 a 1 procentní bod. Pamlsek každý den barvu skoro jistě určí
  (viz Poctivé krmení níž).
  Vejce či mladý tvor od Mudrlanta může mít barvu dospělého vybranou předem (od 14. 12. 2026, oddíl [34b](34b-mudrlant.md)):
  přebije losování i pamlsky, nádech od mláděte míří k ní a album i karty ji poznají až v dospělosti.
- **Poctivé krmení jedním pamlskem** (přání hráče 23. 12. 2026: „Když hráč tvora krmí jen tou hračkou s barvou poctivě, tak by se měl
  přebarvit tak v 95 % případů, samozřejmě když přebarvit jde“; dřív to vyšlo ve 38 až 47 % případů): před běžným losem může barvu
  určit pamlsek (`treatColor`). Šance je `TREAT_SURE` 0,92 · (podíl dnů / `TREAT_FULL` 0,9)², nejvýš 0,92, a zbytek jde běžným
  losem, který tu barvu dá asi ve dvou pětinách případů. Podíl = dny s tím pamlskem ze všech dnů, kdy tvor od mláděte rostl nebo
  pamlsek dostal (aspoň z pěti dnů, `TREAT_DAYS`). Změřeno na 30 000 losech:

  | Krmení | Zvolená barva | Vzácná či třpytivá |
  |---|---|---|
  | každý den stejný pamlsek | 95 % | 3 % |
  | 9 dnů z 10 | 94 % | 4 % |
  | 4 dny z 5 | 83 % | 10 % |
  | půlka dnů | 57 % (hýlek 51 %) | 26 % |
  | čtvrtina dnů | 42 % | 34 % |
  | dva pamlsky na střídačku | 40 % a 39 % | 16 % |
  | bez pamlsků | jen náhoda | 30 % |

  - Platí pro všechny, kdo barvy mají: super vzácné, ptáky a bezobratlé s pohádkovými barvami i sovy s formami (jen pamlsky k jejich
    formě). Borůvková má dvě barvy, dá skoro jistě jednu z nich. Přednost má i před barvou po rodičích (mládě z páru).
  - Vzácnou a třpytivou barvu tím poctivé krmení skoro vyloučí: kdo ji chce, krmí tvora obyčejným jídlem nebo pamlsky střídá.
  - Nádech a text (`leanLook`) míří k barvě, kterou pamlsek určil. Barvy dospělých tvorů se nemění.
- **Verze uložení v účtu** (oprava 24. 12. 2026, verze 10): hráč krmil hýlka od mláděte každý den Řasovou kuličkou (12 z 13 dní)
  a hýlek dospěl v původní barvě, i když losování dávalo Tyrkysovou. Příčina: `merge` bral nejnižší verzi z obou stran, takže účet
  založený v listopadu zůstal navždy ve verzi 1 a převody ze starších verzí běžely po každé synchronizaci. Převod na barvy
  (verze 4) pak čerstvě dospělému tvorovi zapsal původní barvu dřív, než ji `settle` vylosoval, sově stejně převod na formy
  (verze 8). Převod na misku s vodou (verze 6) navíc po každé synchronizaci doplnil vodu z ostatní péče.
  - `merge` teď bere nejnovější verzi a starší stranu před sloučením převede (`upgradeCreatures`), účet tak verzi dožene.
  - Převod se drží dne, kdy změna přišla: původní barvu dostane jen tvor, který dospěl nejpozději 30. 11. 2026 (sova 1. 12. 2026),
    vodu jen tvor, který ještě nemá schopnosti z verze 6 (`c.skd`). Opakovaný převod tak nic nezmění.
  - Verze 10 jednou přelosuje (běžným losem `drawColor`, bez silnějších pamlsků) tvora, který dospěl později a má původní barvu. Losování je ze semínka vždy stejné, takže kdo má
    původní právem, tomu zůstane. Tvora od jiného hráče či od Mudrlanta (`c.dr`) se to netýká. Album si původní barvu nechá a přidá novou.
  - Když se barva na dvou zařízeních liší, při sloučení má přednost jiná než původní.
- **Barevné pamlsky** (`ITEMS[…].tone`, `TREAT_IDS`): Borůvková kulička (Půlnoční a Levandulová napůl), Kopřivová (Mechová),
  Krevetková (Korálová), Oříšková (drží Původní), od 30. 11. 2026 i Kukuřičná (Slunečná), Mrkvová (Mandarinková), Řasová ze
  spiruliny (Tyrkysová), Malinová (Růžová), Kaštanová (Čokoládová; od 1. 12. 2026 místo Kakaové, viz níže) a Maková (Popelavá); 8 peříček v Tržnici na vlastní kartě
  **Pamlsky** (deset velkých karet ve dvou sloupcích se vzorky barev
  a větou, co dělají), Kvíz dne a Dnešní otázky je dají s šancí 50 %, když roste super vzácný tvor, kterému ještě pomůžou. Krmí
  jako jiné jídlo (`need: 'hlad'`), takže jdou podat i přetažením na tvora jako ostatní krmení. Do barvy se den počítá jen od
  **mláděte po dospívajícího** (fáze 2–4, `TREAT_PHASES`), nejvýš **jeden pamlsek za den** (`c.tr` den → pamlsek; krmí se
  jednou denně), takže se barva nedá „vyfarmit“. Sovám a holátkům jen chutnají (okno krmení to u pamlsku napíše). Když se pamlsek
  započítá, Mudrlant řekne krátký fakt (plameňáci a karotenoidy, antokyany borůvek, chlorofyl kopřiv, juglon ořechů; karotenoidy
  kukuřice a kanárci, betakaroten mrkve a lososi, spirulina a plameňáci malí, antokyany malin a červené zelí jako indikátor,
  jedlé kaštany z kaštanovníku setého, pražené na zimních trzích, a že koňské kaštany z jírovce maďalu jsou jiný strom a jíst se
  nedají, a mák, kterého Česko pěstuje hodně).
- **Kaštanová místo Kakaové** (rozhodnutí hráče 1. 12. 2026): kakao je skutečným ptákům, psům i kočkám jedovaté (teobromin), takže
  ho hra ani pohádkovým tvorům nedává. Kaštanová kulička (`ITEMS.kastany`) má stejnou roli, cenu, tah k Čokoládové a poznámku.
  Uložení se starým id `kakao` se při načtení převedou (`RENAMED_ITEMS`, `parse`): zásoba, nákupy a spotřeba zařízení, odměny
  (`g[…].i`) i dny s pamlskem (`c.tr`) jsou pak pod `kastany`, nic se neztratí ani nezdvojí (i při sloučení se starším zařízením).
- **Nádech dospívajícího** (od 1. 12. 2026 už od mláděte, viz oddíl 26): fáze 2–4 vypadají s nádechem běžné barvy, ke které tvor
  zrovna tíhne (`leanOf`, největší váha; Původní = bez nádechu): mládě velmi slabě, odrostlé mládě slabě, dospívající výrazně. Míří-li
  tvor ke vzácné barvě, má jen její jemný nádech; třpytivou ani vzor nádech neprozradí (jen občasné tajemné zajiskření). Info o tvorovi (Víc v hnízdě, okno tvora v lese) tajemně naznačí, kam to
  směřuje („Pomalu se barví do půlnoční modři…“), mladším napoví pamlsky, dospělému ukáže barvu se vzorkem a vzácností. Okno
  dospělosti oznámí, jaká barva se ustálila.
- **Obrázky**: hotová přebarvená WebP (ne CSS filtr, kvůli kvalitě a CSP) v `icons/hnizdo/barvy/`: fáze 5 ve všech barvách, fáze 2–4
  jen nádechy běžných a vzácných barev (barví se od hlavy: nahoře plná barva, dolů odezní; síla podle fáze 0,3 / 0,55 / 1, vzácná
  barva 0,6 z toho, `TINT_PHASE`, `TINT_RARE`), vždy tělo, 5 výrazů (vč. pootevřeného oka) a křídla; holátko (fáze 1) zůstává původní.
  Od 1. 12. 2026 asi 4 200 souborů a 38 MiB (oddíl 26).
  Celkem asi 2 000 souborů, kolem 18 MB (od 30. 11. 2026 s jedenácti běžnými barvami, dřív asi 1 000 a 9 MB; stahují se jen ty,
  které hráč opravdu vidí, sada jedné barvy tvora má asi 70 kB, limit testu 20 MiB). Nové barvy dělá
  `python3 scripts/hnizdo-barvy.py --vse --colors=…` (ostatní soubory zůstanou beze změny); želvička si v každé barvě nechá tyčinku
  a záři prskavky (rozsah odstínu zelené kůže), jiskry dělá hra. Přebarvení v OKLab drží stínování
  a sytost: odstín těla se posune k cílovému (rozdíly odstínů se zachovají, jen zúžené), sytost poměrem k průměru těla, světlost
  krokem barvy. U šedých a bílých tvorů (robot, labuť, pelikán) se obarví jen neutrální plochy, černé peří (tučňák, pštros,
  albatros, tukan, papuchalk, kos) má od 20. 12. 2026 vlastní pravidlo `dark` s pevným cílem barvy (celé peří jednou čistou barvou,
  postup a kontrola v `docs/obrazky/83-prebarveni.md`). Oči, zobák, drápy, hřebínek, oheň fénixe, blány a bříška zůstávají (rozsah odstínu podle druhu; oči chrání rozdíl
  proti zavřeným očím). Maska scény je z původního obrázku (`Nest.maskArt`), tvar je stejný. Ve hře se místo druhu předává
  vzhled `druh~barva` (`Nest.lookOf`), `owlArt` a `wingArt` z něj dají správný soubor, takže tvor je ve své barvě všude:
  v hnízdě i krmítku, ve všech výrazech, při mrkání, pohlazení, protřepání, na Dnes, v lese, při přechodu i stěhování.
- **Třpyt**: třpytivá barva (a vzory) má v obrysu tvora pět jemných jiskřiček (`.hn-spark`, jen transform a opacity), při „omezit
  pohyb“ stojí jako slabé tečky.
- **Album sbírky** (Hnízdo › Víc › Album sbírky): jen to, co hráč objevil (i vypuštění, předaní a ve vzpomínkách), a počet
  objevených. Objevy se počítají i po odchodu tvora, **karty** tvorů ve vzpomínkách ale v albu nejsou (přání hráče 11. 12. 2026,
  otevřou se ve Vzpomínkách, oddíl 24). Neobjevené druhy ani barvy se neukazují a celkový počet taky ne: co se dá ještě sehnat, má být vždycky překvapení
  (přání hráče 30. 11. 2026; dřív siluety s otazníkem a X/Y). Sova se počítá od vylíhnutí, super tvor v barvě, ve které dospěl (mladý jen
  odhalí druh). Záznam `state.al` (`druh` a `druh|barva` → první den) se ukládá při `settle`, při sloučení se sjednotí (dřívější
  den) a zůstane, i když tvor zmizí. **Výměna mezi hráči** je navržená v oddílu 33 (za vypínačem): barva je vlastnost tvora
  (`c.col`), takže se dá předat s ním, a album jsou jen klíče, které výměna může přidat.
- **Starší uložení** (verze 4): super vzácný tvor, který dospěl dřív, dostane `col: 'puvodni'` (vypadá stejně jako dosud), mladší
  se zbarví v dospělosti. Nová pole (`c.tr`, `c.col`, `al`) jsou nepovinná, `parse` zahodí neznámé barvy a cizí předměty,
  sloučení bere sjednocené pamlsky a barvu z kteréhokoli zařízení. Účet ukládá Hnízdo jako dosud v `bonus-sync.js`, schéma
  databáze se nemění.
- **Tipy Mudrlanta**: Barevné pamlsky (plameňáci) a Album sbírky.
