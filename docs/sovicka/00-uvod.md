# Sovička z vejce – minihra Hnízdo

**Stav (28. 11. 2026): první hratelná verze postavena** (`nest.js`, `nest-ui.js`, popis v README): 3 druhy, 5 fází po vylíhnutí, 4 potřeby, nemoci a léky, tolerance, hlídání, odměny z her s pojistkou, peříčka, Tržnice se skladem vajec a předáním, Soví les, synchronizace přes `bonus-sync.js` (část `hnizdo`). Zatím chybí: obchod mezi hráči, přebarvení peří, obory a Moudrost, upozornění, mláďata v páru, zdobení voliéry, super vzácní tvorové a sezónní vejce.

**Úpravy po zpětné vazbě hráčů (29. 11. 2026)** – rozhodnutí, která mají přednost před starším textem níže:
- **Dospělá zůstává v hnízdě**, dokud ji hráč nepošle do Sovího lesa („Poslat do Sovího lesa“ s krátkým potvrzením). Nic nepotřebuje,
  nikdy neodletí. Z lesa jde vzít zpátky („Do hnízda“ na kartičce sovy), když je hnízdo prázdné (nebo v něm sedí jiná dospělá – po potvrzení se vymění).
  Vejce do hnízda s dospělou nejde, nejdřív ji hráč pošle do lesa (žádný skrytý přesun).
- **Hnízdo samo vejce nikdy nedostane.** Prázdné hnízdo má vlastní stav („Hnízdo je prázdné“, obrys vejce s plusem): vložit vejce ze skladu
  (výběr v okně, i sovička čekající u babičky) nebo koupit v Tržnici. Řádek na Dnes: „Hnízdo je prázdné · Vložit vejce“. Výjimky = volba
  hráče: první vejce od Mudrlanta po „Postarám se“ a vejce koupené v Tržnici do prázdného hnízda.
- **Náhradní vejce po odletu / zchladnutí jde do skladu**, ne do hnízda. Plný sklad ho přijme i nad limit 5 (limit brání jen nákupu
  a vzácnému vejci z her), takže se nic neztratí; jako každé vejce ve skladu po 60 dnech vychladne v peříčka.
- **Teplo vejce není zdarma:** zahřeje ho jen **pletená dečka** (`decka`, dál i lék na vyčerpání; v Tržnici za 12). Mudrlant k prvnímu
  vejci přidá **2 dečky** (řečeno v nabídce jednou větou), **denní balíček za Kvíz dne ji s vejcem v hnízdě dá vždy** (stačí hrát jen Kvíz dne),
  Dnešní otázky v 60 % a ostatní hry v 35 % případů. Teplý kámen zůstává urychlovač. Vejce ukazuje, kolik deček je a kde je vzít
  („Dečku dostaneš za Kvíz dne“, koupě přímo z Hnízda). Péče zdarma o sovičku zůstává u pomazlení; uspání od 30. 11. potřebuje
  poprvé za den lampičku nebo polštářek (oddíl 17).
- **Navigace:** Tržnice i Soví les mají v záhlaví vedle peříček tlačítko **Hnízdo**.
- **Srdíčka při pohlazení:** lesklá SVG srdíčka s odleskem a jiskřičkami, shluk těsně nad hlavou té sovy, na kterou se klepnulo (v hnízdě
  i v lese), postupně vyskočí, stoupají s náhodným posunem a kýváním a vyblednou; „z z z“ spící sovy je u hlavy a při pohlazení zmizí.
  Při „omezit pohyb“ se jen prolnou.
- **Pestré reakce na pohlazení (29. 11. 2026, `Nest.petReaction`, `nest-ui.js` petOwl):** každá sova počítá klepnutí za sebou (po 1,5 s
  pauzy znovu od jedné) a reakce se stupňuje: 1. klepnutí srdíčka; 2.–3. radost (větší shluk srdíček, šťastné oči, zavrtění, občas
  protřepání křídel, zvídavá se rozhlédne s „?“); 4.–7. rozjařená (noty a pohupování, piruetka s hvězdičkami, „Hú!“ s načepýřením,
  protřepání křídel, tanec); od 8. klepnutí za sebou mírně otrávená (velké oči, spirála a hvězdičky kolem hlavy, „Hmpf!“ s obláčkem,
  pak na chvíli uraženě odvrátí hlavu se zavřenýma očima). Podržení prstu = mazlení (spokojeně přivře oči, vrnící srdíčka, ospalá
  i „z“), spící sova (i u babičky) jen pootevře jedno oko a zabručí („Mhm…“, „Chrr…“). Vzácně (6 %, od 2. klepnutí) překvapení: upustí
  pírko, kýchne („Hepčí!“), zatancuje. Povaha mění váhy (veselá víc tančí, zvídavá se víc rozhlíží, hravá víc točí piruetky, statečná
  se víc čepýří, mlsná občas „Mňam?“; mazlivá a klidná snesou víc klepnutí). Stejná reakce se hned neopakuje. Smutná
  či nemocná sova se jen tiše raduje (srdíčka, šťastné oči), nerozjaří se ani neotráví. Efekty jsou malé SVG
  a krátké texty u hlavy té sovy (velikost podle fáze), nejvýš 4 skupiny naráz a samy zmizí; zvuky jen přes `sound.js` (tiché „hú“,
  noty, „hmpf“, kýchnutí, zabručení). V lese se po první kartičce sovy obrazovka nepřekresluje, takže se reakce stupňují i tam.
  Při „omezit pohyb“ se nic nehýbe: oči, bubliny a efekty se jen prolnou.
- **Přechod Hnízdo ↔ Soví les (30. 11.):** dub v přechodu je zostřený výřez panoramatu lesní cesty (č. 1436–1438), takže se strom
  při prolnutí z panoramatu nemění. Scéna hnízda se do dutiny dubu klade podle změřené polohy obrázku hnízda v dubu (`NEST_IN_OAK`,
  šablonové porovnání), nezávisle na poměru stran scény na telefonu: mech a dutina obou obrázků leží na sobě (dřív dvě mechová
  hnízda nad sebou). Cílová obrazovka pod přechodem stojí (třída `hn-hold`) stejně jako její kopie a rozběhne se až po doletu,
  takže se na konci neukážou dvě sovy.
- **Větve v Sovím lese (30. 11.):** hráč si sovy rozsadí sám (okno sovy → Přestěhovat; volné větve svítí, k dispozici je i jedna prázdná
  stránka navíc, na obsazené větvi se sovy vymění). Číslo větve `pe` (0–599) a čas stěhování `peAt` jsou u sovy; při prvním stěhování
  se ostatním zapamatují jejich větve, ať se nic samo nepřeskupí. Nová sova v lese sedne na první volnou větev.
- **Vypuštění do divočiny (29. 11.):** sova z lesa jde po potvrzení vypustit natrvalo (vzpomínka „V divočině“, 15 peříček, ze vzácného
  vejce 30). **Turnaj:** 1.–3. místo dá odměnu do Hnízda (vítěz 80 % vzácné vejce, 2. místo 35 %, 3. místo 20 %, jinak peříčka).
- **Křídla (protřepání):** ke každému tělu od mláděte snímek se zvednutými křídly (`docs/OBRAZKY.md` č. 930–981). Sova se v klidu
  občas protřepe (v hnízdě náhodně po 8–17 s, v lese jako jeden z pohybů každé sovy) a protřepání je i jednou z reakcí na pohlazení:
  přikrčí se a zavrtí, křídla se dvakrát zvednou a složí (snímek a maska scény se střídají natvrdo ve stejném okamžiku, asi 0,6 s).
  Holátko křídla nemá: načepýří chmýří. Spící, smutná a nemocná sova se neprotřepává, při „omezit pohyb“ se křídla nezvedají.
- **Přechod Hnízdo ↔ Soví les** (asi 1,7 s): kamera se z dutiny oddálí (scéna hnízda se zmenší přesně do dutiny dubu podle denní doby,
  `hnizdo-strom-*`), panorama `cesta-do-lesa` přejede zleva doprava s paralaxou světlušek a přiblíží se do Sovího lesa; zpět obráceně.
  Posílaná / vracená dospělá sova jde s kamerou (poskočí a cupitá po cestě, nelétá) až na svou polici či do hnízda. Klepnutí přechod
  přeskočí, cíl je vykreslený hned pod vrstvou; při „omezit pohyb“ jen prolnutí. Jen transform a opacity, obrázky se přednačtou.
- **Vánoční hýlek a Vánoční krmítko (30. 11. 2026, oddíl 16):** Vánoční vejce vylíhne hýlka (dřív tučňáka; vejce, která už vznikla,
  zůstanou tučňákem) a jde rovnou do Vánočního krmítka, hnízda navíc jen pro Vánočního tvora. O Vánocích (1. 12.–6. 1.) v Hnízdě,
  krmítku i Sovím lese padá sníh a blikají světýlka (vrstva přes obrázky, scény se nemění; přechod do lesa beze změny).
- **Opravy po hlášení hráče (30. 11.):** ve Vánočním krmítku tvor i vejce sedí uvnitř ptačího hnízda (výřez krmítka posunutý,
  `CROPS` y 0,0956: na čáře nohou je vnitřek hnízda kousek za předním okrajem; přední okraj kryje spodek tvora vrstvou
  `krmitko-<doba>-predek.webp`, výřezem pozadí průhledným nad skutečnou horní hranou sena přední části hnízda, odečtenou z obrázku
  (`scripts/hnizdo-art.py` `front`, dřív elipsa v CSS); vejce má za okrajem schovaných asi 18–25 % výšky, světýlka a jiskřičky
  jsou posunuté s výřezem). Spící tvor po klepnutí pootevře jedno oko a druhé zůstane celé zavřené:
  pootevřené oko je vlastní vrstva jen s levým okem (`<tělo>-mrk.webp`, `scripts/hnizdo-art.py` `one_eye`, ostrý řez v mezeře mezi
  očima); dřív to bylo tělo s maskou přes půl obličeje, která u tvorů s očima blízko sebe (dráček, raptor, hýlek) zprůsvitnila druhé
  oko. Sluneční paprsky a měsíční světlo v dutině jsou k okrajům vrstvy průhledné (dřív svislá čára vlevo v dutině). Povahy, hlášky
  a texty o tvorovi jsou v jeho rodě: sovy a slepice ženský, ostatní tvorové mužský („Veselý: pořád má dobrou náladu“, `PERSONALITIES`
  `nameM`/`textM`, `isMasc`); texty o hlídání a předání jsou bez rodu.
- **Další hnízda ze stavby (30. 11. 2026, oddíl 25):** hráč staví z materiálu (větvičky, mech, vlna) hnízdo v lípě u potoka a ve skalním
  výklenku; v každém hnízdě může růst jeden tvor, takže vychovává víc tvorů naráz. Rozhodnutí „jedna aktivní sovička“ (oddíl 12) tím
  od 30. 11. platí pro každé hnízdo zvlášť.
- **Starší uložení (verze 1):** vejce, které tam dřív přidala hra, v hnízdě zůstane a dostane jednou 2 dečky (pevný klíč, dvě zařízení je
  nesečtou); dospělé v lese zůstanou v lese. **Sloučení zařízení:** kde dospělá je (hnízdo / les), rozhodne novější přesun; když by po
  sloučení byly v hnízdě dvě, zůstane ta, která péči potřebuje (vejce či mladá sovička), a dospělá jde do lesa – nikdy se nic neztratí.

Dobrovolná minihra ve stylu tamagoči: hráč dostane vejce, stará se o něj, vylíhne se sovička, roste a hráč si k ní vytvoří vztah.
Věci k péči získává hraním kvízu. Tento dokument je návrh k odsouhlasení; otevřené otázky jsou na konci.
