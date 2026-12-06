# Sovička z vejce – minihra Hnízdo

**Stav (28. 11. 2026): první hratelná verze postavena** (`nest.js`, `nest-ui.js`, popis v README): 3 druhy, 5 fází po vylíhnutí, 4 potřeby, nemoci a léky, tolerance, hlídání, odměny z her s pojistkou, peříčka, Tržnice se skladem vajec a předáním, Soví les, synchronizace přes `bonus-sync.js` (část `hnizdo`). Zatím chybí: obchod mezi hráči, přebarvení peří, obory a Moudrost, upozornění, mláďata v páru, zdobení voliéry, super vzácní tvorové a sezónní vejce.

**Úpravy po zpětné vazbě hráčů (29. 11. 2026)** – rozhodnutí, která mají přednost před starším textem níže:
- **Dospělá zůstává v hnízdě**, dokud ji hráč nepošle do Sovího lesa („Poslat do Sovího lesa“ s krátkým potvrzením). Nic nepotřebuje,
  nikdy neodletí. Z lesa jde vzít zpátky („Do hnízda“ na kartičce sovy), když je hnízdo prázdné (nebo v něm sedí jiná dospělá – vymění se).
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

## 1. Zásady (proč to celé funguje a nikomu neublíží)

Hráči jsou často na spektru autismu, s OCD nebo ADHD. Tamagoči umí vytvořit úzkost a nutkání („musím se podívat“), proto:

- **Jedna krátká návštěva denně stačí na všechno** (1–2 minuty). Žádné potřeby v řádu hodin, žádné odpočty na sekundy.
- **Předvídatelná pravidla, vidět dopředu:** „Co sovička dnes potřebuje“ je odškrtávací seznam (3–4 položky). Po odškrtnutí: „Na dnes je vše hotovo, sovička je spokojená.“ Pak už není co dělat – žádné nekonečné klikání.
- **Velká tolerance a varování dopředu:** jeden či dva vynechané dny nic nezkazí; zhoršení přichází pomalu, viditelně a vždy jde vrátit. Teprve dlouhé zanedbání (viz bod 5) skončí špatně.
- **Hlídání na dovolenou:** dopředu ohlášená pauza (např. až 14 dní, 2× za rok + za odměny), během níž se nic nezhoršuje. Ochrana jako u série.
- **Žádné peníze, žádné reklamy, žádný nátlak:** vzácné věci jen hraním, ne časovými nabídkami „jen dnes“.
- **Respekt k „omezit pohyb“:** animace se zjednoduší na prolínání; zvuky jen podle nastavení.
- **Upozornění jen když hráč chce**, nejvýš jedno denně, v čas, který si zvolí, laskavým tónem bez viny („Pírko by si dalo snídani 🦉“, nikdy „Tvoje sova umírá!“).

## 2. Životní cyklus

| Fáze | Délka (při denní péči) | Co se děje |
|---|---|---|
| **Vejce** | 5–7 dní | Zahřívat (denně), otáčet. Vejce se vlní, praská; od 4. dne prosvítá barva peří. Vzácné předměty inkubaci zkrátí. |
| **Líhnutí** | okamžik | Slavnostní animace: praskání (3 fáze), vyklubání, první mrknutí. Hráč dá jméno. Odhalí se druh a barva (dokud se nevylíhne, je to překvapení – jen náznak podle vejce). |
| **Holátko** | ~5 dní | Malé, chlupaté, hodně spí, potřebuje krmení a teplo. |
| **Mládě** | ~7 dní | Učí se létat (minianimace), hraje si, začíná se projevovat povaha. |
| **Mladá sova** | ~7 dní | Dostává doplňky (čepička, šála…), učí se od hráče (viz Moudrost). |
| **Dospělá sova** | trvale | Hotová; získá titul podle povahy a oboru. Hráč se může rozhodnout ji **vypustit do Sovího lesa** (sbírka) a dostat nové vejce – nebo si ji nechat dál. |

Celkem zhruba **3–4 týdny** od vejce k dospělé sově – dost na vytvoření vztahu, dost krátké, aby to nebyla povinnost na celý život.
Dospělá sova v Sovím lese už nic nepotřebuje (žádná péče navíc), ale dá se navštívit, pohladit a ukázat přátelům. Tím vzniká sbírka (OCD: kompletace) bez rostoucí zátěže.

## 3. Potřeby (jen čtyři, srozumitelné)

| Potřeba | Ikona | Jak se uspokojí | Co když chybí |
|---|---|---|---|
| **Hlad** | 🐛 | Nakrmit (krmení podle fáze: u vejce místo toho **teplo**) | smutné oči, pomalejší růst |
| **Čistota** | 🫧 | Vykoupat / učesat peří | rozčepýřené peří (vrstva), pomalejší růst |
| **Nálada** | 🧶 | Pohrát si (hračka, mazlení – klepnutí na sovičku) | posmutnělá, méně animací |
| **Odpočinek** | 🌙 | Zhasnout lampičku (uspat) – sova je noční, spí přes den | ospalá, zívá |

- Každá potřeba je 0–100 a **klesá jen po dnech**, ne po hodinách (výpočet z časových razítek, funguje offline).
- **Zdraví** se nepočítá zvlášť: když je některá potřeba dlouho nízko, sovička onemocní **nemocí, která k té potřebě patří**,
  a pomůže jen **správný lék** (běžný předmět, nikdy vzácný – nemoc nesmí být past). Vztah nemoc ↔ příčina ↔ lék je pevný a vidět
  (předvídatelnost):

| Nemoc | Příčina (dlouho nízko) | Jak se pozná (vrstva / animace) | Lék |
|---|---|---|---|
| **Bolení bříška** | hlad | drží se za bříško, nechce jíst | bylinkový čaj / heřmánek |
| **Svědění peří** (blešky) | čistota | škrábe se, rozčepýřené peří, tečky | koupel s levandulí, hřebínek |
| **Stesk** | nálada | sedí zády, šedý obláček | hudební skříňka + mazlení |
| **Vyčerpání** | odpočinek | kruhy pod očima, klimbá | teplá deka a lampička |
| **Rýma** | vejce/holátko bez tepla (u mláďat) | kýchá, šála, rudý zobáček | čaj s medem, teplý kámen |

- Každá nemoc má 2 stupně (mírná → vážná); mírnou vyléčí lék hned, vážnou lék + 1 den klidu. Vzácný **Sovička lékárnička**
  vyléčí cokoli (za bosse / sérii). Hráč dostane lék nejpozději s denním balíčkem, když je sovička nemocná – nikdy nezůstane bez léku.
- Ukazatele jsou vidět vždy, s čísly i barvou (žádné skryté mechaniky).

## 4. Předměty a jak se získávají (napojení na kvíz)

**Základ jistě, lepší věci náhodou** – přesně jak sis přál:

| Zdroj | Co dá vždy | Šance na lepší |
|---|---|---|
| **Kvíz dne** (dohrát) | denní balíček: krmení + 1 čistota + 1 hračka (vystačí na celý den) | malá šance na vzácnější krmení |
| **Dnešní otázky** (aspoň 3 témata) | krmení navíc | pamlsek |
| Řetězovka, Tajemná otázka, Řazení dne, Skládačka dne | 1 předmět podle hry (Tajemná → lampička, Řetězovka → hračka…) | vzácný předmět |
| Bleskovka, Přežití, výzvy, turnaje, Dobývání | malé šance na drop (víc za lepší výsledek) | urychlovače růstu, doplňky |
| Boss týdne poražen | **vzácné vejce** nebo zlatý pamlsek | — |
| Série 7 / 30 / 100 dní Kvízu dne | speciální vejce | — |
| Sezóna (stupně cesty) | sezónní vejce a doplněk měsíce | — |

- **Kategorie předmětů:** krmení (semínka, brouci, „myší sušenky“, zlatý pamlsek), čistota (houbička, hřebínek, koupel s bublinkami), hračky (klubíčko, peříčko, zvonek, malý globus 🌍), spánek (lampička, polštářek, noční obloha), zdraví (lék, čaj s medem), **urychlovače** (teplý kámen pro vejce, vitamíny), **doplňky** (čepička, šála, monokl, brýle – sdílené se stylem Mudrlanta).
- **Vzácnost:** běžná / neobvyklá / vzácná / epická / legendární – barva rámečku jako jinde v aplikaci.
- **Pojistka proti hromadění i nedostatku:** běžných věcí je strop (např. 30 kusů), denní balíček za Kvíz dne vždy stačí na přežití. Kdo hraje jen Kvíz dne, sovičku v pohodě vychová – jen pomaleji. Kdo hraje víc, roste sovička rychleji a dostává hezčí věci.
- **Moudrost (nápad navíc, propojení s kvízem):** každá správná odpověď dá sovičce kapku „moudrosti“ a zapíše se, z jakého tématu. Dospělá sova pak dostane **obor** podle toho, co hráč hrál nejvíc (Zeměpisná sova s globusem, Hudební sova se sluchátky, Chemická sova se zkumavkou…) – 16 oborů = 16 různých titulů a doplňků. Každá sova je tak opravdu „hráčova“.

## 5. Tolerance a co když hráč dlouho nehraje

Návrh (čísla jsou k doladění):

| Bez péče | Vejce | Sovička |
|---|---|---|
| 1–2 dny | nic se neděje | nic se neděje, jen klesají ukazatele |
| 3–4 dny | vejce chladne (ikona), inkubace stojí | smutná, neroste |
| 5–7 dní | upozornění (jen pokud jsou zapnutá) | onemocní nemocí podle zanedbané potřeby, potřebuje správný lék |
| 8–13 dní | poslední varování | velmi slabá, sedí schoulená |
| **14+ dní** | **vejce se nevylíhne** | **konec** (viz níže) |

- Hlídání na dovolenou čas zastaví (ohlásí se dopředu).
- Po návratu po 1–13 dnech jde vše plně napravit – žádné trvalé následky.
- **Jak podat „konec“** (citlivé – je to rozhodnutí pro tebe, viz otázky):
  - **Rozhodnuto: sovička odletí** – „Pírko se cítilo osaměle a odletělo do lesa k ostatním sovám. Možná se jednou vrátí.“ Je pryč, ale nezemřelo.
  - Vzpomínka zůstane v Sovím lese (šedivý obrázek „Odletěla / Vzpomínka“), hráč dostane nové běžné vejce do skladu (od 29. 11.; dřív hned do hnízda), ne trest.
- Vejce, které se nevylíhne: „Vejce zchladlo“ – bez dramatu.

## 6. Vejce, druhy a barvy (sbírka)

- **Vejce:** 4 tvary (běžné, kropenaté, pruhované, třpytivé) × mnoho barev a vzorů → stovky kombinací **ze 4–6 obrázků** (barvy a vzory dopočítá skript, jako dnes barvy talárů v `scripts/owl-robes.py`).
- **Vejce napovídá, co se vylíhne:** barva vejce = barevná skupina peří, vzor = vzácnost. Druh je překvapení.
- **Druhy sov** (skutečné, s krátkým naučným popisem – propojení s Biologií): sýček, puštík, kalous ušatý, sova pálená, výr velký, sovice sněžná, kulíšek, výreček, sovice krahujová… Každý druh má **svou siluetu ve všech fázích** (to je hlavní objem obrázků).
- **Barvy peří:** u každého druhu několik zbarvení (přirozené, světlé, tmavé, + vzácná: zlatá, stříbrná, duhová, noční s hvězdičkami) – opět dopočítané skriptem z jedné kresby.
- **Super vzácná vejce (např. 1 : 200, nebo za velké úspěchy):** jiný tvor – **dráček, fénix, gryf, axolotl, malý jednorožec?** (navazují na Mytologii a na existující avatary drak/axolot). Mají vlastní, ale stejně jednoduchou péči.
- **Sezónní a sváteční vejce:** vánoční, velikonoční, halloweenské, sezóny měsíce – jen v daném období.
- **Soví les (sbírka):** mřížka druhů × barev s „?“ u neobjevených, počty X / Y, procenta – kompletace.

## 7. Obrazovka a ovládání

- **Kde:** malé „hnízdo“ na záložce Dnes (jedna řádka: sovička, nálada, „Co dnes potřebuje 2/4“) + plná obrazovka **Hnízdo**. Nová záložka v liště by byla zbytečně dominantní pro dobrovolnou hru (rozhodnutí v otázkách).
- **Hnízdo (jedna obrazovka bez posouvání, 360×640):**
  - nahoře jméno, fáze, ukazatel růstu k další fázi (procenta + „ještě asi 3 dny“),
  - uprostřed velká sovička na větvi / v hnízdě (pozadí se mění podle denní doby v Česku: den = spí, večer = vzhůru),
  - čtyři ukazatele potřeb,
  - dole lišta akcí (Nakrmit, Vykoupat, Pohrát, Uspat) → otevře zásobu předmětů dané potřeby, přetáhnout nebo klepnout,
  - „Co dnes potřebuje“ s fajfkami.
- **Interakce:** klepnutí = pohlazení (srdíčka, sovička přivře oči), zatřesení = zamotá se (spirálky v očích), dlouhé podržení = zívne / usne.
- **Upozornění (jen v Hnízdě zapnutá):** výběr času (ráno / večer), jen jedno denně a jen když je opravdu co dělat.

## 8. Animace (jak dosáhnout „krásně animované“)

Ověřený postup z výrazů Mudrlanta: **obrázek těla + průhledné vrstvy + pohyb v CSS**.

- **Tělo** každé fáze a druhu: 1 obrázek (bez očí/zobáčku jako zvláštní vrstvy).
- **Výrazové vrstvy očí:** normální, mrknutí, šťastné (^^), smutné, ospalé, spící (zavřené), hladové (velké prosebné), nemocné, překvapené, srdíčka. Mrkání = střídání vrstev v náhodných intervalech.
- **Pohyb kódem:** dýchání (jemné zvětšení), poskakování radostí, kývání hlavou, natočení hlavy (sovy točí hlavou!), mávání křídly (2 vrstvy křídel), třesení vejce, praskání (3 vrstvy prasklin), let (mládě).
- **Efekty:** srdíčka, Z-z-z, bublinky, drobky, jiskry líhnutí, padající peříčka.
- **Barvy peří dopočítá skript** z jedné kresby (stejně jako talár), takže nové zbarvení nepotřebuje nový obrázek.
- Při „omezit pohyb“: jen prolínání výrazů, bez skákání.

## 9. Odhad obrázků (ochota až ~100 obrázků)

| Co | Kusů | Poznámka |
|---|---|---|
| Vejce – tvary | 4–6 | barvy/vzory skriptem |
| Praskliny, vyklubání | 4 | vrstvy přes vejce |
| Sovy: 6 druhů × 4 fáze (holátko, mládě, mladá, dospělá) | 24 | základ hry; druhy lze přidávat postupně |
| Výrazové vrstvy očí: 4 fáze × ~8 výrazů | ~32 | lze sdílet mezi podobnými druhy |
| Křídla (mávání) | 4–8 | podle fáze |
| Vzácní tvorové: 4 × 3 fáze | 12 | dráček, fénix, gryf, axolotl |
| Předměty (krmení, hračky, péče, léky, doplňky) | ~32 | ikony ve stylu aplikace |
| Vrstvy nemocí (5 nemocí × 2 stupně, sdílené mezi fázemi) | ~10 | |
| Pozadí hnízda (den, večer, noc, zima) | 4 | |
| Soví les, ikona minihry, karta na Dnes | 3 | |
| **Celkem** | **~125–135** | první fáze (MVP) jen ~25 |

## 10. Technika (stručně)

- **Logika bez DOMu** v novém modulu (`nest.js`), stav v zařízení (`mudrlant.hnizdo`) + **synchronizace do účtu** přes `bonus-sync.js` (výměna telefonu nesmí sovičku zabít).
- **Čas počítaný z razítek** (žádný běžící časovač): stav = f(poslední péče, dny v Praze, hlídání). Ochrana proti posunutí hodin v telefonu: serverový čas při synchronizaci.
- **Upozornění:** server potřebuje vědět „kdy bude sovička potřebovat péči“ (jedno pole v účtu) → stávající push (`push.yml`, `send-push.mjs`) pošle zprávu. Nový blok schématu.
- **Náhoda dropů ze semínka** (hráč + den + hra) – stejné chování na všech zařízeních, nedá se „přehazovat“.
- **Strop běžných předmětů**, denní balíček z Kvízu dne vždy.
- Mudrlantův tip, README, testy (unit logiky času a tolerance, e2e obrazovky na 360×640 / 390×780, světlý / tmavý).

## 11. Postup po fázích

1. **MVP:** 1 tvar vejce, 1 druh (sýček), 4 fáze, 4 potřeby, předměty z Kvízu dne a Dnešních otázek, Hnízdo a řádek na Dnes, tolerance, synchronizace. (~25 obrázků)
2. **Sbírka:** barvy vejcí a peří (skript), 6 druhů, Soví les, vzácnosti, dropy ze všech her, doplňky.
3. **Upozornění a hlídání na dovolenou** (schéma), Moudrost a obory dospělých sov.
4. **Vzácní tvorové, sezónní a sváteční vejce.**
5. **Sociální:** sovička v profilu, návštěva sov přátel, darování pamlsku příteli (opatrně, bez tlaku).

## 12. Otevřené otázky

Rozhodnuto (27.–28. 11. 2026): konec = **odlet do lesa**; umístění = **řádek na Dnes + obrazovka Hnízdo**; **jedna aktivní sovička**;
nemoci **ano, různé typy s různými léky** (tabulka v bodu 3).

Zbývá:
- Délka cyklu (3–4 týdny) a tolerance (14 dní) – sedí?
- Jméno sovičky: jen v zařízení, nebo i vidět přátelům (pak filtr slov)?

## 13. Odpovědi z dotazníku (28. 11. 2026)

**Kolo 1 – čas**
- Cyklus od vejce k dospělé sově **2–3 měsíce**; hráč ji ale nemusí vypustit, může se o ni starat dál, i když už to zvládne sama.
- Tolerance **14 dní**; hlídání na dovolenou **2× ročně + za odměny**; potřeby klesají **jednou denně**.

**Kolo 2 – dospělá sova**
- Dospělá sova, o kterou se hráč dál stará: **nosí dárky, dál roste v moudrosti, pomáhá ve hře, může mít mláďata / hnízdo**.
- Hráč ji může mít ve **velké voliéře (Sovím lese)** a mezitím vychovávat další sovu, k té dospělé se jen vracet.
- Dospělá potřebuje **méně péče a nikdy neodletí**.
- Dospělá se ~~přesune do voliéry sama~~ – změněno 29. 11.: zůstane v hnízdě, dokud ji hráč nepošle do Sovího lesa (jedno mládě + libovolně dospělých).
- **Víc fází:** vejce 1 týden, holátko 1 týden, mládě 2 týdny, mladá sova 3 týdny, dospívající 3 týdny, dospělá (6 fází).

**Kolo 3 – předměty**
- Kvíz dne dává **většinou jen krmení**; ostatní věci z dalších her nebo z „singl“ hraní (trénink, režimy), ale **celkem rychle**.
- Jisté základní věci také: **Dnešní otázky, Řetězovka a Tajemná otázka, Minihry dne**.
- Lepší věci: **zhruba 1× týdně**, pojistka až **po 20 dnech**; je potřeba přesně určit, co jsou „lepší věci“.
- **Obchod za peříčka** (měna z péče a dárků): základní věci a léky, vzácná vejce ne.

**Kolo 4 – vzácné věci, druhy, mláďata, pomoc**
- Lepší věci = **urychlovače růstu, vybavení hnízda a voliéry, vzácná vejce a pomocníci** (hlídací babička sova, lékárnička). Doplňky/oblečení na sově zatím nevybrány.
- **Vejce napovídá barvu, druh je překvapení.**
- Mláďata: **dvě dospělé sovy v páru, vejce dědí barvy po obou** (jednou za čas).
- Pomoc ve hře: **nápověda ve svém oboru** (jednou denně odebere jednu špatnou možnost v otázce jejího tématu; ne v Kvízu dne a soutěžích).

**Kolo 5 – vzhled a přátelé**
- Styl **jako Mudrlant** (stejný kreslený styl a obrysy jako Mudrlant a bossové).
- Super vzácné tvory: **dráček, fénix, axolotl, tučňák, robot Šroubek, raptor, albatros, pterodaktyl, slepice, pštros, ptakopysk** (vejcorodí / ptáci a pravěcí tvorové – hezky sedí k vejci).
- Zvuky **jemné, podle nastavení**.
- Přátelé: **sovička v profilu** (jméno přes filtr slov), **návštěva voliéry přítele**, **dárek příteli** (jednou týdně, bez povinnosti oplatit).

**Kolo 6 – začátek, upozornění, druhy, název**
- První vejce **svěří Mudrlant** po pár dnech hraní („Našel jsem v lese vejce… postaráš se o něj?“; Teď ne = nabídne znovu za týden, nejvýš 3×).
- Upozornění **jen při problému** (nemoc, hrozí odlet) – žádná denní připomínka.
- **Hodně barev a hodně druhů**; hráč si druh nevolí a neví, co se vylíhne. Navíc:
  - **Tržnice** – konkrétní vejce za peříčka, ale **dost drahá**.
  - **Skladování vajec** (omezenou dobu), aby si hráč mohl vybrat jiné, když nechce to, co se mu nabízí.
  - **Prodej** vejce nebo i mláděte (za peříčka).
- Název minihry: **Hnízdo** (voliéra = Soví les).

**Kolo 7 – sklad, předání, tržnice, povaha**
- Sklad: **5 vajec na 60 dní** (nevyužité vejce pak vychladne a změní se v peříčka).
- Předání: **„Předat do dobrých rukou“** za peříčka (vejce a mláďata, s potvrzením, vzpomínka zůstane). **Dospělé sovy si hráči mohou mezi sebou vyměňovat a prodávat (obchod mezi hráči)** – vyžaduje server, ochranu proti zneužití (potvrzení obou stran, limity), jen přátelé?
- Tržnice: **běžné vejce ~2 týdny peří, vzácné ~2 měsíce**, super vzácní tvorové v tržnici nikdy.
- Povaha: **ano (≈8 povah), ale projeví se až od určitého věku** (např. od fáze mládě/mladá sova; do té doby „???“).

**Kolo 8 – obchod, voliéra, rozsah**
- Obchod s dospělými sovami **komukoli přes tržiště** (veřejné nabídky za peříčka) – nutná pravidla proti zneužití (viz bezpečnost níže).
- Voliéra (Soví les): **sovy žijí a pohybují se**, **dá se zdobit**, **poznávací kartička druhu**, **párování a hnízda**.
- První verze: **střední** – 3 druhy, všech 6 fází, všechny nemoci, peříčka a obchod (~60 obrázků).
- Stavět se začne **až po dodání obrázků**; předtím ještě dotazník na vzhled a pak prompty.

Bezpečnost tržiště (návrh): nabídky jen přihlášených hráčů, cena v mezích (min/max podle vzácnosti), nejvýš 3 aktivní nabídky,
převod atomicky na serveru (sova a peříčka najednou), žádné zprávy/chat mezi hráči (jen nabídka a koupě), sova po koupi
48 h nejde znovu prodat, možnost nahlásit nevhodné jméno.

**Kolo 9 – vzhled**
- Styl jako Mudrlant, ale **mládě má větší hlavu, velké lesklé oči a nadýchané peří**; s věkem se proporce blíží dospělé sově.
- **Bez oblečení, jen peří**; dospělé sově obor přidá jeden symbol (globus, sluchátka…).
- Prostředí: **dutina stromu / hnízdo na větvi** (mech, lampička), pozadí podle denní doby a ročního období.
- Vejce se liší **barvou a vzorem, tvarem a velikostí, efekty vzácnosti (třpyt, záře, duha) a tematicky** (kovové – robot, ohnivé – fénix, kamenné s otisky – pravěcí tvorové, ledové – tučňák).

**Kolo 10 – vzhled, výrazy, technika, animace**
- Druhy první verze: **sýček, puštík, sova pálená**.
- Výrazy (vrstvy očí): **základ** (normální, mrknutí, šťastné, spící), **potřeby** (hladové, ospalé, smutné, rozcuchané), **nemoci**, **reakce** (překvapení, srdíčka, spirálky, mlsné).
- Technika **jako u výrazů Mudrlanta**: základní kresba těla vždy ve stejné pozici a velikosti, výrazy jako stejný obrázek s jinýma očima (skript vyřízne vrstvu), barvy peří přebarví skript.
- Animace: **líhnutí**, **péče** (jí, koupe se, hraje si, usíná), **dech, mrkání, otočení hlavy**.
- **Létání** se líbí, ale je otázka, zda bude vypadat opravdu dobře: návrh – nejdřív jen krátký „poskok s mávnutím“ (2 vrstvy křídel) a přelet ve voliéře jako plynulý oblouk; skutečné létání až po ukázce (GIF) a schválení.

## 14. Vzhled obrazovek: les kolem scény (29. 11. 2026)

Hráč chtěl, aby lišta potřeb, texty a panely ladily s malovanou scénou. Rozhodnutí (`src/input.css`, třídy `.hn-*`; obrázky `docs/OBRAZKY.md` č. 982–986):
- **Dva materiály:** ve světlém režimu **pergamen** s písmem barvy kůry (#3a2716, vedlejší #6b4f35), v tmavém **tmavé dřevo** s krémovým písmem (#f6e9d0, vedlejší #cdb593). Podklad obrazovky je o stupeň tmavší než panely. Textury jsou malé bezešvé dlaždice vždy pod průsvitným přechodem, takže písmo má stálý kontrast (všude WCAG AA, hlavní písmo nad 10 : 1).
- **Potřeby:** ukazatel je drážka s výplní podle stavu – mech (dost, s texturou mechu), med, jantar, šípek (málo). Hotová potřeba je mechová dlaždice s pečetí (zelené kolečko s fajfkou) a „hotovo“; široká dlaždice vejce má navíc dubový lístek v rohu. Nadpis „Co dnes potřebuje“ v barvě kůry s dubovou větvičkou, počet v medovém štítku (hotovo: mechovém).
- **Scéna jako obraz v rámu:** tenká tmavá linka a světlá paspartu (v tmavém režimu dřevěný rám), vše stínem, ne okrajem, aby vrstvy scény seděly na pixel. Tlačítka na scéně (Soví les, Víc, Hnízdo, stránky voliéry) jsou **dřevěné cedulky** s jantarovými ikonami. Voliéra užší (nebo nižší) než místo pro ni má kolem sebe týž les dokreslený do stran, nahoru i dolů (od 30. 11., viz níže; dřív rozmazaný týž les).
- **Hlavní tlačítko zůstává v barvě tématu** (vínová, lesní zelená…), ať Hnízdo patří do aplikace; měkká tlačítka, čipy a záložky Tržnice jsou papírové (dřevěné). Varování mají vlastní tón: chybí dečka = med, nemoc = šípek, lék v Tržnici = šípkový rámeček, vzácné vejce a věc = zlatý.
- **Rozměry se nemění** (stejné výšky, rámečky jsou stíny), obrazovky se dál vejdou bez posouvání na 360×640 i 390×780. Nic se nehýbe navíc; jen stisk cedulky má krátký přechod, při „omezit pohyb“ bez něj.
- **Okolí voliéry v Sovím lese (30. 11. 2026):** hráč: „V Sovím lese chybí okraje obrázku… asi by to mělo jít dogenerovat, ne?“
  Voliéra zůstává přesně, jak byla (poměr 9 : 14, výřez obrázku 9 : 16, sovy na policích, `fitForest` i přechod z Hnízda), jen
  pod ní a kolem ní je týž les dokreslený generátorem do stran, nahoru i dolů (`sovi-les-siroky`, `-den`, `-noc`, `docs/OBRAZKY.md`
  oddíl 49), podle denní doby jako voliéra. Dokreslený obrázek obsahuje původní obrázek pixel po pixelu a `fitForest` ho usadí tak,
  že jeho původní obrázek leží přesně pod obrázkem voliéry, takže les plynule pokračuje bez švu a bez stínu kolem voliéry; plocha
  je tak vyplněná od kraje ke kraji ostrou malbou (pokryje plochu asi do 1,25 : 1 na šířku a do 1 : 2 na výšku, dál, např. na
  telefonu na šířku, se kraje rozplynou do rozmazaného lesa, který zůstal pod ním a ukáže se i chvíli, než se obrázek načte).
  Přechod Hnízdo ↔ Soví les se nemění, jen cílová obrazovka má na konci vyplněné okraje. Obrázek se přednačte už v Hnízdě.
  Prostředek pod voliérou je ve WebP jednolitá plocha (zakryje ho voliéra), tři obrázky mají dohromady asi 0,5 MB.
- **Obrys vajec ve scéně:** kreslený obrys vajec a skořápek je asi dvakrát silnější než u sov a na světlé skořápce působil jako tmavě vínový lem; maska scény ho ztenčí na tloušťku jako u sov (`scripts/hnizdo-art.py`, `EGG_RIM`). Samolepky mimo scénu (Tržnice, sklad) zůstávají beze změny.

## 15. Super vzácní tvorové (30. 11. 2026)

Návrh z oddílu 6 („jiný tvor“) postavený (`nest.js` `SPECIES` s `tier: 'super'`, `SUPER_EGGS`, obrázky `docs/OBRAZKY.md` oddíl 46). Rozhodnutí:
- **Jedenáct tvorů**, každý z vlastního vejce, které ho **vylíhne vždy** (druh je daný už ve vejci, `c.sp`): dráček (Šupinaté vejce), fénix (Ohnivé),
  axolotl mexický (Vodní), tučňák císařský (Ledové), robot Šroubek (Kovové), velociraptor (Vejce s otisky), pterodaktyl (Zkamenělé),
  albatros stěhovavý (Nebeské), slepice domácí (Zlaté), pštros dvouprstý (Obří), ptakopysk podivný (Říční). Gryf a jednorožec ne
  (bez naučného faktu by do Mudrlanta nepasovali). Každý má krátký pravdivý fakt pro děti; pohádkoví (dráček, fénix, robot) ho mají
  napsaný jako pohádkový či vymyšlený („skuteční draci nikdy nežili…“, robot: slovo vymyslel Josef Čapek pro R.U.R.).
- **Stejná péče jako sovička** (čtyři potřeby, nemoci, tolerance, růst 7/14/21/21 dní, jen Vánoční hýlek rychleji, oddíl 17; Soví les, dárky, vypuštění, vzpomínky). Fáze
  se u tvorů jmenují Mláďátko, Mládě, Odrostlé mládě, Dospívající, Dospělý (slepice Dospělá); texty mají rod podle tvora (`SPECIES.g`).
  Tvorové bez křídel (axolotl, robot, raptor, ptakopysk) nemají snímek křídel a protřepou se kódem jako holátko.
- **Zdroje (deterministicky ze semínka hráče, stejné na všech zařízeních, každé pod vlastním klíčem odměny):**
  - vzácné vejce z her (jedna z „lepších věcí“, které padají zhruba jednou za 2–3 týdny) je v **1 ze 6** případů super vzácné,
  - **Kvíz dne: šance 1 : 200** každý den (asi jednou za půl roku hraní),
  - **série Kvízu dne 100 a 365 dní:** jisté super vzácné vejce (jednou za život, kdo už má delší sérii, dostane je při nejbližším Kvízu dne),
  - **turnaj:** vejce za umístění je super vzácné u vítěze ve 25 %, u 2. místa v 15 %, u 3. místa v 10 % případů,
  - **nikdy v Tržnici** (nabídka zná jen běžná a vzácná vejce).
  Vybírá se tvor, kterého hráč ještě nemá (ani ve vzpomínkách), aby šla sbírka dokončit; když má všechny, kterýkoli celoroční.
- **Sváteční vejce** jen v období svátku a jen přes Kvíz dne, **nejvýš jedno za sezónu**: Vánoce 1. 12.–6. 1. (Vánoční vejce → tučňák, od Vánoc 2026 hýlek, oddíl 16),
  Halloween 20. 10.–2. 11. (Halloweenské → dráček), Velikonoce od soboty dva týdny před Velikonoční nedělí do Velikonočního pondělí
  (Velikonoční → slepice; datum Velikonoc se počítá, `easter`). Každý Kvíz dne v období má šanci 25 %, nejpozději 7. dohraný Kvíz dne
  v období ho dá jistě (kdo hraje, dostane ho; kdo nehraje, nepřijde o nic jiného).
- **Super vzácné vejce nikdy nevychladne:** ve skladu nemá 60denní lhůtu a sklad ho přijme i nad limit 5; v hnízdě bez péče nezchladne,
  Mudrlant ho po 14 dnech uklidí do skladu (teplo, které už mělo, mu zůstane). Vylíhnutý tvor se ale chová jako sovička (může odletět).
- **Hodnota:** předání do dobrých rukou 150 peříček za vejce (vylíhnutý +100 proti běžné sově), vypuštění 60 peříček.
- **Ve hře:** super vejce má vlastní obrázek (nepřebarvuje se), v hnízdě zlatou záři a jiskry, krátký popis vejce (od 30. 11. bez hádání tvora, žádné spoilery) a v nadpisu své
  jméno; líhne se z vlastních skořápek. Zisk oslaví karta s obrázkem vejce (série, štěstí, svátek, turnaj), ve skladu má řádek
  „Nikdy nevychladne“ (fialový lem). Vývojářský režim umí libovolné super vejce i tvora.
- **Obrázky:** 5 fází × 4 výrazy + křídla jako u sov. Výrazy jsou nově **vrstvy jen s očima** pro všechny druhy (i sovy), aby se
  `icons/hnizdo` vešlo pod 18 MB; hra je vždy klade přes tělo, takže vypadají stejně.

## 16. Vánoční hýlek a Vánoční krmítko (30. 11. 2026)

- **Ptačí hnízdo v krmítku (30. 11.):** hýlek ani vejce nestojí na holém prkénku, ale sedí v ptačím hnízdě z větviček, trávy a mechu
  (pozadí č. 1433–1435, výřez krmítka posunutý tak, aby hnízdo bylo uprostřed). Přední okraj hnízda je jako u mechu v dutině výřez
  z pozadí přes tvora (`krmitkoFrontHtml`, vrstva `krmitko-<doba>-predek.webp` s hranou přesně po horní hraně sena), takže hýlek v hnízdě opravdu sedí (za předním okrajem, ne před ním). Světýlka na krmítku jsou posunutá s výřezem.

Rozhodnutí z dotazníku (obrázky `docs/OBRAZKY.md` oddíl 48, logika `nest.js`, obrazovka `nest-ui.js`):
- **Tvor: Hýlek** (hýl obecný, *Pyrrhula pyrrhula*), skutečný pták, který se opravdu líhne z vejce (hvězda, perníček ani sob ne).
  Kresba je sameček: červené bříško a tváře, černá čepička, modrošedá záda, černá křídla se světlou páskou, bílý kostřec, krátký
  silný černý zobák. Mláďata jsou šedohnědá bez čepičky a bez červené (jako skutečná mladá hýlata), červená a čepička přibývají
  v dospívání. Fakt: *V zimě k nám hýli přilétají ze severu a rádi chodí ke krmítkům. Sameček má červené bříško, samička
  šedorůžové. Hnízdí v hustých smrcích a jejich vejce jsou světle modrozelená s tmavými tečkami.* `SPECIES.hyl`: `tier: 'super'`
  (stejná péče, ceny, vypuštění 60 peříček a pravidla jako ostatní super vzácní tvorové), navíc `season: 'vanoce'` (vlastní vejce
  má jen sváteční, celoroční super vejce ho nikdy nevylosují) a `home: 'krmitko'` (bydlí ve Vánočním krmítku). Rod mužský (`g: 'm'`),
  fáze Mláďátko, Mládě, Odrostlé mládě, Dospívající, Dospělý, křídla má.
- **Vejce:** Vánoční vejce (`SUPER_EGGS.vanocni`) je nově **světle modrozelené s tmavými tečkami jako u hýla, se zlatou stužkou**
  a vylíhne hýlka. Doručení se nemění: jen o Vánocích přes Kvíz dne, šance 25 % každý Kvíz dne, nejpozději 7. Kvíz dne v období,
  nejvýš jedno za sezónu. Druh je ve vejci uložený od jeho vzniku (`c.sp`), takže vejce, která vznikla dřív s tučňákem, se líhnou
  dál jako tučňák v hnízdě (popis `eggHint` je jen o vejci); uložení hráčů se nemění.
- **Vánoční krmítko = hnízdo navíc** (`c.w === 'krmitko'`, nejvýš jeden tvor, `krmitkoId`): ozdobené zimní krmítko (dřevěná
  stříška se sněhem, jablko, semínka, smrkové větvičky, zvoneček, mašle a jeřabiny – tradice dát ptáčkům na Štědrý den něco
  dobrého). Bydlí v něm jen Vánoční tvor a ten jen tam (sova do krmítka nesmí, hýlek do hnízda taky ne; poškozený stav po sloučení
  oprava odsune jako v hnízdě). Péče, potřeby, nemoci a léky, urychlovače, líhnutí, růst, tolerance (nemoc po 5 dnech, odlet po 14,
  super vejce se uklidí do skladu), hlídání babičkou sovou, dospělost i předání do dobrých rukou platí v krmítku stejně jako
  v hnízdě (`care`, `cure`, `boost`, `hatch` mají parametr `place`). Denní balíček za Kvíz dne dá dečku za každé vejce (v hnízdě
  i v krmítku) a lék každému nemocnému tvorovi.
- **Kam jde nové Vánoční vejce** (`deliverEgg`): rovnou do krmítka a s ním **2 dečky** (pevný klíč odměny svátku, dvě zařízení je
  nesečtou). Bydlí-li v krmítku **dospělý** hýlek, přestěhuje se do Sovího lesa a vejce zaujme jeho místo. Je-li v krmítku **vejce
  nebo mládě**, o které se hráč stará, zůstane a nové vejce počká ve **skladu** (nikdy nevychladne). Oslava to řekne jednou větou.
- **Pohyb:** dospělý hýlek jde z krmítka do Sovího lesa („Poslat do Sovího lesa“) a zpátky tlačítkem **Do krmítka** na kartičce
  v lese (krmítko prázdné, nebo v něm dospělý – vymění se). Vejce ze skladu (i čekající mládě) jde do krmítka („Do krmítka“ ve
  skladu, výběr v prázdném krmítku); s dospělým v krmítku nejdřív do lesa, jako u hnízda. Krmítko je vidět (cedulka v Hnízdě,
  přejetí prstem, tečky, řádek na Dnes) jen tehdy, když v něm je tvor nebo vejce (od 1. 12. 2026); hýlek v lese se vrací tlačítkem
  Do krmítka v lese, Vánoční vejce ze skladu tlačítkem Do krmítka ve skladu.
- **Obrazovka Vánoční krmítko:** stejná jako Hnízdo (záhlaví, scéna s tvorem, potřeby, panely, Víc, Soví les), pozadí krmítka podle
  denní doby (soumrak a noc jsou úpravy denního obrázku). Hýlek je malý ptáček, jeho box má 85 % velikosti sovy. **Cedulka vpravo
  nahoře na scéně**: v Hnízdě „Krmítko“ (s obrázkem hýlka, zlatá tečka, když tam dnes něco čeká), v krmítku „Hnízdo“. Přepnutí je
  **posun obrazovky do strany** (krmítko je vpravo od hnízda, 1,4 s, jen transform, klepnutí přeskočí, při „omezit pohyb“ hned);
  stejně krmítko ↔ Soví les. Přechod Hnízdo ↔ Soví les (kamera přes dub a lesní cestu) zůstal beze změny.
- **Řádek na Dnes** ukáže oba (obrázek sovičky a v rohu hýlka) a společný seznam péče („Co dnes potřebuje 2/8 · hnízdo i krmítko“);
  vede tam, kde dnes něco čeká (jen krmítko, nebo prázdné hnízdo → do krmítka).
- **Vánoční ozdoby 1. 12.–6. 1.** (pražský den, `isChristmas`): v Hnízdě, ve Vánočním krmítku a v Sovím lese **padá sníh** a na větvích
  **blikají řetězy světýlek** (girlanda kolem dutiny dubu, po sloupcích a prkénku krmítka, pod policemi v lese). Jen vrstva přes
  obrázek (souřadnice v obrázku pozadí, drát je SVG, žárovky a vločky jsou tečky), obrázky scén zůstávají stejné; animuje se jen
  transform a opacity, při „omezit pohyb“ vločky stojí a světýlka svítí bez blikání. Při přechodu do lesa ozdoby zůstanou jen
  v kopii výchozí obrazovky (vrstvy kamery je vynechají jako ostatní živé prostředí). Vývojář je umí zapnout i mimo Vánoce.
- **Synchronizace:** nové místo `krmitko` projde čištěním (`parse`) i sloučením (`merge`, `resolveNest` hlídá jednoho tvora
  v krmítku); kdyby ho starší verze aplikace uložila jako vejce ve skladu bez druhu, sloučení vrátí krmítko i hýlka (stejný čas
  přesunu). Nic se neztratí ani nezdvojí.
- **Tip Mudrlanta** „Vánoční krmítko“ jen o Vánocích a jen hráčům s Hnízdem.

## 17. Lék přetažením, stránky lesa, rychlejší hýlek, hraní a uspání znovu, Zásoba na scéně (30. 11. 2026)

Přání hráče (logika `nest.js`, obrazovky `nest-ui.js`, vzhled `src/input.css`, testy `tests/nest.test.js` a `tests/e2e-nest.test.js`):
- **Lék přetažením na tvora** (`cureDrag`): v liště nemoci jsou léky, které hráč má a které pomůžou (lék na tu nemoc a lékárnička),
  jako „úchyty“ s počtem kusů (měkké světlo, přerušovaný lem, jemně se pohupují). Lék jde chytit prstem i myší (Pointer Events,
  `touch-action: none`) a táhnout: kopie se zvedne (zvětší a nakloní, stín), jde za prstem kousek nad ním (prst ji nezakrývá),
  kolem tvora svítí záře. Nad tvorem (obrázek tvora a kousek okolo, ať se trefí i malé dítě) sova zvedne hlavu s velkýma očima,
  vejce se nadme, záře zesílí. Puštěný lék vletí obloukem do tvora a přijde úleva: záře se rozplyne, vyskočí srdíčka, sova
  šťastně přivře oči, vydechne obláček a řekne „Uf, díky!“ (k tomu dosavadní reakce na lék, zelené jiskry a úleva těla). Mimo tvora
  se lék s pružným překmitem vrátí do lišty. Klepnutí na lék (bez tažení) ho podá jako dřív, tlačítko **Podat lék** zůstává
  (přístupná cesta; bez léku nabídne koupi). Platí v Hnízdě i ve Vánočním krmítku. Jen transform a opacity; při „omezit pohyb“
  lék nelétá (jen se prolne) a reakce se prolnou na místě. Klepnutí, které prohlížeč pošle po přetažení, se nepočítá.
- **Stránky Sovího lesa** (`turnPage`, od 30. 11. večer podle přání hráče): posune se **celý obraz voliéry** jako pohled k vedlejším
  stromům – pozadí, dokreslené okolí, lucerny, ozdoby, větve i sovy (při stěhování i volné kroužky) odjedou jako jeden celek
  o šířku plochy do strany a nová stránka (týž les) přijede z druhé (540 ms, měkký rozjezd i dojezd). Obrazovka se vykreslí jednou,
  předchozí stránka je jen kopie obrazu (bez odkazů), která po posunu zmizí; ovládání a tlačítko Hnízdo stojí. Kartička vybrané sovy při přepnutí zůstane, ať se voliéra nezmenší ani neposkočí.
  Další klepnutí předchozí posun hned dokončí; při „omezit pohyb“ se stránka vymění hned. Přechod Hnízdo ↔ Soví les se nemění.
- **Vánoční hýlek roste rychleji** (`SPECIES.hyl.grow`, `growOf`): vejce se vylíhne po **3 dnech** tepla, pak fáze po **4, 5, 5
  a 5 dnech** péče (prahy 0/3/7/12/17/22), dospělý za 22 dní. Vánoční vejce přichází od 1. 12., takže kdo začne hned, má hýlka
  dospělého ještě před Štědrým dnem, nejpozději do konce Vánoc (6. 1.). Ostatní druhy beze změny (`GROW`). Prahy podle druhu
  používá všechno: fáze, velikost, „líhnutí za X dní“, „ještě X dní“, dospělost v `settle`, sloučení a vývojářské skoky fází.
  Hýlek, který už roste podle starých prahů, prostě dospěje dřív (hýlek existuje od 30. 11., Vánoční vejce až od 1. 12.).
- **Pohrát si a uspat znovu** (`REPEAT_NEEDS`): po splnění zůstane dlaždice mechová s pečetí („pohráno“, „vyspáno“), ale jde
  stisknout. Okno nabídne pomazlení, či uspání zdarma a hračky / lampičky, které hráč má (nespotřebují se), a řekne, že je to jen
  pro radost. `care` pak vrátí `repeat` a stav se nezmění: žádná peříčka, růst ani útrata, nic se nedá „vyfarmit“. Krmení,
  koupel a teplo dál jen jednou za den („Na dnes už hotovo.“).
- **Uspání s předmětem**: první uspání za den potřebuje **lampičku nebo polštářek** (`SLEEP_ITEMS`), další ten den je zdarma.
  Aby hráč nikdy nezůstal bez nich: Mudrlant k **vylíhnutí** přidá lampičku a polštářek (`spanek|<tvor>`, jednou za tvora),
  **denní balíček za Kvíz dne** dá lampičku nebo polštářek každému mladému tvorovi v hnízdě i krmítku, když v zásobě žádný není
  (jako léky a dečky), Tajemná otázka dává jeden vždy, trénink a další hry občas, v **Tržnici** stojí 6 peříček (jako krmení)
  a koupit jde i rovnou v okně Uspat. Kdo hraje jen Kvíz dne, má tak na uspání každý den. Bez lampičky okno řekne, kde ji vzít.
- **Starší uložení** (verze 3): kdo má mladého tvora (v hnízdě, v krmítku, u babičky), dostane při prvním otevření jednou
  lampičku a polštářek (`mig3|spanek`, pevný klíč, dvě zařízení je po sloučení nesečtou) a krátkou zprávu, takže den změny
  pravidla jde uspat hned a změna nikoho nezaskočí ani neonemocní. Nová pole stavu nejsou (dárky jsou běžné odměny v `g`),
  `parse` i `merge` je zachovají; sloučení bere nejstarší verzi rozehraných stavů, migrace se tak udělá jednou.
- **Zásoba přímo na scéně** (od 30. 11. večer nahrazeno inventářem pod scénou, oddíl 20): v Hnízdě i ve Vánočním krmítku je vpravo dole vedle Víc dřevěná cedulka s **košíkem** (obrázek
  denního balíčku, stejný jako u Zásoby ve Víc) a počtem věcí; otevře okno Zásoba hned. Záhlaví zůstalo beze změny (jméno a fáze
  mají dost místa). Víc má Zásobu dál.
- **Tipy Mudrlanta**: Lék přetažením, Uspávání a hraní, Zásoba v Hnízdě a (jen o Vánocích) Hýlek roste rychle; tip Sovy na větvích
  zmiňuje šipky stránek.

## 18. Opravy a přání hráče, večer 30. 11. 2026

- **Péče přetažením** (`careDrag`, rozšíření léku přetažením; okna péče a lišta nemoci od oddílu 20 nahrazené kartami inventáře): v okně Nakrmit, Vykoupat, Pohrát, Uspat i Zahřát jde každou věc
  chytit za obrázek (úchyt s měkkým světlem) a pustit na tvora; urychlovač (vitamíny, teplý kámen) stejně ze Zásoby. Při tažení se
  okno skoro zprůhlední a nepřekáží, kolem tvora svítí záře; puštění nad tvorem okno zavře a udělá totéž co klepnutí (stejná
  animace péče, peříčko, odškrtnutí), mimo tvora se věc s překmitem vrátí a okno se zase ukáže. Klepnutí na řádek funguje dál.
- **Stěhování přetažením v Sovím lese** (`perchDrag`): tvora jde chytit prstem či myší a táhnout; po kousku pohybu se zapne
  stěhování (volné větve svítí kroužky, obsazené ukážou výměnu), větev pod kopií se rozzáří. Puštění zavolá `movePerch` (let
  z místa puštění, výměna, uložení), netrefa tvora vrátí. Chvíli u levého či pravého kraje voliéry = sousední stránka (i prázdná
  navíc). Klepnutí dál otevře kartičku, Přestěhovat v okně zůstává. Při „omezit pohyb“ se kopie jen prolne.
- **Stránky lesa**: posouvá se celý obraz voliéry (oddíl 17).
- **Hlášky tvorů** (`PET_CALLS`, `petCall`): „Hú!“ říkají jen sovy; každý další tvor má 4 vlastní krátké hlášky (dráček „Fff!“,
  robot „Píp-píp!“, slepice „Kokoko!“, hýlek „Tý-tý!“…), zvuk houkání jen u sov. „Hmpf!“, „Hepčí!“ a „Chrr…“ jsou společné.
- **Žádné spoilery ve vejci**: popis super vejce (`SUPER_EGGS[…].hint`, `eggHint`) mluví jen o vejci („Studené a ojíněné.“), nikdy
  o tvorovi; ani tip Vánoční krmítko neprozradí, co se vylíhne.
- **Vejce bez děr**: vyříznutí super vajec (`scripts/hnizdo-art.py` `egg_cutout`) vyplní každé uzavřené průhledné místo uvnitř
  obrysu (šedé kamínky Vejce s otisky, tečky Vánočního vejce, šrouby kovového vejce), skořápky pro líhnutí taky.
- **Fénix sedí** (`SPECIES.fenix.sink`, `sinkOf`, `.hn-sink-*`): od fáze 3 má fénix nohy asi v 70 % obrázku a pod nimi dlouhý ocas,
  takže se vznášel. Ve scéně (hnízdo, Soví les) se obrázek posune o 17–20 % boxu dolů: nohy stojí na mechu či bidýlku, ocas leží
  přes okraj; efekty u hlavy se posunou s ním.
- **Tipy Mudrlanta**: Péče přetažením a Stěhování prstem.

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
  a nenabízí se). Druh má 14 barev, dráček, fénix a axolotl 15.
- **Kdy a jak**: barva se **ustálí, když tvor dospěje** (`settle`, `rollColor`), uloží se do `c.col` a pak se nemění.
  Ze semínka hráče a id tvora (`rand`), takže je stejná na všech zařízeních. Šance: třpytivá 5 %, vzácná 25 %, jinak běžná
  (asi 70 %). Mezi běžnými má každá váhu 1, barva vejce přidá 4 té podobné (`EGG_PULL`, `EGG_LEAN`: modré vejce → Půlnoční,
  šedé → Popelavá, zelené → Mechová, růžové → Růžová, zlatavé → Slunečná, fialové → Levandulová, hnědé → Čokoládová, krémové →
  Původní; super vejce má `eg.c` vždy krémovou, proto se bere jeho `tone`, jak vypadá: Ledové vejce modré, Šupinaté zelené,
  kamenné Vejce s otisky šedé…) a pamlsky přidají `30 · d / (d + 10)` za d dní s pamlskem dané barvy (`TREAT_PULL`; roste, ale
  nevynutí: 40 dní krevetek dá Korálovou asi ve 40 % případů, bez pamlsků asi v 5 %). S 11 běžnými barvami (dřív 5) jsou tah
  vejce (dřív 2) i pamlsků (dřív 20) silnější, aby jich bylo pořád znát; vejce dá své barvě asi 23 % (ostatní běžné asi 5 %).
  Tvorům, kteří ještě nedospěli, se tím může změnit nádech, ustálené barvy zůstávají. Vzácné a třpytivé
  zůstávají hlavně náhoda: pamlsky zvednou šanci nejvýš o 5 a 1 procentní bod.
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
  `python3 scripts/hnizdo-barvy.py --colors=…` (ostatní soubory zůstanou beze změny); želvička si v každé barvě nechá tyčinku
  a záři prskavky (rozsah odstínu zelené kůže), jiskry dělá hra. Přebarvení v OKLab drží stínování
  a sytost: odstín těla se posune k cílovému (rozdíly odstínů se zachovají, jen zúžené), sytost poměrem k průměru těla, světlost
  krokem barvy; u šedých a černých tvorů (robot, tučňák, pštros, albatros) se obarví jen neutrální plochy (u tmavých jen tlusté,
  ne obrys). Oči, zobák, drápy, hřebínek, oheň fénixe, blány a bříška zůstávají (rozsah odstínu podle druhu; oči chrání rozdíl
  proti zavřeným očím). Maska scény je z původního obrázku (`Nest.maskArt`), tvar je stejný. Ve hře se místo druhu předává
  vzhled `druh~barva` (`Nest.lookOf`), `owlArt` a `wingArt` z něj dají správný soubor, takže tvor je ve své barvě všude:
  v hnízdě i krmítku, ve všech výrazech, při mrkání, pohlazení, protřepání, na Dnes, v lese, při přechodu i stěhování.
- **Třpyt**: třpytivá barva (a vzory) má v obrysu tvora pět jemných jiskřiček (`.hn-spark`, jen transform a opacity), při „omezit
  pohyb“ stojí jako slabé tečky.
- **Album sbírky** (Hnízdo › Víc › Album sbírky): jen to, co hráč objevil (i vypuštění, předaní a ve vzpomínkách), a počet
  objevených. Neobjevené druhy ani barvy se neukazují a celkový počet taky ne: co se dá ještě sehnat, má být vždycky překvapení
  (přání hráče 30. 11. 2026; dřív siluety s otazníkem a X/Y). Sova se počítá od vylíhnutí, super tvor v barvě, ve které dospěl (mladý jen
  odhalí druh). Záznam `state.al` (`druh` a `druh|barva` → první den) se ukládá při `settle`, při sloučení se sjednotí (dřívější
  den) a zůstane, i když tvor zmizí. **Výměna mezi hráči** je navržená v oddílu 33 (za vypínačem): barva je vlastnost tvora
  (`c.col`), takže se dá předat s ním, a album jsou jen klíče, které výměna může přidat.
- **Starší uložení** (verze 4): super vzácný tvor, který dospěl dřív, dostane `col: 'puvodni'` (vypadá stejně jako dosud), mladší
  se zbarví v dospělosti. Nová pole (`c.tr`, `c.col`, `al`) jsou nepovinná, `parse` zahodí neznámé barvy a cizí předměty,
  sloučení bere sjednocené pamlsky a barvu z kteréhokoli zařízení. Účet ukládá Hnízdo jako dosud v `bonus-sync.js`, schéma
  databáze se nemění.
- **Tipy Mudrlanta**: Barevné pamlsky (plameňáci) a Album sbírky.

## 20. Inventář pod scénou: záložky potřeb (30. 11. 2026)

Přání hráče, vybraný návrh 3 „Záložky potřeb“ (`nest-ui.js` `invHtml`, `SHELVES`, vzhled `src/input.css` `.hn-itab`, `.hn-card`, testy
`tests/e2e-nest.test.js`). Zásoby se používají přímo na hlavní obrazovce Hnízda i Vánočního krmítka, bez oken:
- **Řádek „Co dnes potřebuje 0/4“ je přepínač inventáře.** Pod ním jsou záložky **Nakrmit, Vykoupat, Pohrát, Uspat** (podle
  dnešního seznamu péče tvora; vejce má jen **Zahřát**), **Léky** a **Posilovače**. Záložky potřeb si nechaly dosavadní zelené
  ukazatele (drážka, mech/med/jantar/šípek s texturou, plynulé plnění) a stav splněno (mechová dlaždice s pečetí, která se
  odškrtne); Léky a Posilovače mají místo ukazatele odznak s počtem kusů, Léky při nemoci šípkový lem. Vybraná záložka splyne
  s policí pod ní (papír, v tmavém režimu dřevo) a má nahoře proužek barvy druhu. Vpravo v řádku „Táhni na sovičku“ (hýlka, vejce…).
- **Výchozí záložka**: při nemoci Léky, jinak první nesplněná potřeba. Po splnění potřeby (nebo po léku) inventář sám přejde na
  další nesplněnou. Volba záložky platí, dokud hráč neodejde k jinému tvorovi; přepnutí nepřekresluje scénu (tvor dál dýchá).
- **Karty věcí**: obrázek, název, počet a účinek („Hlad +1 · peříčko navíc“, „Na rýmu“, „Na každou nemoc“, „Růst o den navíc“,
  „Líhnutí o den dřív“, „Hlídá až 14 dní“), rámeček podle vzácnosti (běžná, lék, vzácná zlatě). Lék, který teď pomůže, je první
  a svítí; nepomůže-li žádný z mých, první karta nabídne koupi toho správného. Hotová péče („Na dnes hotovo“) a nepoužitelná věc
  jsou zašedlé a klepnutí řekne proč. Pohrát a Uspat po splnění nabídnou „Pohladit znovu“ / „Uspat znovu“ zdarma a věci se
  nespotřebují (oddíl 17); Pohrát má vždy i „Pomazlit se“ zdarma.
- **Přetažení i klepnutí**: kartu jde chytit prstem či myší a pustit na tvora (stejná logika jako lék přetažením: zvednutí, záře,
  tvor zvedne hlavu, let do tvora, minutí → návrat na kartu); klepnutí je záloha. Puštění udělá totéž co klepnutí: péče se
  svou animací a peříčky, lék s úlevou, posilovač, u babičky sovy okno hlídání s potvrzením. Karty mají `touch-action: pan-x`:
  přejetí do strany posouvá **řádek karet uvnitř police** (stránka se neposouvá, čtvrtá karta vykukuje), tah nahoru věc zvedne.
- **Prázdná záložka**: krátká výzva, kde věc vzít („Nic k jídlu. Krmení dávají Kvíz dne a Dnešní otázky, nebo je v Tržnici.“),
  koupě té nejlevnější rovnou z police a tlačítko Tržnice. Posilovače se nekupují (vzácné věci za hraní).
- **Kategorie, které nedávají smysl, se skryjí**: vejce nemá Nakrmit, Vykoupat, Pohrát ani Uspat; v Posilovačích je u vejce jen
  teplý kámen, u vylíhnutého tvora jen vitamíny a zlatý pamlsek (a vždy babička sova, i když je hlídání zdarma). Dospělý tvor
  a hlídání babičkou inventář nemají (nic nepotřebují).
- **Nový druh věcí**: věc patří do záložky podle `Nest.ITEMS` – `need` → záložka té potřeby (např. pamlsek s `need: 'hlad'` se
  ukáže pod Nakrmit bez úprav UI; barevné pamlsky z oddílu 19 tam jsou, karta ukáže „Hlad +1 · k modré a fialové“, nebo „jen chutná“), `cure` → Léky, `boost`/`sit` → Posilovače. Úplně nový druh = řádek v `SHELVES` (id, název,
  ikona, které věci, co karta udělá) a barva třídou `hn-cat-<id>`.
- **Zrušeno**: košík Zásoba na scéně, okno výběru předmětu (Nakrmit…), lišta nemoci s tlačítkem Podat lék a pruh „Vejce hřeje
  pletená dečka“. **Zásoba ve Víc** zůstala jen jako přehled všeho (i věcí, jejichž záložka teď není vidět) s vysvětlením, že se
  věci používají v záložkách.
- **Telefon**: vše se vejde bez posouvání na 360×640 i 390×780 ve světlém i tmavém režimu, scéna s tvorem zůstane velká (aspoň
  38 % výšky displeje), záložky v jednom řádku, texty se nezkracují (zalomí se, jednopísmenné předložky drží se slovem). Animace
  jen transform a opacity (karty po přepnutí záložky vyjedou, léky se pohupují); při „omezit pohyb“ nic nejede.
- **Tipy Mudrlanta**: Zásoba pod obrázkem, Lék přetažením a Péče přetažením mluví o záložkách.

## 21. Novoroční želvička a Půlnoční výzva (30. 11. 2026)

Rozhodnutí hráče: novoroční super vzácné vejce a tvor, které se nedají koupit ani vylosovat, jen vyhrát v silvestrovském kvízu.

- **Tvor**: **Želvička pro štěstí** (`nest.js` `SPECIES.zelvicka`): roztomilá želvička se čtyřlístkem na krunýři, dospělá drží
  v tlapce prskavku. Ženský rod (`g: 'f'`: „Je spokojená“, fáze Dospělá), bez křídel (protřepe se kódem jako holátko), vlastní
  hlášky při rozjaření (`PET_CALLS`: „Ťap-ťap!“, „Pomaloučku!“, „Hodně štěstí!“, „Prsk-prsk!“), roste jako ostatní super tvorové
  (70 dní péče) a bydlí v hnízdě. Fakt pro děti: želvy kladou kožovitá vejce do písku nebo hlíny, mláďata se vyhrabou sama, některé
  želvy se dožívají přes sto let, proto jsou symbolem štěstí a dlouhého života; čtyřlístek je mezi trojlístky jetele vzácný.
- **Barvy**: jako ostatní super tvorové (`COLORS`, pamlsky, Album sbírky). V Albu je želvička až po objevení (vylíhnutí), jako všichni.
  Pravidlo přebarvení je ve `scripts/hnizdo-barvy.py` (zelená kůže a krunýř); spustí se, až budou obrázky.
- **Vejce**: **Novoroční vejce** (`SUPER_EGGS.novorocni`): kožovité, zelenozlaté, posázené malými čtyřlístky. Popis mluví jen
  o vejci (žádné „Že by…“). Sváteční (`season: 'novyrok'`), takže ho `superPick` nikdy nevybere a Kvíz dne ho nedává.
- **Jak se získá: Půlnoční výzva** (`midnight.js`, napojení v `app.js` v oddílu Bleskovka a Přežití, druh režimu `midnight`):
  - Hraje se **31. 12. od 18:00 do 1. 1. 23:59** pražského času. 31. 12. do 18:00 ukáže záložka Dnes upoutávku („Dnes od 18:00“),
    jindy karta není. Karta je nahoře v Dnešních výzvách jako noční nebe se zlatým okrajem (na 360×640 se záložka vejde bez posouvání).
  - **12 úderů půlnoci**: 12 otázek, každá z jiného tématu (ze všech témat, pořadí náhodné v každém pokusu), vždy výběr ze 4 možností,
    bez nápověd a bez spěchu; po odpovědi karta s popisem z Wikipedie a dál tlačítkem (jako Přežití). Prvních 8 úderů ze známých
    položek, poslední 4 i z méně známých (střední obtížnost). Údery 4, 8 a 11 dají přednost položce s **kulatým výročím** v roce
    Silvestra (50, 100, 150… let; 25 a 75 ne) a karta odpovědi to ukáže štítkem, co se tehdy stalo („Před 100 lety: premiéra“,
    „Před 150 lety: narození“). Výročí jen tam, kde rok jasně znamená událost (`midnight.js` `EVENTS` podle tématu a kategorie: vznik
    stavby, premiéra, vydání díla, bitva a historická událost, vynález, založení, první ročník soutěže); u osobností jen narození
    nebo úmrtí (`f.born`, `f.died`), rodově neutrálně, a bez roku narození žádné výročí. Rok kariéry či nástupu (třeba u kuchaře
    nebo státníka) se nebere. Události uplynulého roku v datech nejsou, proto výročí a pestrý mix.
  - **Laťka**: dohrát všech 12 a odpovědět správně aspoň na **6**. Pak Mudrlant dá **Novoroční vejce** (`Nest.midnightReward`):
    do prázdného hnízda (s 2 dečkami na zahřátí), jinak do skladu i nad limit (nikdy nevychladne). Kdo Hnízdo ještě nemá, s vejcem
    ho začne. Jednou za Silvestr: klíč odměny `pulnoc|<rok>` hlídá i dvě zařízení (sloučení). Hrát jde znovu, kolikrát hráč chce:
    o rekord a XP (+4 XP za správnou odpověď, za Silvestr nejvýš 150 XP, +50 XP za první splnění).
  - Stav výzvy (pokusy, rekord, XP) je jen v zařízení (`mudrlant.pulnoc`); vejce v Hnízdě se synchronizuje s účtem jako dosud.
    **Server ani schéma databáze se nemění.**
- **Vývojářský režim**: v Nastavení řádek Půlnoční výzva (Hrát kdykoli, Hrát teď, Novoroční vejce) a v panelu Vývojář v Hnízdě
  Novoroční vejce do hnízda. Vejce z vývojářských nástrojů jde se zkušebním postupem (Vrátit můj postup ho vezme zpět).
- **Obrázky** (`docs/OBRAZKY.md` oddíl 51, vygenerované 30. 11. 2026): Novoroční vejce, želvička v 5 fázích se 4 výrazy (dospělá
  s prskavkou), barvy přebarvením (`scripts/hnizdo-barvy.py zelvicka`) a ikona karty výzvy `icons/topics/pulnocni-vyzva.webp`
  (budík na půlnoc s ohňostrojem). Do dodání hra kreslila zástupně přebarveného ptakopyska a Říční vejce (`stand` v `nest.js`).
- **Tip Mudrlanta**: Půlnoční výzva (jen v jejím čase, tvora neprozradí).
- **Animovaná prskavka** (přání hráče 30. 11. 2026: „nechat na konci trošku té záře a zbytek dodělat myriádou praskajících
  animovaných jiskřiček“): z obrázků dospělé želvičky jsou statické jiskry pryč (zůstala tyčinka a malá záře, `docs/OBRAZKY.md`
  oddíl 51), jiskry dělá hra. Hrot je v `nest.js` `SPARKLER` (`zelvicka: [0.82, 0.466]`, podíl obrázku; `Nest.sparklerOf(look, fáze)`
  jen u dospělé, i v barvě). `nest-album.js` `sparkler` přidá nad tvora box se středem na hrotu (`src/input.css` `.hn-prsk`,
  poloha `.hn-prsk-zelvicka` = `SPARKLER`, hlídá test): pulzující teplá záře a **20 jiskřiček** (zlaté a bílé), které rozlétají
  do všech stran s různými délkami, rychlostmi a zpožděními a mizí; každá čtvrtá na konci prskne (krátké probliknutí). Box leží
  mimo masku scény (jiskry létají i mimo obrys), ale uvnitř `.hn-pet`, takže jde s tvorem při dýchání, pohlazení, poskočení
  i se zavřenýma očima (`nest-ui.js` `liveOwlCut`: hnízdo i Soví les, tam malé). V Albu a na malých obrázcích (řádek na Dnes,
  sklad) je jiskřiček polovina, fotka z foťáku (`nest-photo.js`) má na hrotu záři a 13 statických jisker.
  Výkon: jen CSS animace `transform` a `opacity`, `will-change` jen na jiskrách, bez inline stylů (CSP); mimo obrazovku stojí
  (`IntersectionObserver` v `nest-album.js` `watchSparklers`, třída `.hn-prsk-off`, volá ho `tint()`), při přechodu do lesa
  také (`.hn-hold`), ve snímku přechodu jsou jen záře (`TRIP_STRIP`). Při „omezit pohyb“ jiskry nejsou, svítí jen statická záře.

## 22. Oblíbené věci, potřeby navíc, výzdoba a foťák (30. 11. 2026)

Výběr hráče z brainstormu (logika `nest.js` oddíl „Oddíl 22“, obrazovky `nest-ui.js`, foťák `nest-photo.js`, vzhled `src/input.css`,
testy `tests/nest-novinky.test.js` a `tests/e2e-nest-novinky.test.js`, obrázky `docs/OBRAZKY.md` oddíl 52, vygenerované a zapojené).

**Změna 30. 11. 2026 večer (přání hráče, verze uložení 6): miska s vodou je pátá povinná potřeba**, už ne bonus v záložce Navíc.
Počítá se do „Co dnes potřebuje 0/5“ (Hnízdo, krmítko i Dnes), do růstu, do jisker z oddílu 23 i do zanedbání; 5 dní bez vody =
nemoc **Žízeň** („Má sucho v krku a nechce si hrát.“), lék **Čerstvá voda s minerály** (12 peříček, chybějící dá denní balíček)
nebo lékárnička. Miska je zdarma (`FREE_NEEDS`) a má vlastní záložku **Napojit** se zeleným ukazatelem mezi základními potřebami
(osm záložek v jednom řádku, `hn-itabs-full`). **Robot nepije**: tutéž potřebu má jako **olejíček** (záložka Namazat, `WATER_NEED`).
Vejce potřebuje dál jen teplo. Starší uložení: voda dostane den poslední dosavadní péče (nepočítá se zpětně, den přechodu nikoho
nepotrestá, dosavadní růst platí). Text níže o „čtyřech“ potřebách platí od té doby o pěti.

**Hlavní zásada: víc věcí, ne víc povinností.** Čtyři základní potřeby (hlad, čistota, nálada, odpočinek; u vejce teplo) zůstávají
jediné povinné: jen ony jsou v „Co dnes potřebuje X/Y“ (na Dnes i v Hnízdě), jen ony počítají růst a jen z nich přichází nemoc,
smutek, varování a odlet. Všechno nové je **bonus**: dá peříčka a radost, nikdy nic nezhorší, nezastaví růst ani nezpůsobí nemoc
(ani zima). Den péče ani zanedbání se podle nich nepočítá (`lastCare` bere jen základní potřeby), takže pravidla oddílu 5 platí beze změny.

- **Oblíbené jídlo a hračka podle druhu** (`FAVS`, jeden řádek na druh; nový tvor = jeden řádek, bez řádku
  oblíbené věci nemá): realistické a naučné – sovy myší sušenku, sýček a výreček brouky (hodně loví hmyz), tučňák, albatros
  a pterodaktyl rybičku, hýl, slepice a pštros semínka, axolotl žížalky, ptakopysk krevetkovou kuličku (loví sladkovodní krevety),
  robot olejničku, dráček pálivou papričku, fénix datle, raptor masíčko, Želvička pampelišku (želvy jsou býložravé). Hračky: šiška, zrcátko, bubliny, míček z peří (nové) a klubíčko,
  peříčko na proutku, zvoneček. Péče podle druhu: písková koupel (slepice, pštros – skutečně se koupou v prachu), sněhová koupel
  (tučňák), leštidlo (robot); tyhle věci mají `only`, jiným druhům se v inventáři neukážou a Tržnice to řekne.
  Oblíbená věc (jídlo, hračka, péče) dá **peříčko navíc** a radost (větší shluk srdíček). Poprvé se **objeví** (`c.fv`: potřeba →
  den objevu) v **okně Objev!** (`nest-ui.js` `openFound`, od 1. 12. 2026 po hlášení hráče, že krátká hláška zmizela dřív, než
  ji dočetl): obrázek tvora se šťastnýma očima, srdíčko a obrázek věci, věta „Šiška má nejradši žížalky“, u jídla pravdivý fakt
  od Mudrlanta (proč to druh jí) a tlačítko **Super**. Okno samo nezmizí, otevře se až po animaci péče, srdíčkách a přeletu
  peříček (asi 1,6 s) a počká, když je otevřené jiné okno (dospělost, karta). Hlášky, které mezitím přijdou (fakt o barevném
  pamlsku, „Na dnes je vše hotovo“), se ukážou až po jeho zavření, jedna po druhé. Teprve pak má karta
  srdíčko a „oblíbené“ a řadí se první; Víc ukáže „Má nejradši: …“ jen u objevených. Nedá se vyfarmit: krmí se jednou denně.
  Věci podle druhu dává Kvíz dne a Dnešní otázky s šancí 30 % (jen ty, které se mladému tvorovi doma hodí), jinak Tržnice (6–7 peříček).
- **Potřeby navíc** (`EXTRA_NEEDS`, jen vylíhnutý mladý tvor doma, ne vejce, dospělý ani při hlídání), všechny v jedné záložce
  **Navíc** (za potřebami, s hvězdičkou a počtem toho, co dnes čeká; vše hotovo = pečeť). Výchozí záložka se na Navíc přepne až po
  splnění základní péče. Na Dnes se nic nemění.
  - **Miska s vodou** (od verze 6 základní potřeba, viz výše): každý den, zdarma, 1 peříčko. Speciality: tučňák ledová voda a albatros
    (oba pijí mořskou vodu, sůl vylučují žlázou), axolotl a ptakopysk čerstvá voda s faktem; robot místo vody olejíček.
  - **Učení** (otázka z kvízu): **občas, ne denně** – objeví se nejdřív 2 dny po posledním naučení (od vylíhnutí), tedy asi 3× týdně.
    Otázka je jedna výběrová otázka připravená stejně jako Jednohubka (`deps.question` v `app.js`, náhodné téma z Mixu, krátký
    popis do 200 znaků po celých větách, nikdy třemi tečkami); bez sítě záložní otázky o přírodě z `nest.js` (`LEARN_BANK`).
    Správně = potřeba splněná, 2 peříčka, tvor si větu zapamatuje (`c.ln`: den → věta, posledních 12) a občas (35 % při příchodu
    do Hnízda, hned po naučení) ji řekne v bublině „Pamatuju si: …“ (6,5 s, delší věta déle, asi 60 ms na znak).
    Krátké hlášky (`app.js` `showToast`) svítí 2,5 s, delší text (fakt od Mudrlanta po pamlsku či misce vody) déle podle délky,
    asi 60 ms na znak, nejvýš 12 s. Špatně = bez trestu: ukáže se správná odpověď a „Jiná otázka“.
  - **Úklid hnízda**: po 4 dnech od posledního (od vylíhnutí), zdarma, 2 peříčka. Na mechu se objeví pár stébel a pírek; karta
    **Vymést hnízdo** jde přetáhnout na hnízdo (nebo klepnout), stébla odletí do stran a nepořádek zmizí.
    Nepořádek přibývá na pohled ve čtyřech úrovních (`Nest.MESS_LEVELS`, dny bez úklidu): 4 dny trochu, 7 dní víc (druhá kopie
    obrázku), 14 dní hodně (tři kopie, karta „Hodně nepořádku · hrozí paraziti“), 20 dní zanesené hnízdo (pět kopií, tmavší
    `hn-mess-grime`, nemoc Paraziti). Úroveň je v `data-nest-mess` (1–4).
  - **Teplo v zimě**: prosinec až únor (pražský den), každý den, 1 peříčko. Zahřeje **pletená šála** (nespotřebuje se; první dá
    Mudrlant v zimě jednou pod pevným klíčem, kdo ji nemá, koupí ji v Tržnici za 15) nebo dečka (spotřebuje se). „Mírně“ = jen bonus, žádná rýma ani
    smutek. **Tučňák zimu miluje**: potřebu nemá a v záložce Navíc má hlášku o hloučku tučňáků v antarktické zimě.
- **Výzdoba hnízda** (Víc › Výzdoba, v Tržnici na kartě Zboží › Výzdoba): věneček, kamínky, lucernička, vlaječky za 20–30 peříček,
  kupují se jednou a nespotřebují se. Každá ozdoba má své pozice (`ITEMS[…].deco`: věneček a lucernička vlevo či vpravo na stěně
  dutiny, kamínky na mechu vlevo či vpravo, vlaječky nahoře); pozice jsou v souřadnicích pozadí (`nest-photo.js` `DECO_AT`) na
  okrajích, mimo box tvora i rohy s cedulkami, a vrstva leží **za tvorem** (nikdy ho nezakryje). Hnízdo a Vánoční krmítko se zdobí
  zvlášť. Stav `state.dz` (`místo|pozice` → ozdoba) a `dzAt` (čas poslední změny; sloučení zařízení vezme novější výzdobu celou).
- **Foťák** (cedulka s obrázkem vpravo dole na scéně vedle Víc, `nest-photo.js`): plátno 1080 × 1350 – dřevěný rámeček, scéna podle
  denní doby stejným výřezem jako na obrazovce, výzdoba, tvor se šťastnýma očima (nebo vejce), přední okraj mechu přes nohy, pod
  scénou pergamen se jménem, druhem, fází a barvou (nebo povahou), Mudrlant a logo. Jen obrázky ze stejného původu a plátno (CSP beze
  změny), žádný server. Okno ukáže náhled a nabídne **Sdílet** (`navigator.share` se souborem PNG, kde to jde) a **Stáhnout**.
- **Tržnice**: karta Zboží má kategorie Jídlo, Péče, Hračky, Spánek (i šála), Léky, Výzdoba, ať se vše vejde bez posouvání.
- **Telefon**: na 360×640 i 390×780 (světle i tmavě) bez posouvání; sedm záložek v jednom řádku (s Navíc o stupeň menší písmo a užší
  okraje), Víc má Sklad vajec a Výzdobu vedle sebe a přejmenování je tužka u jména. Animace jen transform a opacity (napití,
  vymetení, bublina se jen prolne), při „omezit pohyb“ se nic nehýbe.
- **Starší uložení** (verze 5): nic se nepřepočítává, nová pole (`c.fv`, `c.ln`, `dz`, `dzAt`) jsou nepovinná a `parse` zahodí neznámé
  hodnoty. Sloučení: objevy oblíbených věcí dřívějším dnem, naučené věty sjednocené po dnech, výzdoba z novějšího zařízení, odměny
  pod pevnými klíči (`p|tvor|den|voda`…) se nesečtou. Účet ukládá Hnízdo dál přes `bonus-sync.js`, schéma databáze se nemění.
- **Obrázky** (`docs/OBRAZKY.md` oddíl 52, Seedream 5.5, 30. 11. 2026): každá nová věc má vlastní `icons/hnizdo/predmet-<id>.webp`
  (vlaječky jsou široké, aby vyplnily pozici nahoře přes dutinu), karty Navíc bez předmětu mají misku s vodou, otázku z kvízu
  (kniha s otazníkem) a koště (`nest-ui.js` `EXTRA_CARD.art`), cedulka Foťáku `ikona-fotak.webp` a nepořádek je jeden široký obrázek
  `hnizdo-neporadek.webp` (sedm kousků v řadě na mechu za tvorem, `MESS_AT`); zástupné obrázky (`ph`) jsou pryč.
- **Tipy Mudrlanta**: Oblíbené jídlo a hračka, Potřeby navíc, Výzdoba hnízda, Foťák.

## 23. Schopnosti tvorů a sběratelská karta (30. 11. 2026)

Hráč schválil celý systém schopností a sběratelské karty (logika `nest.js` oddíl „Oddíl 23“, okna `nest-skills.js`, karta
`nest-card.js` a písma `fonts/`, napojení `nest-ui.js` a `app.js`, testy `tests/nest-schopnosti.test.js`
a `tests/e2e-nest-schopnosti.test.js`). Vše je jen bonus: nic nikdy neklesá, vynechaný den nic nebere, v soutěžích nic nepůsobí
a barva ani vzor sílu nemění.

- **Vlastnosti** (`TRAITS`: Moudrost, Odvaha, Hravost, Pouto; 1–5 pírek). Každý den s hotovou péčí („Co dnes potřebuje“ celé,
  `c.grown`) dá tvorovi **jiskry** (`c.sk`: den → písmena vlastností, `-` = den bez jiskry). **Jiskra ze hry** (`sparkTrait`) jde jen
  do Moudrosti, Odvahy nebo Hravosti podle záznamu dne `state.act`: správná odpověď v klidné hře (Kvíz dne, Dnešní otázky, trénink,
  Učení, učení tvora) půl bodu Moudrosti, dohraná odvážná hra (Bleskovka, Přežití, Boss týdne, výzva, zápas turnaje, Dobývání,
  Půlnoční výzva) 5 bodů Odvahy, minihra dne (Řetězovka, Skládačka, Řazení dne, Tajemná otázka) 3 body Hravosti, oblíbená hračka
  a hraní pro radost 1 bod. Vyhraje nejvíc bodů, při shodě povaha, jinak ze semínka dne; **den bez her jiskru ze hry nedá**.
  **Jiskra Pouta** (`poutoDay`) roste z péče sama, nezávisle na hraní: každý 5. den s hotovou péčí (`POUTO_EVERY`), nebo den s velkou
  péčí, aspoň 4 body péče (`POUTO_CARE`: první péče dne 1, mazlení 2, oblíbené jídlo 1, lék 2, uspání pro radost 1), nejvýš jedna
  za den. Jiskry se přidělí až další den (dnešní ukáže okno Schopnosti jako „Když se o něj dnes postaráš, poroste: Moudrost a Pouto.“). Pírko navíc za každých 6 jisker, **povaha** (od fáze 3) +1 své
  vlastnosti (Zvídavá a Klidná Moudrost, Statečná Odvaha, Hravá a Veselá Hravost, Mazlivá, Mlsná a Ospalá Pouto), strop 5
  a součet 16. `c.pk` je nejvyšší stav, který tvor ukázal: podlaha, pod kterou nic neklesne (ani po sloučení). **Dospělý** roste
  dál jen jako parťák či strážce: nejvýš jedna jiskra ze hry za 7 dní, ve dny, kdy hráč hrál (Pouto dospělého už neroste).
- **Změna Pouta (1. 12. 2026, zpětná vazba hráče)**: dřív šel den bez her do Pouta, takže starání se o tvora v den, kdy hráč nehraje,
  svádělo k tomu nehrát. Teď nehraní nedává nic navíc: den bez her dá jen případnou jiskru Pouta za péči, a ta je stejná, ať hráč
  hraje, nebo ne (hlídá test „Pouto: roste z péče samo, den bez her nic nedává“). Vyváženost: za běžné hraní dostane tvor jiskru ze hry každý den s péčí
  a navíc asi každý 5. den (či při velké péči) jiskru Pouta, takže Pouto roste pomaleji než dřív u nehrajících a vlastnosti ze hry
  stejně; strop 5 a součet 16 zůstávají a nic neklesá. **Migrace nic nebere**: dny už přidělené postaru (i den bez her = Pouto)
  zůstanou, podlaha `c.pk` drží dosažená pírka, nové pravidlo platí pro dny, které se teprve přidělí (i dny `*` ze sloučení).
  Stará verze aplikace den `-` při načtení zahodí a přidělí ho po svém; sloučení písmen dne `-` s jinou jiskrou dá tu jiskru.
- **Obory**: každá správná odpověď s tématem dá **kapku** (`c.kp`) tvorovi doma (hnízdo, krmítko) a parťákovi z lesa (`Nest.note`,
  `app.js` `nestNote` u běžného kola, Bleskovky, Přežití a Půlnoční výzvy). Sloty (`slotsOf`): 1. obor v dospívání, 2. v dospělosti,
  sova 3. po 300 kapkách; ustálí se téma s nejvíc kapkami, bez kapek podle hráčových témat (`state.pf`). Úrovně ★ Učeň, ★★ Znalec
  (150 kapek), ★★★ Mistr (500). **Naučené věty**: navazují na učení z oddílu 22 (`c.ln`), nově i s tématem (`c.lt`); při kapce si tvor
  občas (3 %, nejvýš jednu denně) zapamatuje první větu popisu otázky. Karta ukáže větu z nejlepšího oboru.
- **Nápověda parťáka** (`hintAllowed`, `hintInfo`, `useHint`): **parťák** je vybraný dospělý z lesa (`state.pt`), jinak tvor doma. V otázce
  z tématu svého oboru odebere jednu špatnou možnost, každý obor tolikrát denně, kolik má hvězdiček (`state.np`). Otázka je pak
  za bod méně, stejně jako s každou jinou nápovědou. **Trénink a procvičování** (Téma, Mix, Učení: okruh, Můj obor, chyby,
  opakování) a od 1. 12. 2026 **Kvíz dne jednou za kvíz** (rozhodnutí hráče): rozhoduje výčet POVOLENÝCH míst `HINT_PLACES`
  (whitelist, Kvíz dne = `quiz: ['kviz-dne']`) s limitem `HINT_LIMITS.quiz = 1` (`where.used` = kolikrát už v tomto kvízu pomohl),
  `app.js` jen předává, kde hráč je. Dnešní otázky, výzvy, turnaj, liga, Boss, Bleskovka, Přežití, Půlnoční výzva, Tajemná otázka,
  Jednohubka, Dobývání a každý budoucí režim nikdy; test projde všechny obrazovky a režimy aplikace a nový `mode` v `app.js` ho
  shodí, dokud se o něm nerozhodne.
- **Parťák v Kvízu dne** (`daily-quiz.js` `partnerAllowed`, `partnerBlocksHint`, `pointsWith`; 1. 12. 2026): v otázce z tématu
  oboru parťáka je pod možnostmi tlačítko s obrázkem tvora „Šiška pomůže · −1 bod“ a pod ním „Škrtne jednu špatnou odpověď.
  V Kvízu dne jen jednou.“; po klepnutí se jedna špatná odpověď přeškrtne s animací (čára se natáhne, možnost se zachvěje
  a zprůhlední; při „omezit pohyb“ hned hotové). Jednou za kvíz (pokus dne, `attempt.partner = { index, removed }`, po zavření
  aplikace škrtnutí zůstane), nezávisle na denním počtu v tréninku (`state.np` se nemění). Bez parťáka nebo mimo obor nic.
  **Bod vždy opravdu ubude** (pořadí dne nikoho nezvýhodní): správná odpověď je za max(4 − nápovědy − 1, 1), proto parťák pomůže
  jen do úrovně, kdy odpověď stojí aspoň 2 body (jinak klidný štítek „teď nepomůže“), a s jeho pomocí se nápovědy odemknou nejvýš
  do téže úrovně (pruh „S pomocí parťáka už další nápověda nejde“). **Server**: `daily_quiz_answer` bere body od aplikace a hlídá
  jen rozsah (správně 1–4, špatně 0), nápovědy (0–4) jen ukládá do rozpisu a nic z nich nepřepočítává; pomoc parťáka se posílá
  jako jedna nápověda navíc, takže body i rozpis sedí. Stav parťáka žije jen v zařízení (Hnízdo), server ho ověřit nemůže,
  proto **schéma databáze se nemění**.
- **Talent druhu** (`TALENTS`, 26 druhů, každý vlastní): působí jen u **strážce hnízda** (`state.gd`, vybraný dospělý z lesa), když
  je doma mládě nebo vejce a nehlídá babička. Talent je jen dárek do zásoby pod pevným klíčem `talent|…` (žížalky, myší sušenka,
  dečka, koupel, lampička, peříčka…), nikdy v kvízu; nemoci, tolerance ani pravidla péče se nemění. Úroveň podle Pouta strážce:
  ★ (1–2 pírka) jednou za 7 dní, ★★ (3–4) za 5, ★★★ (5) za 4; fénix (lékárnička) jednou za měsíc, axolotl (vitamíny) za 14 dní,
  slepice Kvočna jednou za vejce (teplý kámen). Jeden společný rytmus pro všechny strážce, výměna strážce dárky nezrychlí.
- **Znamení** (`SIGNS`, `c.zn`, jen ozdoba): prvorozený, jubilant (10., 25., 50., 100. tvor), sváteční (24.–26. 12., Silvestr, Velký
  pátek až Velikonoční pondělí), **úplněk** (okamžik úplňku podle Meeuse, kap. 49, na minuty, převedený na pražský den včetně letního
  času; `isFullMoon`), náhodné ze semínka hvězdné pírko (3 %) a leváček (5 %). Ustálí se při vylíhnutí. Úplňkový tvor v noci jemně svítí.
- **Sériové číslo** `KÓD-RR-XXXX` (`serialOf`, `c.no`): kód druhu (SYC, DRA, RAP…), rok vylíhnutí a 4 znaky z hashe semínka a id
  tvora bez 0, O, 1 a I. Uloží se a už se nemění. Všechno, co tvor umí, je na něm (vlastnosti, jiskry, kapky, obory, věty, znamení,
  číslo, styl karty), takže **budoucí výměna mezi hráči** ho může předat celého (výměna sama se zatím nedělá).
- **Reakce na pohlazení** (`petReaction` s `traits`): Hravost 4–5 víc tančí a točí piruetky, Odvaha 4–5 se víc čepýří a houká,
  Pouto 4–5 snese víc klepnutí, Moudrost 4–5 občas řekne naučenou větu v bublině.
- **Okna**: ve Víc souhrn čtyř vlastností a nejlepšího oboru (otevře **Schopnosti**: pírka a jedna věta, kdy vlastnost roste,
  co dnes poroste, talent, obory se správnými odpověďmi do další hvězdičky, věta, znamení, číslo, tlačítko Karta) a dlaždice **Parťák a strážce** (záložky, mřížka
  dospělých z lesa po 6). Okno tvora v lese má stejný souhrn; Schopnosti dospělého v lese mají tlačítka Za parťáka a Za strážce.
  V tréninku je pod možnostmi klidné tlačítko s obrázkem parťáka. Vše se vejde na 360×640 i 390×780, světle i tmavě.
- **Sběratelská karta** (`nest-card.js`, plátno 1080 × 1512, skutečná data `Nest.cardData`): registr `CARD_STYLES` (id, název,
  vzácnost stylu, písma, vlastní kreslicí funkce): Přírodovědný list, Obrázek z čokolády, Karta souhvězdí, Lesní kronika, Duhová
  fólie. Styl je vlastnost tvora `c.card` (připraveno pro budoucí padání a vylepšování stylů); bez ní podle vzácnosti: sova list,
  super tvor v běžné barvě čokoláda, vzácná barva (Rubínová, Ledová) souhvězdí, třpytivá barva a vzory fólie. Kartu nabídne foťák
  (přepínač Fotka / Karta), okno Schopnosti a Album sbírky (karty tvorů v kapsách alba, vyjmutá karta má tlačítko Karta; oddíl 24). Sdílí se souborem přes
  `navigator.share`, jinak se stáhne PNG. Jen plátno a obrázky ze stejného původu (CSP beze změny). **Písma**: nezměněné woff2
  z Google Fonts (latin a latin-ext, asi 0,85 MB, stáhnou se jen pro styl, který se kreslí, a service worker je uloží až při použití),
  SIL OFL 1.1 v `licence.html` a `fonts/OFL.txt`; systémová písma by ruční návrhy nepřenesla.
- **Starší uložení** (verze 6): tvor vylíhnutý dřív dostane jiskry za dny péče (mladý z `c.grown`, dospělý z růstu) rozdělené podle
  hráčova dosavadního hraní (`state.pf` z `app.js`: správné odpovědi po tématech, odvážné hry, minihry, dny hraní) a stop tvora
  (věty → Moudrost, objevy a vyléčení → Pouto); bez historie péče 2 pírka všude. Obor podle hráčových témat, znamení a číslo se
  doplní. Současně miska s vodou jako pátá potřeba (oddíl 22). Sloučení zařízení: jiskry sjednocené (stejný den z obou zařízení
  dá obě jiskry), pírka, kapky, dopočítané jiskry a nápovědy na maximum, obory sjednocené, záznam dne na maximum, parťák a strážce
  z novější volby. Účet ukládá dál přes `bonus-sync.js`, **schéma databáze se nemění**.
- **Tipy Mudrlanta**: Miska s vodou, Schopnosti tvora, Parťák pomáhá (trénink i jednou v Kvízu dne), Strážce hnízda; Foťák zmiňuje kartu.
- **Texty pro nováčka (1. 12. 2026)**: okna Schopnosti, Parťák a strážce a tipy píší krátce a jednoznačně, i pro dítě kolem 10 let,
  bez interních pojmů (jiskry, kapky, sloty, los). Vlastnosti: „Roste, když správně odpovídáš v kvízu.“, „Roste, když dohraješ
  soutěž, třeba Bleskovku.“, „Roste, když hraješ minihry nebo si s ním hraješ.“, „Roste, když se o tvora staráš a mazlíš se s ním.“
  Talent: „Talent: <název> ★“ a co udělá, když hlídá hnízdo. Obory: „Obor je téma, ve kterém je chytrý. Kapka je jedna tvá správná
  odpověď v tom tématu, když je doma.“ a u oboru dál „Znalec · 160/500 kapek“ (slovo kapky zůstává, okno ho jednou větou vysvětlí).
  Pod vlastnostmi jedna věta, kdy se tvor zlepšuje, podle toho, kde je (dotaz hráče, jestli roste jen parťák; `data-grows`, podle
  `settleSparks` a `settleRoleSparks`): mládě „Roste každý den, kdy se o něj postaráš.“ (a „Dnes poroste: …“), dospělý v lese bez
  role „V lese už neroste. Vyber ho za parťáka nebo strážce a bude se dál zlepšovat.“, parťák či strážce „Jako parťák roste pomaleji,
  asi jednou týdně, když hraješ.“, dospělý ještě doma „Dospělý už neroste. Pošli ho do lesa a vyber za parťáka nebo strážce.“
  U dospělého věta o kapkách pod obory odpadá, ať se okno i s volbou Parťák/Strážce vejde na 360×640 bez posouvání.

## 25. Další hnízda ze stavby (30. 11. 2026)

Rozhodnutí hráče: **„Postavit z materiálu“** – hráč sbírá materiál a postaví nové hnízdo jinde v lese; 2. hnízdo zhruba za 2–3 měsíce
běžného hraní, 3. později; v každém hnízdě jeden tvor. Logika `nest.js` oddíl „Oddíl 25“, obrazovky a okno Stavba `nest-ui.js`, vzhled
`src/input.css` (oddíl 25), obrázky `docs/OBRAZKY.md` oddíl 54, testy `tests/nest-stavba.test.js` a `tests/e2e-nest-hnizda.test.js`.

- **Místa** (`HOMES`, pořadí zleva doprava = posun obrazovky): hnízdo v **dubu** (původní), **dutina staré lípy u potoka** (`lipa`, 2. hnízdo)
  a **skalní výklenek** (`skala`, 3. hnízdo), pak **Vánoční krmítko** (jen Vánoční tvor, beze změny). Lípa: velká dutina s mechem,
  pod kmenem čistý potůček s oblázky, pomněnkami a kapradím; staré stromy s dutinami jsou domovem sov. Skála: chráněný výklenek
  vysoko v pískovcové skále s miskovitým hnízdem z větviček; na skalních římsách hnízdí třeba výr velký. Pořadí stavby je pevné
  (nejdřív lípa, pak skála). Ve stavěném hnízdě může bydlet kdokoli, kdo bydlí v hnízdě (sovy i super vzácní tvorové), ale jen když
  je postavené (`siteBuilt`); druh místa (`kindOf`: hnízdo / krmítko) dál určuje druh tvora (`placeOf`).
- **Materiál** (`MATERIALS`, předměty `ITEMS` s `mat`, `tier: 'mat'`, bez ceny, nekupuje se): **Větvičky**, **Mech**, **Chomáček vlny**
  (obrázky `predmet-vetvicky`, `predmet-mech`, `predmet-vlna`). Zdroje (každý pod pevným klíčem odměny, sloučení je nesečte):
  - **Kvíz dne**: vždy větvičky a k nim jeden kus navíc (větvičky 45 %, mech 30 %, vlna 25 %).
  - **Každá další hra přes nestGame** (Dnešní otázky, Řetězovka, Tajemná otázka, Řazení dne, Skládačka, trénink): jeden kus (40/35/25 %).
  - **Strop proti farmení**: z her nejvýš **5 kusů denně** (`MAT_DAY_CAP`, i s Kvízem dne).
  - **Hotová péče** (celé „Co dnes potřebuje“ u kteréhokoli tvora, i vejce): jednou denně mech (70 %) nebo vlna (30 %), `careMats`.
  - **Soví les**: první dárek dne od obyvatele lesa přinese i kousek materiálu (vlna 60 %, mech 40 %), další dárky téhož dne ne.
  - **Strážce hnízda**: ke každému dárku talentu chomáček vlny (rytmus strážce se nemění, nejčastěji jednou za 4 dny).
  - Jakmile stojí obě hnízda, materiál už nepřichází (zbytek zůstane v zásobě jako vzpomínka).
- **Stavba po třech etapách** (`STAGES`): **Kostra z větviček**, **Mechová výplň**, **Teplá výstelka**. Lípa: 80 V + 20 M, 40 V + 60 M,
  20 V + 30 M + 40 vlny (celkem 290 kusů); skála: 90 V + 25 M, 50 V + 75 M, 20 V + 30 M + 50 vlny (340 kusů). Etapa se postaví
  tlačítkem, když je na ni všechen materiál (`buildStage`); materiál za ni odečte `balance` z postavených etap (`state.bd`: místo|etapa → den),
  ne po zařízeních. **Tempo** (simulace v testu, semínko pevné): Kvíz dne, péče a 1 hra denně: lípa za 91 dní, skála celkem za 189;
  se 2 hrami 66 a 145 dní; kdo hraje hodně (strop) 59 a 124 dní; jen Kvíz dne a péče 126 a 256 dní. Běžné hraní tedy dá 2. hnízdo za
  2–3 měsíce a 3. za 5–6 měsíců.
- **Okno Stavba hnízda** (cedulka **Stavba** dole uprostřed scény hnízda v dubu: svazek větviček, procenta a zlatá tečka, když jde
  postavit další etapu; v horních rozích visí ozdoby a cedulka míst, ta má s vlaječkami nahoře jen obrázek; okno Víc má jen přehledy, ať se vejde na 360×640): obrázek místa (výřez kolem hnízda), nad hnízdem mlha, která s každou etapou řídne, a před ním hromádky
  materiálu postavených etap (nová vyskočí s jiskřičkami), postup v procentech, tři etapy (hotové s fajfkou, rozestavěná zvýrazněná),
  věta o etapě, materiál na rozestavěnou etapu (obrázek, má/potřeba, ukazatel), „Z her dnes X z 5 kusů“ a odkud materiál je,
  tlačítko **Postavit: …** (bez materiálu „Ještě chybí 20 větviček, 30 mechu“). Po třetí etapě **oslava**: „Hnízdo v lípě je
  postavené!“, obrázek nového místa s jiskřičkami, krátký fakt a pravidlo (jeden tvor v hnízdě, společný seznam péče), tlačítka
  **Podívat se** (posun do nového hnízda) a **Vložit vejce (N)** / **Koupit vejce**.
- **Přepínání mezi hnízdy** (rozšíření cedulky a posunu z oddílu 16; od 1. 12. 2026): vpravo nahoře jsou pod sebou **stejně velké
  čtvercové cedulky všech ostatních míst** (pořadí Dub → Lípa → Skála → Krmítko jako tečky) s obrázkem tvora, který tam bydlí (prázdné
  hnízdo: výřez místa), a zlatou tečkou v rohu, když tam dnes něco čeká (název místa v aria-label a title). Mezi místy jde i **přejet
  prstem** (i myší): obrazovka jde za prstem (jen transform), po puštění za čtvrtinou šířky nebo švihem dojede na sousední místo, jinak
  se vrátí; na kraji pořadí jen pružně cukne. Tah se rozhodne po 10 px (svisle = posouvání stránky, scéna má touch-action: pan-y), netýká
  se cedulek a tlačítek ani tažení věcí z inventáře, klepnutí na tvora po přejetí se zahodí; při „omezit pohyb“ se místo přepne hned.
  Bublina „Pamatuju si“ je vlevo nahoře ve scéně, končí před cedulkami a pod štítky; spící tvor „mumlá ze spaní“. Posun obrazovky jde směrem podle pořadí míst (1,4 s, jen transform, klepnutí přeskočí, při „omezit pohyb“ hned).
  S více hnízdy jsou pod scénou **tečky** (kde hráč je, jen obrázek) a dub má popisek „Dub“, jinak zůstává „Hnízdo“ (hráč s jedním
  hnízdem nic nového nevidí). Nadpis prázdného hnízda a záhlaví aplikace říkají „Hnízdo v lípě“, „Hnízdo ve skále“. Zpět (šipka
  vlevo nahoře) z lípy, skály i krmítka vede do dubu; Soví les jde ze všech míst (z dubu přechodem s kamerou, odjinud posunem).
- **Řádek na Dnes** se všemi hnízdy (`homeView.homes`, `nest-ui.js` `multiRow`): obrázek prvního tvora a v rozích malí ostatní,
  „Hnízda · Pírko, Lístek a vejce“, jeden **společný seznam** „Co dnes potřebuje 3/11 · dub, skála“ (kde ještě něco čeká), jinak „Na dnes
  hotovo“, případně „prázdné hnízdo: lípa“; vede tam, kde čeká péče či líhnutí, jinak do prázdného hnízda. Hráč jen s jedním hnízdem
  (a krmítkem) vidí řádek jako dřív.
- **Inventář a potřeby** platí pro tvora v hnízdě, kde hráč právě je (`care`, `cure`, `boost`, `hatch`, `careExtra`, `learn` mají
  parametr místa). Denní balíček za Kvíz dne dá dečku za každé vejce, lék každému nemocnému a lampičku každému mladému tvorovi ve všech
  hnízdech (zásoba je společná). Každé hnízdo se zdobí zvlášť (lípa a skála berou pozice ozdob z dubu, dutina je na stejném místě).
- **Vejce ze skladu** jde do **kteréhokoli prázdného postaveného hnízda**: v prázdném hnízdě „Ze skladu“ vloží vejce přímo tam;
  Tržnice › Sklad › „Do hnízda“ s více prázdnými hnízdy nabídne okno **Do kterého hnízda?** (obrázek místa, „Volné“), jinak rovnou.
  Vejce z Tržnice a Novoroční vejce jdou do prvního prázdného hnízda (dub, lípa, skála), jinak do skladu. `moveToNest(…, target)`.
- **Soví les › Do hnízda** nabídne volné hnízdo: jedno volné rovnou, víc volných (nebo výměna s dospělým) okno s výběrem místa;
  `bringHome(…, target)` a `canBringHome(state, id, place)`. Do nepostaveného hnízda ani do krmítka sova nejde.
- **Strážce hnízda a parťák**: strážce hlídá **všechna hnízda** (talent jde, když je mládě nebo vejce v kterémkoli; jeden společný
  rytmus, víc hnízd dárky nezrychlí, dárek jde do společné zásoby) a nosí chomáček vlny na stavbu. Parťák (nápověda v tréninku) je dál
  vybraný dospělý z lesa, jinak první vylíhnutý tvor v pořadí míst; kapky ze správných odpovědí dostanou všichni vylíhnutí tvorové doma.
- **Oprava stavu** (`resolveNest`): tvor v nepostaveném hnízdě (poškozený stav, starší zařízení) uhne jako při sloučení (vejce do
  skladu, mládě k babičce, dospělý do lesa); v každém místě nejvýš jeden tvor.
- **Uložení verze 7**: jediné nové pole `bd` (postavené etapy), materiál jsou běžné předměty v odměnách `g`, nic se nepřepočítává.
  **Sloučení zařízení**: etapy z obou zařízení se sjednotí (dřívější den), materiál za etapu se počítá z etap, takže etapa postavená
  na dvou zařízeních se zaplatí jednou; tvor, kterého starší aplikace (bez lípy a skály) uložila do skladu se stejným časem přesunu,
  se vrátí do svého hnízda; dva tvorové v jednom hnízdě se rozdělí bez ztráty. Účet dál přes `bonus-sync.js`, **schéma databáze
  se nemění**.
- **Vývojář** (Víc › Vývojář › Stavba hnízd): Postavit (rozestavěné hnízdo hned celé, materiál zdarma), Zbourat poslední, +50 materiálu.
- **Telefon**: Hnízdo, lípa, skála, okno Stavba, oslava a výběr hnízda se vejdou bez posouvání na 360×640 i 390×780, světle
  i tmavě; animace jen transform a opacity (posun obrazovky, vyskočení materiálu, jiskřičky, mlha řídne prolnutím), při „omezit
  pohyb“ se nic nehýbe. Vánoční ozdoby mají světýlka i kolem dutiny lípy a výklenku skály (`LIGHTS.lipa`, `LIGHTS.skala`).
- **Tip Mudrlanta**: Stavba dalších hnízd.

## 24. Styly karet: padání, vzácnosti a leštění (30. 11. 2026)

Hráč schválil systém padání a vylepšování stylů sběratelské karty podle návrhu `system-karet.md` (logika `nest-cards.js`, napojení
`nest.js` „Oddíl 24“, kreslení stylů 6–30 `nest-card-styles.js`, okna `nest-cards-ui.js` a `nest-ui.js`, styly `src/input.css`,
testy `tests/nest-karty.test.js` a `tests/e2e-nest-karty.test.js`). Styl je jen vzhled: nic nepřidává, v soutěžích nehraje roli,
nekupuje se a nic se neztrácí.

- **Mudrlant na rubu** (přání hráče 6. 12. 2026): logo uprostřed rubu má pevnou barvu obleku sladěnou s rubem, ne barvu z Nastavení
  (`Cards.BACK_LOGO`, `backOf(tier).logo`, obrázek s `data-keep`, look-robes.js ho nepřebarví): Základní vínová, Obyčejná černá,
  Neobvyklá zelená, Vzácná modrá, Epická fialová, Legendární zlatá, Extrémně vzácná růžová, Neuvěřitelně vzácná bílá, Mega vzácná
  fialová, Luxusní zlatá.
- **30 stylů** podle návrhů 1–30 (styly 1–5 v `nest-card.js`, 6–30 v `nest-card-styles.js`, kreslí se plátnem 1080 × 1512 ze
  skutečných dat tvora; CSS efekty návrhů napodobuje plátno: šum a zrno, rastr novin, plakátování linorytu, křížkový steh, lavírování,
  rozmazání skla, Voroného vitráž a mozaika, hologram s barevným posunem, ražba, záře). Nová písma (Abril Fatface, Old Standard TT,
  Kalam, Patrick Hand, Shantell Sans, Bebas Neue, Playfair Display, UnifrakturMaguntia, Lilita One, JetBrains Mono, Fredoka, Comfortaa,
  Dancing Script, Chakra Petch, Rubik) jsou nezměněná woff2 z Google Fonts pod SIL OFL 1.1 (`licence.html`, `licence.js`,
  `fonts/OFL.txt`) a načtou se jen pro styl, který se právě kreslí.
- **Mega vzácná (1. 12. 2026, přání hráče)**: nová nejvyšší, 9. vzácnost s 5 styly 31–35 (`nest-card-mega.js`): **Kosmická
  mlhovina** (temný kovový rám se zářícími souhvězdími, průhled do vesmíru se spirální galaxií; výrazně jiná než 29 Kosmický klenot:
  žádné zlato ani planety), **Zrcadlový labyrint** (stříbrný rám, nekonečné odrazy), **Bouřkové nebe** (tvor na vrcholu skály nad
  mraky, blesky, kované stříbro s bouřkovými krystaly), **Duhový vodopád** (tvor na mechové skále pod vodopádem s duhou, rám z mechu,
  květin a perel) a **Strom života** (zlatý strom, kořeny a větve tvoří rám, drahokamy místo plodů). Pozadí s rámem a ornamenty jsou
  malované podklady z ElevenLabs (`icons/karty/mega-*.webp`, 1080 × 1512, prompty `docs/OBRAZKY.md` oddíl 58, načtou se líně, ne
  v předem ukládaných souborech `sw.js`); tvora, duhový štítek Mega vzácná, jméno, vlastnosti (hvězdy, kosočtverce, blesky, perly,
  drahokamy), talent a obor kreslí plátno přes ně na panelech, jako u ostatních stylů. Šance: běžná sova **1 : 20 000** (0,005 %),
  vzácná sova 1 : 5 000, super tvor 1 : 2 500, vzácná barva 1 : 1 250, třpytivá barva či vzor 1 : 333 (0,3 %); ubrala se jen
  Extrémně vzácné (0,08 → 0,075, 0,3 → 0,28, 0,7 → 0,66, 1,2 → 1,12, 3,5 → 3,2), ostatní vzácnosti beze změny, každý sloupec 100 %.
  Okno Šance ukáže malé šance na tisíciny a „1 : 20 000“ (`CardsUi.odds`). **Pojistka na ni neplatí, leštěním nejde.** Štítek je
  duhový přechod (`.hn-tier-mega`). **Odhalení** je nejdramatičtější: po klepnutí karta potemní, za tmou se otočí, vybuchne duhové
  světlo, pak duhové paprsky, jiskry a duhový nápis MEGA VZÁCNÁ (`.hn-reveal-dark`, `.hn-reveal-burst`, jen transform a opacity, při
  „omezit pohyb“ jen prolnutí). **V okně karty** (vrstvy nad plátnem): galaxie se pomalu otáčí a hvězdy v rámu blikají, přes zrcadla
  přejíždí odlesk, občas blikne blesk a krystaly jiskří, voda teče a duha se třpytí, listí se třpytí a drahokamy pulzují; sdílený
  PNG je statický se statickými jiskrami. Vývojář je vybere v mřížce stylů a ukáže v odhalení jako ostatní.
- **Víc stylů v každé vzácnosti (6. 12. 2026, přání hráče)**: 30 nových stylů kreslených jen kódem (žádný obrázek, žádné kredity),
  čísla 46–75 (36–45 mají vaječné styly). Základní 46–50 jsou další scény jediné šablony Základní v `nest-card-styles.js` (Hory,
  Moře, Sníh, Pole, Noc). Ostatní jsou v `nest-card-more.js` se společnou kostrou (štítek vzácnosti, okno nebo záře tvora, jméno,
  podtitul, dva panely s vlastnostmi a talentem): Obyčejná 51–55 Modrotisk, Kostkovaný ubrus, Origami, Školní tabule, Lidový ornament;
  Epická 56–60 Kaleidoskop, Neonová noc, Modrý porcelán, Paví pera, Papírové lucerny; Legendární 61–65 Opál, Smaragdová fólie,
  Ohňostroj, Zlatý list, Duhový hranol; Extrémně vzácná 66–70 Lávový proud, Svítící hlubina, Ledovcová jeskyně, Korálový útes,
  Fata morgána; Neuvěřitelně vzácná 71–75 Černá díra, Zatmění Slunce, Supernova, Prstence Saturnu, Kometa. Nové Extrémně
  a Neuvěřitelně vzácné styly mají v okně živou vrstvu `glint` (jiskry v rozích a u tvora, občas přejede lesk). Počty stylů:
  Základní 5 → 10, Obyčejná 5 → 10, Neobvyklá 5, Vzácná 4, Epická 3 → 8, Legendární 3 → 8, Extrémně vzácná 3 → 8, Neuvěřitelně
  vzácná 2 → 7, Mega vzácná 5. Šance vzácností se nemění, styly uvnitř vzácnosti mají stejnou šanci; Album stylů je bere z tabulky.
- **Luxusní (6. 12. 2026, přání hráče)**: samostatná nejvyšší, 10. vzácnost (id `luxus`) s 10 styly 76–85 (`nest-card-luxus.js`):
  **Černý chrom, Zlato, Stříbro, Platina, Obsidián, Perleť, Růžové zlato, Karbon, Mramor se zlatem, Titan**. Střídmé a minimalistické,
  bez postav a figur: fotografický podklad materiálu (`icons/karty/luxus-*.webp`, `docs/OBRAZKY.md` oddíl 64, vlastní sada
  promptů, ne kreslený styl her; načte se líně), dvojitý vlasový rám s kosočtverci v rozích, nahoře LUXUSNÍ a název materiálu
  (Cinzel), tvor s měkkým stínem, jméno kovovým přechodem (Cormorant), jemný panel s vlastnostmi jako kovové kosočtverce, talentem
  a oborem. Šance **0,01 % (1 : 10 000) u každého tvora stejně**; ubralo se jen 0,01 z nejběžnější vzácnosti sloupce (Základní
  55 → 54,99, 35 → 34,99, 20 → 19,99, 10 → 9,99, u třpytivé Obyčejná 5 → 4,99), ostatní vzácnosti beze změny, každý sloupec 100 %.
  Pojistka na ni neplatí, leštěním nejde. Štítek šampaňský kovový přechod (`.hn-tier-luxus`). **Rub**: černý klavírní lak se
  zlatými vločkami (`icons/textury/karta-rub-luxus.webp`, č. 2016) s pomalejším třpytem. **Odhalení** je schválně elegantnější
  a tišší než u Mega vzácné: žádné paprsky, déšť ani stoupající jiskry; karta při otočení potichu ztmavne (`.hn-reveal-hush`), přes
  líc pomalu přejedou dva kovové odlesky (`.hn-reveal-sheen`) a nápis LUXUSNÍ má kovový přechod; při „omezit pohyb“ jen prolnutí.
  V okně karty živá vrstva `lux`: široký a úzký kovový odlesk přejedou jednou za devět vteřin (při „omezit pohyb“ klidný šikmý lesk).
  **Další cesty k Luxusní kartě (6. 12. 2026, rozhodnutí majitele)**, logika `nest.js` (oddíl 24, `settleLux`, `useLux`), pravidla
  `nest-cards.js` (`LUX_ALBUM`, `LUX_PACK`, `luxStyle`, `packLux`, `c.kr.x`), okna `nest-cards-ui.js` (`luxLineHtml`, `luxGiftHtml`,
  `luxPickHtml`) a `nest-ui.js` (`openLuxGift`, `openLuxPick`, `openReveal` s `lux`), testy `tests/nest-karty.test.js`,
  `tests/nest-balicek.test.js`, `tests/e2e-nest-album.test.js`, `tests/e2e-nest-balicek.test.js`:
  - **Milník Alba stylů: 50 objevených stylů** = jednorázová luxusní karta. Počítají se objevené styly v Albu stylů (`state.ka`
    a karty tvorů, i vaječné styly a vyleštěné styly karet vajec a fází), **luxusní se nepočítají** (`Cards.albumLuxCount`);
    dosažitelných je 91 (`Cards.ALBUM_REACHABLE`: 65 neluxusních běžných a 26 neluxusních vaječných stylů). Udělí se při usazení
    pod idempotentním klíčem `lux|album50` (`state.lx['lux|album50'] = { d }`). Hnízdo ji jednou oslaví (okno s rubem Luxusní
    a pomalým kovovým odleskem, „Objeveno 50 stylů karet!“, tlačítka Později a Vybrat tvora; `n: 1` = ohlášená). Hráč pak vybere
    **jednoho dospělého tvora** (doma i v lese, ne vzpomínku; po 6 na stránce, bez posouvání okna), styl se **vylosuje** ze semínka
    a klíče, přednostně luxusní styl, který hráč ještě nemá (výběr stylu by byl další okno navíc). Karta se tvorovi přidá do sbírky
    stylů (`c.kr.x = [{ k: 'lux|album50', d, s }]`), nasadí se a odhalí stejně jako Luxusní z losu (rub, ztmavnutí, kovový odlesk);
    místo šance věta „Odměna za 50 objevených stylů karet.“ Když hráč dá Později, v Albu stylů čeká tlačítko „Luxusní karta čeká:
    vyber tvora“. Do milníku ukazuje Album stylů pod počtem řádek s tenkým kovovým ukazatelem „Objeveno 37 z 50: pak luxusní karta“.
  - **Sloučení zařízení**: záznam `lx` se sjednotí (udělená jen jednou); použitá vyhrává nad nepoužitou; když ji dvě zařízení použila
    u různých tvorů dřív, než se potkala, platí dřívější den, pak menší id tvora, a u druhého tvora karta zmizí (`luxReconcile`: styl
    zmizí ze sbírky, pokud ho karta nemá odjinud, a nasadí se nejvzácnější zbylý styl). Tvor, který přišel jako dárek (`dr`), si svou
    luxusní kartu nechá. Viděné odhalení na kterémkoli zařízení = viděné.
  - **Balíček karet: každá karta s šancí 1 %** (`LUX_PACK = 0,01`, tedy asi 5 % balíčků) nese luxusní styl. Los je ze semínka, klíče
    balíčku a pořadí karty (`packLux`) při udělení a uloží se do balíčku (`bal.x`: pořadí karty → styl), takže se nedá přelosovat
    a starší balíčky ho nemají. Líc karty má tmavé pozadí s kovovým rámečkem a štítek „Luxusní karta“, po otočení přes ni pomalu
    přejede kovový odlesk (`.hn-pack-lux`); pod kartami „Luxusní karta! Když si tohoto tvora vybereš, dostane ji v dospělosti.“,
    ve výsledku „V dospělosti dostane luxusní kartu.“ Vejce ani mládě kartu nemá (vejce běžného tvora kartu vejce nedostává, proto
    až v dospělosti): když tvor z balíčku (`packId`) dospěje, dostane k běžné kartě za dospělost i luxusní kartu (klíč
    `lux|bal|<klíč balíčku>`), ta se nasadí a po okně Dospělost odhalí s větou „Luxusní karta z balíčku karet.“ Od Sbírky karet
    (oddíl 32) je luxusní karta balíčku navíc hned po otevření ve Sbírce karet jako luxusní karta toho druhu (všech 5 karet balíčku).
  - **Styly ze Sbírky karet** (oddíl 32, karty z balíčků bez živého tvora) jsou taky objevené styly: počítají se do Alba stylů
    i do milníku 50 stylů; v kapse Alba stylů je pak karta ze sbírky.
- **10 vzácností stylů**: Základní, Obyčejná, Neobvyklá, Vzácná, Epická, Legendární, Extrémně vzácná, Neuvěřitelně vzácná, Mega vzácná, Luxusní. Zařazení
  stylů je **jediná tabulka `STYLE_TIER`** v `nest-cards.js` (id stylu → vzácnost, číslo návrhu v komentáři). Přesun stylu = přepsat
  řádek; šance platí pro vzácnost, uvnitř vzácnosti mají styly stejnou šanci, nápisy vzácnosti na kartách (Hologram, Ražba, 26–30) se
  berou z tabulky. Prázdná vzácnost (kdyby tabulka přesunula všechny její styly) předá šanci nejbližší nižší.
- **Šance podle vzácnosti tvora** (`CLASSES`, každý sloupec 100 %): sova běžná 55/25/12/5/2,3/0,6/0,08/0,02, sova vzácná
  35/28/20/10/5/1,6/0,3/0,1, super tvor v běžné barvě 20/25/25/16/9,5/3,6/0,7/0,2, vzácná barva 10/18/25/24/15/6,5/1,2/0,3,
  třpytivá barva či vzor 0/5/20/30/25/15/3,5/1,5 (od 1. 12. 2026 s Mega vzácnou: sova běžná 55/25/12/5/2,3/0,6/0,075/0,02/0,005,
  sova vzácná 35/28/20/10/5/1,6/0,28/0,1/0,02, super tvor 20/25/25/16/9,5/3,6/0,66/0,2/0,04, vzácná barva
  10/18/25/24/15/6,5/1,12/0,3/0,08, třpytivá 0/5/20/30/25/15/3,2/1,5/0,3). Od 6. 12. 2026 přibyl 10. sloupec Luxusní 0,01 a první nenulová vzácnost každého sloupce je o 0,01 menší. Okno karty (tlačítko Šance) je ukáže pro daného tvora, nic není skryté.
- **Kdy karta padne**: jednou, když tvor dospěje (los `d`, styl se nasadí), druhý los za **milník** (Pouto 5 nebo obor ★★★ Mistr, los
  `m`, nejvýš jednou; hráč při odhalení vybere Nasadit, nebo Ponechat dosavadní). Los je ze semínka hráče a id tvora (stejný na všech
  zařízeních, nejde přelosovat). Vzpomínky a mláďata se nelosují; mládě má do dospělosti náhled v jednom ze Základních stylů.
- **Dospělí z doby před kartami** (rozhodnutí podle `system-karet.md`: „jeden los, stejná pravidla“): dostanou jeden los `g`. Navíc jim
  zůstane dosavadní výchozí styl podle vzácnosti (sova list, super tvor čokoláda, vzácná barva souhvězdí, třpytivá a vzory fólie),
  protože ho hráč už viděl a sdílel, a karta nosí vyšší z obou. Kdo už milník má, dostane i druhý los hned. Takové karty se neodhalují
  okny (při prvním otevření Hnízda by jich přišla řada), ale jednou krátkou zprávou; najdou se v Albu sbírky.
- **Pojistka proti smůle** (od 1. 12. 2026 se hráči nevysvětluje, mechanika platí dál): počítadlo losů hráče ze všech tvorů. Nejpozději každá 8. karta je
  aspoň Vzácná, každá 25. aspoň Epická (šance nižších vzácností se přičtou zaručené); na tři nejvyšší vzácnosti (Extrémně,
  Neuvěřitelně a Mega vzácná) pojistka není. Los, kterému
  pojistka pomohla, má značku `p` (okno ji nezmiňuje).
- **Odhalení** (přání hráče 1. 12. 2026, `nest-reveal.js` fáze, `nest-cards-ui.js` `revealHtml`, `src/input.css` `.hn-reveal`):
  karta **přiletí rubem své vzácnosti** (s logem Mudrlanta v medailonu), takže rub vzácnost napoví už při příletu (přání hráče
  1. 12. 2026). Devět rubů `icons/textury/karta-rub-<id vzácnosti>.webp` (`docs/OBRAZKY.md` oddíl 61, č. 1960–1968) má s vyšší
  vzácností dražší materiál a bohatší ornament v barvě vzácnosti: Základní prostá lepenka, Obyčejná světlé plátno s cínovými rohy,
  Neobvyklá zelené plátno s mosaznými rohy, Vzácná modrý samet se stříbrnou výšivkou, Epická fialová s ametysty, Legendární tmavě
  rudá kůže se zlatou ražbou, Extrémně vzácná růžová perleť se zlatem a drahokamy, Neuvěřitelně vzácná opál s hvězdami, Mega
  vzácná duhová mlhovina se stříbrným rámem. Rub vybírá jediná funkce `Cards.backOf(tier)` (`nest-cards.js`: id, třídy
  `hn-card-back hn-card-back-<id>`, cesta); od Legendární se rub jemně třpytí (`.hn-card-back-shine`, přejíždějící lesk, jen
  transform a opacity, při „omezit pohyb“ stojí). Obrázky se načtou až s rubem (nejsou v předběžném seznamu `sw.js`); starý
  společný rub `karta-rub.webp` (oddíl 55) zůstává jako náhrada pro neznámou vzácnost. Vývojář vidí všech 9 rubů v nástrojích
  karet (řádek Ruby karet podle vzácnosti) a v ukázce odhalení stylu každé vzácnosti.
  Karta se **třese a září** v barvě vzácnosti s rostoucí intenzitou (Základní až Neobvyklá 1,2 s, Vzácná a Epická 1,6 s, od Legendární
  2,1 s) a pak se **sama otočí**. Při otočení záblesk a rozlet jisker z prostředku karty; od Vzácné točící se paprsky; od Legendární
  pomalejší dramatičtější otočení s nadzvednutím (1,5 s), velký záblesk a stoupající jiskry; u dvou nejvyšších vzácností navíc
  **déšť jisker** (Extrémně vzácná zlatý, Neuvěřitelně vzácná duhový) a nápis vzácnosti. **Klepnutí urychlí**: během příletu a záře
  kartu hned otočí, během otočení ho zrychlí. Otočení počká na nakreslený líc (nejdéle 4 s). Fáze jsou v `data-phase` (fly, charge,
  flip, done), animace jen transform a opacity; při **„omezit pohyb“** karta nepřiletí ani se netřese, rub chvíli stále září a pak
  se rub a líc prolnou. Navazuje na proměnu tvora (`nest-promena.js`, oddíl 26): nejdřív proměna, pak okno Dospělost s odhalením.
  Pod kartou styl, vzácnost a „Šance na tuto vzácnost byla X %“, tlačítka Do alba a Karta (u milníku Nechat starou a Vzít novou).
- **Leštění** (tlačítko Vyleštit u karty): o jeden stupeň nad nejvyšší vzácnost, kterou karta má (od Základní až po Legendární), za
  peříčka (→ Obyčejná 20, → Neobvyklá 40, → Vzácná 80, → Epická 150, → Legendární 300) **a úkol**: 3 dny se správnou odpovědí v kvízu,
  kdy je tvor doma nebo parťák (`c.kr.q`, zapisuje `Nest.note`). Nejvýš jednou za 7 dní. Hráč vybere ze **tří stylů** cílové vzácnosti
  (nejdřív ty, které karta ještě nemá, pořadí ze semínka) s náhledy karty tvora v každém z nich, výsledek je jistý. Extrémně,
  Neuvěřitelně a Mega vzácné styly se leštěním nezískají. Peříčka se nevracejí, nic se nerozebírá.
  **Od 6. 12. 2026 se leští i karta vejce a karty fází** (oddíl 30, `Cards.polishExtraInfo`, `Nest.polishExtra`): stejná pravidla
  (o stupeň výš, nejvýš Legendární, stejné ceny, úkol 3 dny, nejvýš jednou za 7 dní, výběr ze tří s náhledy), ale **každá karta má
  vlastní úkol a odpočet** (`c.ke.<druh>.q` a `.l`). Správná odpověď se zapíše do úkolu všech karet tvora najednou.
- **Okna pro nováčka (1. 12. 2026)**: Šance je jen nadpis, věta „Když tvor dospěje, dostane kartu. Čím vzácnější tvor, tím větší
  šance na vzácnou kartu.“ a tabulka. Vyleštit: „Karta dostane vzácnější styl. Vyber si jeden ze tří.“, „Potřebuješ N peříček (máš M)
  a splněný úkol.“, úkol jen jednou („Úkol: 3 různé dny správně odpověz v kvízu, zatímco je tvor v hnízdě nebo je tvůj parťák
  (hotovo 0 z 3).“) a když tlačítko nejde, jedna věta proč („Zatím nejde: další leštění půjde za 3 dny, úkol ještě není hotový
  a chybí 260 peříček.“; `polishInfo` vrací `wait` a `short`). Žádné věty o pojistce, „styl je jen vzhled“ ani „peříčka se nevracejí“.
  Druhý los se v odhalení jmenuje „Karta navíc“ s tlačítky Nechat starou a Vzít novou.
- **Animace leštění** (`polishFxHtml`, `openPolishFx`): po vyleštění se stará karta zaleskne pruhem světla a zvedne, přetočí se na
  nový styl, záblesk v barvě nové vzácnosti, stoupající jiskry (u Legendární i paprsky) a druhý lesk přes novou kartu; pak styl
  a Hotovo. Jen transform a opacity, při „omezit pohyb“ se karty prolnou. Paprsky a záblesk ořízne obal `.hn-card-clip`, okno se
  nikdy neposouvá do strany (hlídá e2e kontrola, že nadpis ani karta nepřesahují viewport).
- **Póza tvora na kartě** (`c.kr.o`, `Cards.poseOf`, 1. 12. 2026): další náhodná vlastnost karty ze semínka hráče a id tvora (stejná
  na všech zařízeních), uloží se při usazení (i zpětně u dřívějších karet), leštění ji nemění, sloučení ji zachová a jde s kartou do
  účtu i při budoucí výměně. Nezávislé kombinace: oči otevřené asi 88 %, zavřené (`zavrene`) 10 %, mrknutí (`mrk`) 2 %; moment 5 %:
  roztažená křídla (vrstva `-kridla`), u druhů bez křídel šťastné (`stastne`) nebo velké lesklé oči (`velke`); zrcadlově 15 %;
  navíc levné zvláštnosti bez nových obrázků: větší tvor 8 % a mírný náklon 6 %. `nest-card.js` složí tělo, výraz a křídla do
  jednoho obrázku (`posedBody`), takže pózu kreslí všech 30 stylů, náhledy, album, leštění i sdílené PNG; prskavka želvičky je
  součástí obrázku a zrcadlí se s ním. Okno karty ukáže jednu větu jen u vzácných póz („Mrká na tebe! Taková karta je vzácná.“,
  „Roztáhl křídla! Taková karta je vzácná.“). Dřív karta kreslila vždy šťastné oči ^ ^, hráč to vnímal jako zavřené oči.
  **Opravy 1. 12. 2026** (hlášení z ukázky odhalení, Kostlivý dráček): mrknutí se kreslilo s oběma očima otevřenýma, protože vrstva
  `-mrk` je jen jedno pootevřené oko, které se klade přes zavřené oči (`scripts/hnizdo-art.py` WINK); karta teď skládá tělo, zavřené oči
  a přes ně `-mrk` (`cardData` `eyes` + `wink`). „Větší tvor“ zvětšuje kolem spodku tvora a jen tolik, aby tvor i s rohy, chocholem,
  křídly, náklonem a zrcadlením zůstal v obrázku s okrajem 2 % (`nest-card.js` `poseFit` podle obrysu tvora), takže ho okno žádného
  stylu neusekne; tvor až po horní okraj obrázku (pštros) se nezvětší. Hlídá to e2e test s kontrolou pixelů ve všech 30 stylech.
- **Vývojář** (panel Vývojář v Hnízdě, vše jde vrátit přes Vrátit můj postup): Barva tvora (mřížka tvora v barvách a vzorech druhu,
  `devColor`, mladý „Dospělý v této barvě“; styl karty a album zůstanou), Karty (libovolnému tvorovi z hnízda, lesa i krmítka
  kterýkoli z 30 stylů z mřížky náhledů podle vzácnosti `devCard`, Vyleštit hned bez peříček, úkolu a čekání `devPolish`, póza
  a zrcadlení `devPose`, ukázka odhalení pro zvolený styl bez uložení).
- **Styly karty** (tlačítko Styly N): všechny styly, které karta kdy měla, klepnutím se nasadí.
- **Sběratelské album** (přání hráče 1. 12. 2026, `nest-binder.js`): **Album sbírky** (Hnízdo › Víc) i **Album stylů karet** vypadají
  jako skutečné album. Kožené desky (`icons/textury/textura-kuze.webp`), list papíru (světle pergamen, tmavě tmavý list) s dírkami
  u hřbetu a průhledné kapsy s leskem fólie; v nich skutečné malé karty nakreslené kódem hry (`nest-card.js`) v jejich stylu a póze,
  se zaoblenými rohy a stínem, u Vzácné a vyšších vzácností jemný třpyt (přejíždějící lesk a blikající hvězdička). List má 3 × 3
  kapes, když se karty vejdou skoro stejně velké jako při 2 × 3, jinak 2 × 3 (na hodně nízkém okně 2 × 2); výška alba se dopočítá,
  aby se okno vešlo bez posouvání. **Pořadí** v Albu sbírky: tvorové v hnízdech (i krmítko a čekající), pak Soví les, pak
  vzpomínky (i vypuštění), uvnitř podle vylíhnutí; v Albu stylů objevené styly od nejvzácnějších. **Jen objevené**: žádné siluety
  ani „X z Y“, prázdné kapsy na konci posledního listu jsou jen fólie. Nad albem jeden řádek (Objeveno druhů a barev N, kolik karet
  je odkud; v Albu stylů počet a nejvzácnější vzácnost). **Listování** šipkami, tažením prstem nebo myší do strany a klávesami
  (šipky, Page Up/Down): list se otočí kolem hřbetu (jen transform a opacity, další listování rozpracované otočení hned dokončí),
  při „omezit pohyb“ se listy prolnou. **Klepnutí** kartu vyjme z kapsy a zvětší (doletí z místa kapsy doprostřed), prstem nebo
  myší se dá otáčet (viz Otáčení karty); u nejvzácnějších stylů běží animované vrstvy. Tlačítka Do alba
  (i Escape a klepnutí vedle) a Karta (okno karty se sdílením, styly a leštěním; v Albu stylů ve zvoleném stylu). Styl, který
  už žádný tvor nemá, ukáže rub karty své vzácnosti (pokud ho nemá karta ve Sbírce karet). **Dvě záložky** Alba sbírky (6. 12. 2026):
  Mí tvorové (všechno výše) a Sbírka karet (karty z balíčků, oddíl 32). **Výkon**: malé karty se kreslí líně jen pro viditelný list a pak tiše pro další, jedna po
  druhé s pauzou (`requestIdleCallback`), zmenšené na velikost kapsy jako WebP; mezipaměť (nejvýš 160 karet) vydrží mezi otevřeními
  alba, klíč obsahuje záznam tvora, takže se změněná karta překreslí.
- **Otáčení karty** (přání hráče 1. 12. 2026: „přidej možnost si s kartou jen tak otáčet, aby byl dojem, že je trojrozměrná“,
  `nest-tilt.js`, `src/input.css` `.hn-spin-*`): velká karta se chová jako skutečný předmět. Kde: **vyjmutá karta v albu**
  (`Tilt.zoom`), **okno karty** (náhled `[data-card-box]` obalí `Tilt.wrap`) a **odhalená karta** až po dokončení odhalení
  (`Tilt.reveal` čeká na `data-phase="done"`, ať nic neruší přílet, záři ani otočení). Malé karty v kapsách alba ne.
  Tažení prstem nebo myší kartu volně otáčí kolem svislé i vodorovné osy (otočení se skládá jako čtveřice, takže karta jde vždy za
  prstem, i když je už natočená; přes celou šířku karty asi o 180°), po puštění jemně **doběhne** (setrvačnost, zpomaluje se).
  Přes 90° je vidět **rub** (stejný jako v odhalení: `karta-rub.webp` s logem, v odhalení i s rámečkem vzácnosti), mezi lícem
  a rubem tenká **hrana** ze 6 vrstev (`translateZ`, tloušťka asi 1,6 % šířky karty, 3 až 7 px) a po líci i rubu se podle úhlu
  posouvá **odlesk**. **Dvojklepnutí** nebo kulaté tlačítko v pravém dolním rohu (ukáže se, jen když je karta natočená víc než o 20°)
  kartu plynule vrátí čelem. Tip pro nováčka „Kartou můžeš otáčet prstem“ (s myší „myší“) leží jako malý štítek dole na kartě,
  takže se vejde všude bez posouvání; zmizí po prvním otočení a pak už se neukáže (`localStorage` `mudrlant.nestSpinTip`).
  Jen transform a opacity, hodnoty přes `style.setProperty` (CSP). `touch-action: none` jen na otáčené kartě: listování albem
  tažením i posouvání stránky zůstává, otáčí se jen vyjmutá karta. **„Omezit pohyb“**: jen náklon do ±15° přesně za prstem, bez
  setrvačnosti, bez dobíhání a bez animovaného návratu (dvojklepnutí kartu narovná hned). Důvod: velké otáčení celé plochy
  a dobíhání po puštění je přesně pohyb, který lidem citlivým na pohyb vadí; malý náklon pod prstem je přímá odezva na dotyk
  a pocit trojrozměrné karty (hrana, odlesk) zůstane. Hlídá `tests/e2e-nest-otaceni.test.js` (360×640 a 390×780, světle i tmavě).
- **Animace nejvzácnějších stylů** (Polární záře, Jantar, Geoda, Kosmický klenot, Sluneční koruna a Mega vzácné 31–35): v okně karty se plátno nakreslí bez
  pohyblivých prvků a nad ním běží vrstvy (`.hn-live`: vlnící se záře, lesk a bublinky, blikající jiskry, planety na drahách, otáčející
  se paprsky, stoupající uhlíky; jen transform a opacity, při „omezit pohyb“ stojí). Sdílení a stažení je vždy statický PNG.
- **Data** (`c.kr`, `nest-cards.js` clean a merge): `s` styly karty (styl → den), `r` losy `{ k, d, s, t, p }`, `l` leštění, `q` dny
  úkolu, `v` kolik losů hráč viděl odhalit, `wa` kdy hráč naposledy zvolil styl (`c.card`). Album stylů hráče `ka` (styl → den) zůstane,
  i když tvor odejde. **Sloučení zařízení** nic neztratí: styly a dny úkolu sjednocené, losy po druzích (stejné ze semínka), leštění
  sjednocená, viděné na maximum, nasazený styl z novější volby. Karta jde s tvorem do účtu (`bonus-sync.js`, schéma beze změny), takže
  budoucí výměna ji předá celou i se všemi dřívějšími styly.
- **Tipy Mudrlanta**: Styly karet (kdo má v lese dospělého), Album sbírky (album s kapsami, listování a vyjmutí karty).

## 26. Proměna do další fáze a nádechy barev od mláděte (1. 12. 2026)

Přání hráče: „Možná by vždycky měl hráč vidět ten přechod mezi jednotlivými stářími tvorů… aby tam byl ten efekt toho, že se změní, než
že přijde do hnízda a tam už je najednou tvor jiné barvy. A ty nádechy barev by se možná mohly trošičku projevit už i u mláděte.“
(Logika `nest.js` `growStep`, `markGrown`, `c.ps`, `fateOf`, `noteFates`, `omenOf`, `lookOf`, `colorInfo`; animace `nest-promena.js`,
napojení `nest-ui.js` `startMorph`; zajiskření `nest-album.js` `sparkle`; vzhled `src/input.css` `.hn-morph-*`, `.hn-omen-star`; obrázky
`scripts/hnizdo-barvy.py`; testy `tests/nest-promena.test.js`, `tests/e2e-nest-promena.test.js`.)

- **Kdy**: kdykoli tvor povyroste do další fáze (holátko → mládě → odrostlé mládě → dospívající → dospělý; u sov holátko → mládě →
  mladá sova → dospívající → dospělá), hráč při příštím pohledu na tvora v hnízdě v dubu, v lípě, ve skále či ve Vánočním krmítku
  uvidí proměnu, i když přijde až za několik dní. Líhnutí má vlastní animaci (holátko se zapíše jako viděné). Povyrostl-li tvor mezitím
  o víc fází, ukáže se od poslední viděné fáze: mezikroky rychle za sebou (asi za 1,2 s), poslední krok v plné délce. Při hlídání
  babičkou sovou (tvor spí) proměna počká.
- **Jak**: tvor se ukáže ve staré podobě (stará fáze se starým nádechem, velikost jako na konci té fáze), kolem naroste záře
  a kroužek točících se jisker, stará podoba se nadechne, zmenší a natáhne vzhůru a zmizí ve světle (kokon); z něj se vynoří nová podoba
  (nová fáze, nová barva) s pružným dosednutím, rozletí se lístky a jiskry. Nad hlavou se ukáže hláška v rodě tvora: „Povyrostl!“ /
  „Povyrostla!“ s názvem fáze („Odrostlé mládě“), v dospělosti s barvou „Je z něj Kostlivý dráček!“, „Je z ní Růžová slepice!“,
  „Je z něj Zlatý třpytivý robot Šroubek!“ (pod ní „Super vzácné“, u vzácné barvy „Vzácná barva“), bez barvy „Je z ní dospělá sova!“.
  Celkem asi 3,5 s. Jen transform a opacity (Web Animations), při „omezit pohyb“ jen prolnutí staré podoby do nové, záře a hláška.
  Klepnutí na scénu (i tlačítko Zpět) proměnu přeskočí a tvora přitom nepohladí; hláška pak ještě chvíli zůstane.
- **Návaznost**: proměna běží dřív než okno dospělosti a odhalení sběratelské karty (`busy`); ty se otevřou, až proměna skončí nebo ji
  hráč přeskočí. Nové vykreslení obrazovky běžící proměnu dokončí.
- **Uložení**: `c.ps` = poslední fáze, kterou hráč u tvora viděl (1–5). Zapíše se hned na začátku proměny (`Nest.markGrown`), takže se
  neopakuje ani po odchodu z obrazovky. Sloučení zařízení bere vyšší `ps` (proměna viděná na jednom zařízení se na druhém nezopakuje;
  když ji neviděl nikdo, ukáže se jednou). Starší uložení bez `ps` dostane fázi, kterou tvor má (bez proměny); dřívější záznam
  v `localStorage` (`mudrlant.hnizdo-faze`, jen záblesk) se už nepoužívá. Vývojářská změna fáze nahoru proměnu ukáže, dolů ne.
- **Nádechy od mláděte**: nádech běžné barvy, ke které se tvor kloní (`leanOf`), má už mládě (velmi slabě), odrostlé mládě (slabě)
  a dospívající (výrazně, jako dřív). Barva se během růstu může ještě změnit (pamlsky) a nádech to hned ukáže. Pro vzácné barvy,
  třpytivou a vzory jen nenápadná nápověda: hra ví, kam tvor míří (`fateOf` = `rollColor` ze semínka a id, jaká by barva byla, kdyby
  dospěl teď; počítá se při načtení a ustálení a drží jen v paměti, neukládá se). Míří-li ke **Rubínové či Ledové**, má jemný nádech té
  barvy (slabší než běžný) a info o tvorovi řekne jen „Má zvláštní jemný nádech, kdo ví, co z něj bude.“ Míří-li k **třpytivé či vzoru**,
  vypadá jako ostatní (nádech běžné barvy), jen občas tajemně zajiskří (dvě jiskřičky v obrysu tvora, jednou za asi 10–13 s; při
  „omezit pohyb“ slabá tečka; vzhled `druh~barva~jiskra`) a info o tvorovi přidá „Něco se v něm chystá.“ / „Něco se v ní chystá.“
  Holátko je vždy původní. Šance na barvy se nemění.
- **Obrázky**: předpočítané skriptem (`python3 scripts/hnizdo-barvy.py --phases=2,3`; fáze 4 vzácné `--phases=4
  --colors=rubinova,ledova`) pro všech 13 super tvorů, tělo, 5 výrazů (vč. pootevřeného oka) a křídla, 10 běžných a 2 vzácné barvy;
  náhled `--tints=soubor.png` (druh × barva × fáze 2–5). Zkoušel se i levnější nádech v CSS (barevná vrstva v masce scény s režimem
  míchání): obarví ale i oči, zobák, oheň fénixe a bříška a musel by se přidat všude, kde se tvor kreslí (scéna, řádek na Dnes, les,
  foťák, karta), proto zůstala hotová WebP. **Velikost**: `icons/hnizdo/barvy/` vzrostla asi z 18 na 38 MiB (limit testu 42 MiB).
  Hráč stahuje jen obrázky svého tvora v jeho dnešním nádechu (sada fáze a barvy asi 75 kB, do mezipaměti se ukládá až při použití),
  větší je jen nasazení na GitHub Pages; nižší kvalita WebP by ušetřila jen asi pětinu a viditelně zhoršila velké obrázky tvorů.
- **Tipy Mudrlanta**: Proměna tvora (kdo má Hnízdo) a v tipu Barevné pamlsky věta o nádechu už na mláděti.
- **Opravy 1. 12. 2026 ve stejné várce**: bublina tvora (pet reakce, „?“, „Hmpf!“) má vlastní třídu `.hn-speech` (dřív sdílela `.hn-say`
  s rámečkem „Pamatuju si“, jehož pozadí a pozice kreslily vlevo nahoře prázdný tmavohnědý obdélník) a posune se celá dovnitř scény
  (`part(..., { fit })`), ocas míří k hlavě; e2e kontrola u malého i velkého tvora na 360×640 a 390×780. Panel tvora pod Sovím lesem:
  jméno, druh a povaha mají celou šířku, tlačítka Dárek a Do hnízda (i Hotovo při stěhování) jsou pod nimi v jednom řádku, slovo
  se neláme uprostřed. Přetažení na tvora mají všechny karty zdarma (Pomazlit se, Pohladit znovu, Uspat znovu, miska s vodou,
  olejíček robota); e2e test přetáhne myší i prstem každý druh karty (jídlo, barevný pamlsek, péče, hračka, spánek, voda, Navíc,
  posilovač, babička sova, dečka a teplý kámen u vejce).

## 27. Barevné formy sov a Měsíční sova (1. 12. 2026)

Rozhodnutí hráče: obyčejné sovy (všech 13 druhů bez `kind`, tier `bezne` a `vzacne`) dostanou **přirozené barevné formy** a vzácnou
fantazijní **Měsíční** (stříbřitě bílá), aby barevné pamlsky měly smysl i pro začínající hráče se sovami. „Pořádně ale prozkoumej
fakta, aby to, když už, opravdu odpovídalo skutečnosti.“ (Logika `nest.js` `OWL_FORMS`, `OWL_MOON`, `OWL_TONE`, `FORM_FACTS`,
`treatWorks`, `treatNote`, `treatFact`; okna `nest-album.js`, `nest-promena.js`, `nest-ui.js` `colorNews`; karty `nest-cards.js`
`classOf`; obrázky `scripts/hnizdo-barvy.py` (`OWL_COLORS`, pravidla `owl`); testy `tests/nest-sovy-formy.test.js`.)

### Výzkum (každý údaj aspoň ze dvou nezávislých zdrojů)

Barevná forma (morfa) = dědičně dané zbarvení, které se v jedné populaci vyskytuje vedle jiného, nemění se s věkem ani pohlavím
a jídlem se změnit nedá. Rozdíl samce a samice nebo mláděte a dospělého barevná forma **není**; poddruhy jsou zeměpisné odchylky.

| Druh | Formy ve hře | Co říkají zdroje | Zdroje | Poznámka |
| --- | --- | --- | --- | --- |
| Puštík obecný (*Strix aluco*) | Původní (šedohnědá), **Šedá**, **Rezavá** | Dvě základní formy, šedá a rezavá/hnědá, s přechody; zbarvení je dědičné, nezávisí na věku ani pohlaví, mláďata smíšených párů mají obě formy. Na Zlínsku (527 dospělých, 1988–2012): šedá 44 %, šedohnědá 14 %, hnědá 7 %, rezavohnědá 9 %, rezavá 17 %, rezavočervená 9 %; páry šedý × šedý měly jen šedá mláďata, rezavý × rezavý jen rezavá. V západní Evropě převládá hnědá (Británie asi 65 % rezavých), na východě a severu šedá; hnědá forma v mírném pásmu ubývá. | [Zvářal 2013, Zprávy MOS 71](https://disk.cpilot.cz/muzeum-komenskeho/2021/01/AXc_cCI7IQjV7UfXilTd.pdf); [Koskenpato a kol. 2023, Ecology and Evolution](https://pmc.ncbi.nlm.nih.gov/articles/PMC10352091/); [en.wikipedia Tawny owl](https://en.wikipedia.org/wiki/Tawny_owl); [de.wikipedia Waldkauz](https://de.wikipedia.org/wiki/Waldkauz); [cs.wikipedia Puštík obecný](https://cs.wikipedia.org/wiki/Pu%C5%A1t%C3%ADk_obecn%C3%BD) | Váhy podle Zvářala: Šedá 44, Původní (šedohnědá a hnědá) 21, Rezavá (rezavohnědá až rezavočervená) 35. cs.wikipedia upozorňuje, že jde o krajní body souvislé řady; ve hře jsou tři stupně. |
| Výreček malý (*Otus scops*) | Původní (přechodná hnědošedá), **Šedá**, **Rezavá** | Zbarvení od světle šedého po kaštanově a rezavě hnědé, „hnědší a šedší jedinci, resp. morfy“. Ve Španělsku: šedá 33 %, přechodná 37 %, hnědá 30 %, barva jedince se během let nemění. V Itálii za 20. století přibylo rezavějších (barvivo feomelanin). Kyperský výreček rezavou formu nemá. | [de.wikipedia Zwergohreule](https://de.wikipedia.org/wiki/Zwergohreule); [Parejo a kol. 2018, data Dryad](https://datadryad.org/dataset/doi:10.5061/dryad.n88k968); [Galeotti a kol. 2009, Biology Letters](https://pmc.ncbi.nlm.nih.gov/articles/PMC2781926); [en.wikipedia Eurasian scops owl](https://en.wikipedia.org/wiki/Eurasian_scops_owl) (fotka „Grey morph“) | Váhy podle Pareja: Šedá 33, Původní 37, Rezavá 30. Hnědá forma je feomelaninová (načervenalá), proto „Rezavá“. |
| Sova pálená (*Tyto alba*) | Původní (světlá, bílá hruď), **Tmavoprsá** | Západní a jižní Evropa: *T. a. alba* s bílou spodinou; střední Evropa (i ČR): *T. a. guttata* se žlutooranžovou až rezavou spodinou a šedším hřbetem; v pásu od Balkánu po Rýn se kříží. Zbarvení od bílé po tmavě rezavé je silně dědičné (h² asi 0,6–0,8); samice bývají v průměru rezavější, samci světlejší. | [en.wikipedia Western barn owl](https://en.wikipedia.org/wiki/Western_barn_owl); [cs.wikipedia Sova pálená](https://cs.wikipedia.org/wiki/Sova_p%C3%A1len%C3%A1); [Roulinova skupina, UNIL (práce o dědičnosti zbarvení)](https://www.unil.ch/dee/roulin-group) | Ve hře rovnoměrně (50 : 50): obě podoby jsou v Evropě běžné, jen v jiných oblastech. Rozdíl pohlaví hra nedělá, jen ho zmíní fakt. |
| Puštík bělavý (*Strix uralensis*) | Původní (světlá), **Tmavá** (kávově hnědá) | Některé poddruhy mají světlou a tmavou formu, světlé jsou výrazně častější. Středoevropský poddruh *macroura* (Karpaty, Balkán, do ČR západním výběžkem a reintrodukcí na Šumavě): tmavá forma u 11,7 % z 522 ptáků, místně až 15 %, v Dinaridech „až 10 %“. | [en.wikipedia Ural owl](https://en.wikipedia.org/wiki/Ural_owl); [de.wikipedia Habichtskauz](https://de.wikipedia.org/wiki/Habichtskauz); [cs.wikipedia Puštík bělavý](https://cs.wikipedia.org/wiki/Pu%C5%A1t%C3%ADk_b%C4%9Blav%C3%BD) | Váhy: Původní 88, Tmavá 12. |
| Sýček obecný (*Athene noctua*) | jen Původní | Barevné formy nemá, jen zeměpisné poddruhy (světlejší pouštní); pohlaví se zbarvením neliší; kresba skvrn na křídlech je u každého jiná. | [en.wikipedia Little owl](https://en.wikipedia.org/wiki/Little_owl); [de.wikipedia Steinkauz](https://de.wikipedia.org/wiki/Steinkauz) | |
| Kalous ušatý (*Asio otus*) | jen Původní | Formy nemá; velká individuální variabilita, samice bývají tmavší a rezavější, samci světlejší. | [en.wikipedia Long-eared owl](https://en.wikipedia.org/wiki/Long-eared_owl); [de.wikipedia Waldohreule](https://de.wikipedia.org/wiki/Waldohreule) | Rozdíl pohlaví není forma. |
| Kalous pustovka (*Asio flammeus*) | jen Původní | Formy nemá; zbarvení proměnlivé od slámově plavého po teple hnědé, i šedaví jedinci; pohlaví se zbarvením neliší. | [de.wikipedia Sumpfohreule](https://de.wikipedia.org/wiki/Sumpfohreule); [en.wikipedia Short-eared owl](https://en.wikipedia.org/wiki/Short-eared_owl) | Plynulá variabilita, ne oddělené formy. |
| Kulíšek nejmenší (*Glaucidium passerinum*) | jen Původní | Od tmavě rezavě hnědého po šedavě hnědého, šedší jedinci i v Alpách; jeden souhrn uvádí šedou formu jen ve střední a východní Sibiři. Pohlaví se zbarvením neliší. | [en.wikipedia Eurasian pygmy owl](https://en.wikipedia.org/wiki/Eurasian_pygmy_owl); [de.wikipedia Sperlingskauz](https://de.wikipedia.org/wiki/Sperlingskauz); [oiseaux-birds.com](https://www.oiseaux-birds.com/card-eurasian-pygmy-owl.html) | Šedá forma doložená jen jedním souhrnem a mimo Evropu: ve hře ne. |
| Sýc rousný (*Aegolius funereus*) | jen Původní | Formy nemá, pohlaví vypadají stejně; mláďata jsou celá čokoládově hnědá. | [en.wikipedia Boreal owl](https://en.wikipedia.org/wiki/Boreal_owl); [de.wikipedia Raufußkauz](https://de.wikipedia.org/wiki/Rauf%C3%9Fkauz) | Hnědé mládě je věk, ne forma. |
| Sovice krahujová (*Surnia ulula*) | jen Původní | Formy nemá, pohlaví se zbarvením neliší; poddruhy se liší jen odstínem spodiny. | [en.wikipedia Northern hawk-owl](https://en.wikipedia.org/wiki/Northern_hawk-owl); [de.wikipedia Sperbereule](https://de.wikipedia.org/wiki/Sperbereule) | |
| Sovice sněžná (*Bubo scandiacus*) | jen Původní | Formy nemá; samci bělejší (s věkem skoro čistě bílí), samice a mladí s tmavými skvrnami a proužky. | [en.wikipedia Snowy owl](https://en.wikipedia.org/wiki/Snowy_owl); [de.wikipedia Schnee-Eule](https://de.wikipedia.org/wiki/Schnee-Eule) | Pohlaví a věk, ne forma. |
| Puštík bradatý (*Strix nebulosa*) | jen Původní | Formy nemá, pohlaví se zbarvením neliší; americký a eurasijský poddruh se liší kresbou. | [en.wikipedia Great grey owl](https://en.wikipedia.org/wiki/Great_grey_owl); [de.wikipedia Bartkauz](https://de.wikipedia.org/wiki/Bartkauz) | |
| Výr velký (*Bubo bubo*) | jen Původní | Formy nemá; poddruhy od tmavých (nominátní, Skandinávie) po velmi světlé sibiřské; samice místy o něco tmavší. | [en.wikipedia Eurasian eagle-owl](https://en.wikipedia.org/wiki/Eurasian_eagle-owl); [de.wikipedia Uhu](https://de.wikipedia.org/wiki/Uhu) | Poddruhy nejsou forma v jedné populaci. |

**Měsíční** je vymyšlená (fantazijní) barva jen ve hře; fakt to řekne rovnou („Měsíční sova je vymyšlená, jen ve hře.“).

### Pravidla ve hře

- **Komu a jaké barvy**: sova má `Původní`, své skutečné formy (`COLORS[…].tier = 'forma'`, `only`: Šedá a Rezavá puštík a výreček,
  Tmavoprsá sova pálená, Tmavá puštík bělavý) a `Měsíční` (`tier 'trpytiva'`, všechny sovy). Barvy sov mají `owl: true` a super
  tvorům se nenabízejí; super barvy (Půlnoční, Zlatá třpytivá a další) zase sovám ne (`colorsFor`). Druh bez forem má jen Původní
  a Měsíční.
- **Šance** (`rollColor`, ze semínka hráče a id sovy): Měsíční 1,5 % (`OWL_MOON`, pamlsky ji neovlivní), jinak forma podle vah
  `OWL_FORMS` (skutečná četnost z tabulky výše). Barva vejce sovu netáhne (barva vejce o peří nic neříká).
- **Pamlsky** (`OWL_TONE`, `OWL_PULL` 30): Kaštanová (k čokoládové) mírně táhne k Rezavé, Tmavoprsé a Tmavé, Maková (k popelavé)
  k Šedé, Oříšková (drží přirozenou barvu) k Původní. Váha formy (v procentech) + 30 · d / (d + 10) za d dní: 40 dní Kaštanové
  dá puštíkovi rezavou asi ve 48 % místo 35 %. Počítá se jen pamlsek, který formu druhu opravdu postrčí (`treatWorks`), od mláděte
  po dospívající a nejvýš jeden za den; ostatní pamlsky a sovy bez forem: „jen chutná“. Odměny Kvízu dne a Dnešních otázek dávají
  s rostoucí sovou s formami jen pamlsky, které ji postrčí. Když se pamlsek započítá, Mudrlant poctivě řekne: „Ve skutečnosti
  barevnou formu sovy určují geny od rodičů a jídlem se změnit nedá. Ve hře pamlsek jen trochu postrčí, jakou formu sova dostane.“
- **Nádech a proměna** (oddíl 26): od mláděte má sova nádech formy, ke které míří (`fateOf`; fáze 2 velmi slabý, 3 slabý,
  4 výrazný, barví se od hlavy), k Měsíční jen občasné zajiskření (`~jiskra`). Info o sově: „Už má jemný nádech do rezava. Forma se
  ustálí v dospělosti.“, u druhu bez forem „Tenhle druh sovy barevné formy nemá.“ Proměna v dospělosti: „Je z ní Rezavá sova!“ /
  „Přirozená barevná forma“, „Je z ní Měsíční sova!“ / „Super vzácné“. Okno dospělosti a info dospělé sovy přidají pravdivou větu
  o formě (`FORM_FACTS`, i u druhů bez forem: že je nemají a čím se liší).
- **Album a karty**: Album ukáže sovu v každé formě, ve které u hráče dospěla (dlaždice „Puštík“ a pod ním „Rezavá“); mladá sova
  odhalí jen druh (dřívější záznamy `druh|puvodni` zůstávají). Karta sovy v Měsíční má šance jako třpytivá barva (`classOf` →
  `trpyt`, výchozí styl Duhová fólie) a jiskří; forma vzácnost karty nemění.
- **Třpyt Měsíční sovy** (přání hráče 1. 12. 2026): stejný jemný třpyt jako Zlatá třpytivá barva (`nest-album.js` `sparkle`,
  `.hn-spark`), jen stříbřitě modrobílé jiskřičky (`shineOf` → `moon`, `.hn-sparkle-moon`). Všude, kde je sova vidět: hnízdo, Soví
  les, Album sbírky (kapsa s třpytem `.hn-pocket-moon`), fotka z foťáku (statické jiskřičky `nest-photo.js` `shine`, i u zlatavých
  třpytivých barev) a karta (jiskry stylů jako u třpytivé barvy, stříbřité). Při „omezit pohyb“ statické tečky.
- **Migrace** (verze 8): sova, která už dospěla, dostane `col: 'puvodni'` a vypadá jako dosud; mladší dostane formu v dospělosti.
  Dospělá sova bez barvy z jiného zařízení se starší verzí (má `adult`) také dostane Původní, nikdy náhodnou formu.
- **Obrázky** (`python3 scripts/hnizdo-barvy.py pustik vyrecek palena belavy sycek kalous pustovka kulisek rousny krahujova snezna
  bradaty vyr`): pravidlo `owl` přebarví celé peří uvnitř obrysu kromě tmavého obrysu, očí (rozdíl proti zavřeným očím a sytost)
  a žlutého zobáku a prstů. Realistické cíle (`OWL_COLORS`): Šedá skoro neutrální studená šeď (sytost 0,007, ne modrá), Rezavá teplá
  rezavohnědá, Tmavoprsá okrová hruď (přidaná sytost jen od 42 % výšky dolů, obličej zůstane světlý), Tmavá kávově hnědá (světlost
  posunutá dolů se zachovanou kresbou), Měsíční stříbřitě bílá (světlost nahoru, kontrast zúžený, jemně zesílené odlesky). Fáze 2–4
  nádechy forem, fáze 5 formy i Měsíční, tělo, 5 výrazů a křídla. **Velikost**: +259 souborů, asi 2,8 MiB, složka
  `icons/hnizdo/barvy/` asi 41,1 MiB (limit testu 42 MiB beze změny).
- **Tip Mudrlanta**: Barevné formy sov (kdo má Hnízdo).

## 28. Legendární tvorové: pták Noh a hipogryf (1. 12. 2026)

Přání hráče: dva nové super vzácné tvory, „hodně vzácné“. Postavené (`nest.js` `SPECIES.noh`, `SPECIES.hipogryf`, `SUPER_EGGS.balvanove`,
`SUPER_EGGS.perite`, obrázky `docs/OBRAZKY.md` oddíl 56).

- **Pták Noh** (`noh`, „pták Noh“, 4. pád „ptáka Noha“): roztomilý mohutný orlovitý pták z pohádek o Sindibádovi (Tisíc a jedna noc,
  anglicky roc). Zlatohnědé peří, krémová hlava s límcem, zlatý zobák, jantarové oči. **Hipogryf** (`hipogryf`; česky správně
  hipogryf, jako v českém překladu Harryho Pottera): napůl orel (hlava, hruď, přední nohy a křídla, bílé a stříbrné peří, modré oči),
  napůl kůň (šedobělavý grošák s dlouhým stříbrným ocasem), sedí na zadních jako pes. Oba pohádkoví (`kind: 'pohadka'`, štítek
  v okně), mužský rod, s křídly (`wings: true`: snímky protřepání ve fázích 2–5), růst jako ostatní super tvorové (70 dní péče),
  bydlí v hnízdě, nejsou sváteční.
- **Fakty pro děti** (o původu pověsti): pták Noh je z Tisíce a jedné noci, Sindibád se k jeho noze přivázal turbanem; ve skutečnosti
  nežil, pověst možná vznikla podle vyhynulého ptáka z Madagaskaru s vejci velkými jako meloun. Hipogryfa proslavil Ludovico Ariosto
  v rytířském eposu Zuřivý Roland (1516), rytíři na něm létali přes moře; ve skutečnosti nežil.
- **Vejce**: **Balvanové vejce** (obří, kamenné, se zlatými žilkami; popis „Obří a těžké jako balvan, protkané zlatými žilkami.“,
  tón šedý) a **Peřité vejce** (stříbřité s malovanými peříčky; „Stříbřité, celé posázené jemnými peříčky.“, tón modrý). Popis jen
  o vejci, bez spoileru. Jako ostatní super vejce: nikdy nevychladne, sklad ho přijme i plný, vlastní skořápky na líhnutí.
- **Vzácnost** (`legend: true`, `LEGEND_CHANCE` 0,06): legendární vejce padají ze stejných zdrojů jako ostatní super vejce (vzácné vejce
  z her 1 : 6, Kvíz dne 1 : 200, série 100 a 365 dní, turnaj), ale `superPick` nejdřív losuje (ze semínka a klíče odměny, na všech
  zařízeních stejně), jestli je vejce legendární: jen v 6 % super vajec, každé z obou tedy asi ve 3 % (ostatní celoroční super vejce
  každé asi v 8,5 %), tedy asi třikrát vzácněji; z Kvízu dne zhruba jednou za 9 let hraní. Přednost chybějícímu tvorovi platí uvnitř
  skupiny (legendární, nebo ostatní): legendární los se nikdy nepřeskočí kvůli chybějícímu běžnému super tvorovi a naopak. Tržnice ani
  sváteční vejce je nedávají.
- **Péče a hry**: hlášky při rozjaření (`PET_CALLS`: pták Noh „Krííí!“, „Šup do mraků!“, „Fíí-ú!“, „Mávnu a letím!“; hipogryf
  „Íhahá!“, „Klap-klap!“, „Krííí!“, „Cval do oblak!“), oblíbené věci (`FAVS`: pták Noh datle a míček z peří, hipogryf pampeliška
  a zvoneček, s fakty o datlích a o pastvě koní), talent strážce (`TALENTS`: pták Noh „Z dalekých ostrovů“ = datle a 3 peříčka,
  hipogryf „Cval oblaky“ = pampeliška a 3 peříčka, rytmus jako ostatní), kód karty `NOH` a `HIP`, latinské jméno žádné (pohádkoví).
- **Barvy**: všechny běžné, vzácné a třpytivá přebarvením (`scripts/hnizdo-barvy.py noh hipogryf`: u ptáka Noha zlatohnědé peří,
  zobák a nohy zůstanou; u hipogryfa šedá srst a křídla jako u albatrosa, bílá hlava, modré oči a žlutý zobák zůstanou), nádechy od
  mláděte, proměna, Album a karty jako u ostatních. **Výjimečné vzory** jen pro svůj druh (`tier: 'vzor'`, padají s třpytivou):
  **Bouřková** (`bourkova`, pták Noh: tmavé břidlicově modré peří s jasně modrými blesky; proměna „Je z něj Bouřkový pták Noh!“)
  a **Hvězdný jezdec** (`jezdec`, hipogryf: půlnočně modrý, hvězdičky v hřívě, ocase a křídlech; `noun: true`, proměna „Je z něj
  Hvězdný jezdec!“ bez druhu za jménem).
- **Půlnoční výzva** se nemění (dál jen Novoroční vejce).
- **Velikost**: `icons/hnizdo` asi 19,0 MB (limit 20 MB beze změny); `icons/hnizdo/barvy` +700 souborů, asi 7,5 MiB, celkem asi
  48,6 MiB, limit testu `nest-barvy` zvýšený na 50 MiB (stejná sada jako u ostatních super tvorů, hráč stahuje jen svého tvora).
- **Tip Mudrlanta**: Legendární vejce (kdo má Hnízdo, tvory nejmenuje).

## 29. Noví skuteční ptáci ze vzácných vajec (1. 12. 2026)

Přání hráče: ze vzácných vajec (tier `vzacne`, stejně jako vzácné sovy) se můžou vylíhnout i další skuteční ptáci: výr Blakistonův,
nejmenší sova světa, ledňáček říční, tukan a plameňák. Fakta pravdivá a srozumitelná dětem, každé aspoň ze dvou zdrojů; barvy jen
skutečné formy (pravidla oddílu 27). Obrázky hráč schválil pro výra Blakistonova, nejmenší sovu a ledňáčka hned, pro tukana a plameňáka
až po obnově kreditů 28. 12. 2026 (do té doby `ready: false`). (Logika `nest.js` `SPECIES`, `isBirdSp`, `isCreatureSp`, `isReadySp`,
`READY_IDS`, `BIRD_PHASES`, `FORM_FACTS`, `FAVS`, `PET_CALLS`, `TALENTS`, `SPECIES_CODE`, `LATIN`; texty `nest-ui.js`, `nest-promena.js`;
obrázky `docs/OBRAZKY.md` oddíl 59, `scripts/hnizdo-art.py`, `scripts/hnizdo-barvy.py`; testy
`tests/nest-novi-ptaci.test.js`.)

### Česká jména

- **Výr Blakistonův** (*Ketupa blakistoni*, dřív *Bubo blakistoni*): ustálené české jméno, [cs.wikipedia Výr Blakistonův](https://cs.wikipedia.org/wiki/V%C3%BDr_Blakistonův).
- **Kulíšek trpasličí** (*Micrathene whitneyi*, anglicky elf owl): zadání navrhovalo „výreček malinký“, takové jméno ale žádný zdroj
  neuvádí. Oficiální české jméno podle českého názvosloví ptáků světa (uvádí ho Birds of the World/HBW v seznamu jmen ve všech jazycích,
  GBIF i [cs.wikipedia Kulíšek trpasličí](https://cs.wikipedia.org/wiki/Kul%C3%AD%C5%A1ek_trpasli%C4%8D%C3%AD)) je **kulíšek trpasličí**, proto ve hře tak.
  Fakt druhu zmiňuje anglické jméno elf owl („sova skřítek“). Klíč `trpaslici`.
- **Ledňáček říční** (*Alcedo atthis*), **Tukan obrovský** (*Ramphastos toco*, toco toucan), **Plameňák růžový** (*Phoenicopterus roseus*,
  greater flamingo): ustálená jména podle cs.wikipedia.

### Výzkum (každý údaj ze dvou zdrojů)

| Druh | Co je ve hře | Zdroje |
| --- | --- | --- |
| Výr Blakistonův | Největší sova světa: samice až 4,6 kg, rozpětí křídel skoro 2 m (178–190 cm, možná až 200 cm). Žije u řek v Japonsku (Hokkaidó) a na ruském a čínském Dálném východě. Loví hlavně ryby (lososy, pstruhy, štiky), číhá na břehu a vrhne se do mělké vody, nebo do ní vejde; v zimě loví u míst, kde řeka nezamrzá. Samice asi o čtvrtinu těžší. Oči žluté. Barevné formy žádný zdroj neuvádí. | [en.wikipedia Blakiston's fish owl](https://en.wikipedia.org/wiki/Blakiston%27s_fish_owl); [cs.wikipedia Výr Blakistonův](https://cs.wikipedia.org/wiki/V%C3%BDr_Blakistonův); [National Geographic: The world's biggest owl](https://www.nationalgeographic.com/animals/article/worlds-biggest-owl-is-endangered-but-its-not-too-late); [ministerstvo životního prostředí Japonska, Shiretoko](https://www.env.go.jp/nature/isan/worldheritage/en/shiretoko/area/a20.html) |
| Kulíšek trpasličí | Nejmenší sova světa, asi 12,5–14,5 cm, kolem 40 g. Jih USA a Mexiko; hnízdí v opuštěných dutinách po datlech, často v kaktusech saguaro. Jí hlavně hmyz (můry, cvrčky, brouky), i štíry. Pohlaví se liší hlavně hlasem (sameček má víc různých tónů). Barevné formy zdroje neuvádí. | [en.wikipedia Elf owl](https://en.wikipedia.org/wiki/Elf_owl); [cs.wikipedia Kulíšek trpasličí](https://cs.wikipedia.org/wiki/Kul%C3%AD%C5%A1ek_trpasli%C4%8D%C3%AD); [Texas Parks and Wildlife: Elf Owl](https://tpwd.texas.gov/huntwild/wild/species/elfowl) |
| Ledňáček říční | U nás celoročně u čistých vod. Číhá na větvi 1–2 m nad vodou a skočí po hlavě (obvykle do 25 cm hloubky); rybku omráčí o větev a polyká ji hlavou napřed. Samice má spodní polovinu zobáku oranžovočervenou, sameček zobák skoro celý černý. Modrá barva peří je strukturní (houbovitá stavba pírek bez barviva), oranžová je barvivo. Barevné formy zdroje neuvádí. | [cs.wikipedia Ledňáček říční](https://cs.wikipedia.org/wiki/Led%C5%88%C3%A1%C4%8Dek_%C5%99%C3%AD%C4%8Dn%C3%AD); [en.wikipedia Common kingfisher](https://en.wikipedia.org/wiki/Common_kingfisher); [University of Cambridge: Why does the kingfisher have blue feathers](https://www.cam.ac.uk/research/news/why-does-the-kingfisher-have-blue-feathers) (Stavenga a kol. 2011, J. Exp. Biol.) |
| Tukan obrovský | Největší tukan, Jižní Amerika (cs.wikipedia uvádí i Mexiko, to en.wikipedia ani další zdroje nepotvrzují, ve hře jen Jižní Amerika). Obří zobák je uvnitř dutý a lehký, odvádí teplo; ve spánku si ho schová pod křídlo. Jí hlavně ovoce, občas hmyz, vejce, ještěrky. Mladí mají kratší a bledší zobák. Barevné formy zdroje neuvádí (jen jednotlivé částečně bílé, leucistické kusy). | [en.wikipedia Toco toucan](https://en.wikipedia.org/wiki/Toco_toucan); [cs.wikipedia Tukan obrovský](https://cs.wikipedia.org/wiki/Tukan_obrovsk%C3%BD) |
| Plameňák růžový | Mláďata šedá, do růžova se vybarví až po několika letech. Růžová barva je z potravy (karotenoidy z drobných korýšů a řas); v zoo bez přidaných barviv blednou. Jí s hlavou dolů, zobákem cedí vodu. Hnízdo z bláta, jedno vejce. Barevné formy nemá (jak je růžový, záleží na potravě, ne na genech formy). | [en.wikipedia Greater flamingo](https://en.wikipedia.org/wiki/Greater_flamingo); [cs.wikipedia Plameňák růžový](https://cs.wikipedia.org/wiki/Plame%C5%88%C3%A1k_r%C5%AF%C5%BEov%C3%BD); [National Geographic: Flamingos](https://www.nationalgeographic.com/animals/birds/facts/flamingos) |

### Pravidla ve hře

- **Z vejce**: všech pět je `tier: 'vzacne'`, padají ze vzácného vejce jako vzácné sovy (`speciesFor`, rovnoměrně mezi hotovými druhy
  tieru). Druh s `ready: false` (tukan, plameňák) do výběru nevstupuje (`READY_IDS`), není ve vývojářských nástrojích a do Alba se
  nedostane. Hotové vzácné vejce, které ještě není vylíhnuté, se po aktualizaci může vylíhnout i v nový druh (druh je překvapení).
- **Sovy** (výr Blakistonův, kulíšek trpasličí) se chovají přesně jako ostatní sovy (fáze holátko až dospělá, „Hú!“, texty „sova“).
- **Ptáci, kteří nejsou sovy** (`bird: true`, `g: 'm'`, `wings: true`): fáze Holátko, Mládě, Odrostlé mládě, Dospívající, Dospělý
  (`BIRD_PHASES`), texty jako u tvorů („Ledňáček je dlouho bez péče.“, „Je z něj dospělý ledňáček!“, „Dospělý ledňáček“), vlastní
  hlášky místo „Hú“ (`PET_CALLS`: ledňáček „Tít!“, „Tít-tít!“, „Žbluňk!“, „Šup pro rybku!“; tukan „Krrrk!“, „Kvrr-kvrr!“, „Ťuk-ťuk!“,
  „Hrrk!“; plameňák „Ga-ga!“, „Gák!“, „Na jedné noze!“, „Čvach-čvach!“) a zvuk pohlazení jako tvorové (ne houkání). V Albu jsou
  jako ostatní tvorové v kapsách sběratelského alba (oddíl 24); karta má třídu šancí jako vzácná sova, jen se jmenuje „Vzácný pták“.
- **Barvy** (oddíl 27): žádný z pěti druhů nemá skutečné barevné formy. Původně měli jen **Původní** a vzácnou vymyšlenou **Měsíční**;
  od 1. 12. 2026 (rozhodnutí hráče) dostávají i **pohádkové barvy** jako super tvorové (`SPECIES.<druh>.paint`, `isPaintSp`, viz níže).
  Pravdivé věty o formách `FORM_FACTS` (např. plameňák: růžová závisí na potravě, v zoo přidávají barviva) a vlastní věta k Měsíční
  u ptáků („Měsíční ledňáček je vymyšlený, jen ve hře. Skutečný ledňáček září modře a oranžově, a proto se mu říká létající drahokam.“).
- **Pohádkové barvy** (1. 12. 2026, `colorsFor`, `PAINT_CHANCE`, `PAINT_NATURAL`, `PAINT_REAL`, `PAINT_TREAT_FACT`): všech pět ptáků má
  barvy super tvorů (11 běžných včetně Původní, vzácné Rubínová a Ledová, třpytivá Zlatá) a k tomu Měsíční; vzory ne. Losuje se jako
  u super tvorů (barva vejce a pamlsky táhnou mezi běžnými, nádech od mláděte, oddíl 26), ale **šance jsou nižší**: vzácné vejce je mnohem
  běžnější než super vejce (Tržnice za 350 peříček, z her 1 : 6, super vejce 1 : 6 z vzácných a ještě vzácněji jinde), proto vzácná
  barva 15 % (super 25 %) a třpytivá 3 % (super 5 %), z toho Zlatá a Měsíční rovným dílem, takže Měsíční zůstává asi 1,5 % jako dosud.
  Původní (skutečné zbarvení) má mezi běžnými váhu navíc 3: s krémovým vejcem vychází asi 36 %, nejčastější barva. Všude je jasné, že
  jde o pohádku: info mladého ptáka „Ve skutečnosti barevné formy nemá, ve hře se ale může zbarvit do pohádkové barvy.“, pamlsek
  „Barevný pamlsek: k mechově zelené, pohádková barva jen ve hře.“, Mudrlant po započtení pamlsku „Ve skutečnosti barvu peří tomuhle ptákovi určují
  geny a stavba pírek a jídlem se nezmění. Pohádkové barvy jsou jen ve hře.“ (u plameňáka vlastní věta: růžový z potravy
  opravdu je, jiné barvy jsou jen ve hře), proměna „Je z něj Rubínový ledňáček!“ s podtitulem
  „Pohádková barva“ / „Vzácná pohádková barva“ / „Super vzácná pohádková barva“, okno Dospělost „Barva se ustálila: Rubínová, vzácná
  pohádková! Rubínová barva je pohádková, jen ve hře. Skutečný ledňáček září modře a oranžově, a proto se mu říká létající drahokam.“. Pravdivé věty o skutečném zbarvení
  (`PAINT_REAL`, každá ze dvou zdrojů z tabulky výše: en.wikipedia a cs.wikipedia daného druhu): výr Blakistonův hnědý s tmavým
  čárkováním a žlutýma očima, kulíšek trpasličí šedohnědý se světlými skvrnkami a bílým obočím, ledňáček modrý a oranžový, tukan
  černobílý s oranžovým zobákem, plameňák růžový z potravy se šedými mláďaty. Karta: třída jako vzácná sova, třpytivá barva jako
  třpytivá (beze změny `nest-cards.js`). Ptáci, kteří už dospěli s Původní, si ji nechávají.
- **Oblíbené věci** (`FAVS`): výr Blakistonův rybička a bubliny, kulíšek trpasličí miska s brouky a zvoneček, ledňáček rybička
  a bubliny, tukan borůvková kulička a míček z peří, plameňák krevetková kulička (navazuje na fakt pamlsku: plameňáci jsou růžoví
  z potravy) a zrcátko. Fakt při objevení vždy o skutečné potravě druhu.
- **Talent strážce** (`TALENTS`): výr Blakistonův Rybář u řeky (rybička), kulíšek trpasličí Lovec v kaktusu (miska s brouky),
  ledňáček Střemhlavý skok (rybička), tukan Dlouhý zobák (borůvková kulička), plameňák Cedič z laguny (krevetková kulička).
- **Karta**: kódy BLK, TRP, LED, TUK, PLA, latinská jména (výr Blakistonův *Ketupa blakistoni*).
- **Obrázky** (`docs/OBRAZKY.md` oddíl 59): 87 obrázků (3 druhy × 29), 9 222 kreditů, nic se neopakovalo. Zpracování
  `python3 scripts/hnizdo-art.py` (těla, výrazy jako vrstvy s očima, mrk, křídla, maska scény) a `python3 scripts/hnizdo-barvy.py
  blakiston trpaslici lednacek` (všechny pohádkové barvy, nádechy fází 2–4 a Měsíční dospělého). Pravidla přebarvení druhů (`paint`):
  výr Blakistonův a kulíšek trpasličí celé peří jako sovy (žluté oči a zobák chrání sytost); ledňáček modré i oranžové peří (odstíny se
  posunou spolu, zůstane dvoubarevný), bílé skvrny zůstanou světlé, černý zobák chrání světlost, červené nožky odstín ve spodní pětině
  (`feet`); tukan jen černé peří (jako tučňák), bílé hrdlo, oranžový zobák a modrý kroužek kolem oka zůstanou; plameňák růžové (u mláděte
  šedé) peří, černá špička zobáku zůstane, růžové nohy chrání `feet` (spodní 40 %). Po dodání obrázků tukana a plameňáka (po 28. 12.)
  stačí `python3 scripts/hnizdo-art.py` a `python3 scripts/hnizdo-barvy.py tukan plamenak --preview=nahled.png` a zkontrolovat náhled.
- **Oprava holátka ledňáčka** (1. 12. 2026, hlášení hráče): holátko mělo kromě křidélek na hrudi dvě ručky (prompt chtěl „tiny stubby
  limbs“). Prohlédnuté všechny fáze, výrazy, mrk, křídla a vzory ledňáčka, výra Blakistonova, kulíška trpasličího, ptáka Noha
  a hipogryfa: jinde chyba není. Přegenerované tělo holátka a jeho 4 výrazy (mrk vzniká z nich skriptem), 539 kreditů, prompty
  `docs/OBRAZKY.md` oddíl 59 (č. 1661 a výrazy holátka).
- **Velikost**: `icons/hnizdo/barvy` +1 029 souborů (343 na druh: 14 barev dospělého, 12 nádechů ve fázích 2–4, vždy tělo, 5 výrazů a křídla), asi 11,8 MiB, celkem asi 60,6 MiB; tukan a plameňák přidají asi 7 MiB. Limit testu `nest-barvy` zvýšený z 50 na 72 MiB: hráč stahuje jen sadu svého tvora, složka zvětšuje jen nasazení; kvalita WebP 76 by ušetřila jen asi 18 %, nižší kvalita průhlednosti dělá zubaté okraje proti masce scény a bez nádechů mladších fází by se ptáci chovali jinak než ostatní tvorové.
- **Tip Mudrlanta**: Rekordmani ze vzácných vajec (kdo má Hnízdo).

## 30. Karty vzácných vajec a karty fází (1. 12. 2026)

Rozhodnutí hráče (závazné): vzácná vejce dostanou vlastní sběratelskou kartu a mladý tvor si v každém věku může jednou uložit kartu
fáze; v albu leží karty jednoho tvora u sebe jako řada vývoje. (Logika `nest-cards.js` `EGG_STYLE_TIER`, `rollExtra`, `eggChances`,
`cleanExtras`, `mergeExtras`, `albumOf`; `nest.js` „Oddíl 30“ `settleCards`, `savePhaseCard`, `phaseCardInfo`, `extraView`, `seeExtra`,
`extraUnseen`, `devExtraCard`, `cardData` s druhem karty `kind`; kreslení vaječných stylů `nest-card-eggs.js`, přebarvení vejce `nest-card.js`
`tintedBody`; okna `nest-ui.js` `openExtraCard`, `savePhase`, `openReveal({ kind })`, `revealCards`; album `nest-album.js` `albumCards`;
obrázky `docs/OBRAZKY.md` oddíl 60; testy `tests/nest-karty.test.js`, `tests/e2e-nest-karty.test.js`, `tests/e2e-nest-album.test.js`.)

- **Karta vejce**: jakmile v hnízdě (v dubu, lípě, skále) nebo ve Vánočním krmítku leží vzácné nebo super vzácné vejce (i legendární
  Balvanové a Peřité a vzácná vejce, ze kterých se líhnou ptáci), dostane kartu (`c.ke.e`) a ta se odhalí stejně jako karta tvora:
  přilétne rubem, třese se a září v barvě vzácnosti a otočí se (nadpis okna „Karta vzácného vejce“, nad kartou „Karta vejce: Modré
  vzácné vejce“). Běžná vejce kartu nedostávají, vejce ve skladu až v hnízdě. Po vylíhnutí karta zůstane jako památka: na kartě i v okně
  je „Vylíhl se z něj Uhlík.“, do vylíhnutí jen „Co se z něj vylíhne?“ a druh se neprozradí. Na kartě je jméno vejce, vzácnost vejce,
  odkdy leží v hnízdě, popis (u super vejce jeho popis, u vzácného tvar a vzor) a číslo `VEJ-RR-XXXX`. Vzácné vejce se na kartě
  přebarví stejně jako ve hře (vrstvy skořápky a vzoru v hard-light).
- **Migrace (verze uložení 9)**: vejce, které v hnízdě leží už před kartami vajec, dostane kartu při příštím usazení stavu, tedy při
  příštím otevření Hnízda, a odhalí se otočením. Nic dalšího se nepřepočítává, pole `ke` je nepovinné.
- **Karta fáze**: v každé fázi před dospělostí (1 holátko či mláďátko, 2 mládě, 3 mladá sova či odrostlé mládě, 4 dospívající; názvy
  podle druhu z `phaseNames`) si hráč může jednou uložit kartu (`c.ke.f1`–`f4`). Tlačítko je od 2. 12. 2026 v profilu tvora na záložce Karty
  (oddíl 31; dřív v okně karty mladého tvora): „Uložit kartu: Mládě“ a pod ním „V každém věku si můžeš uložit jednu kartu. Ukáže, jak teď vypadá.“;
  když už je uložená, „Ukázat kartu: Mládě“. Jen když je tvor doma (hnízdo, krmítko, u babičky). Karta ukáže tvora v té fázi (obrázek
  fáze s nádechem barvy a s vlastní pózou karty: oči, mrknutí, od mláděte křídla, zrcadlově, větší, náklon). Dospělá karta funguje
  jako dosud (padne v dospělosti, milník, leštění, styly).
- **Styly a šance**: karty vajec i fází losují vzácnost stylu stejně jako ostatní karty (stejné šance podle vzácnosti tvora, pojistka
  počítá i tyto karty, Mega vzácná i Luxusní se stejnou šancí). Karta fáze má třídu tvora (sova běžná, sova vzácná či vzácný pták, super tvor;
  barva se ustálí až v dospělosti). Karta vejce má třídu podle vejce: vzácné vejce jako vzácná sova, super vejce jako super tvor
  v běžné barvě, legendární vejce jako super tvor ve vzácné barvě. Los je ze semínka hráče a id tvora (`<id>|karta|e`, `|f2`), stejný
  na všech zařízeních. Pojistka počítá jen losy, ne vyleštěné styly.
- **Vaječné styly** (jen pro karty vajec, jediná tabulka `EGG_STYLE_TIER`, čísla 36–45 a od 6. 12. 2026 i 86–103, celkem 28):
  - Obyčejná: Mechové hnízdo, Slaměné hnízdo v dubu, Hnízdo v rozkvetlé louce, Hnízdo pod střechou.
  - Neobvyklá: Sněžné hnízdo, Pouštní hnízdo, Podzimní hnízdo, Hnízdo v květináči na okně.
  - Vzácná: Rákosové hnízdo u rybníka, Vánoční krmítko, Hnízdo v knihovně starých map, Hnízdo na majáku.
  - Epická: Skalní orlí hnízdo, Hnízdo v pralese, Hodinové mosazné hnízdo, Sopečné hnízdo.
  - Legendární: Hvězdné hnízdo, Zlaté legendární hnízdo, Hnízdo v krystalové jeskyni, Hnízdo v rajské zahradě.
  - Extrémně vzácná: Hnízdo v korálovém útesu, Ledové hnízdo pod polární září. Neuvěřitelně vzácná: Galaktické hnízdo, Hnízdo
    v měsíčním kráteru. Mega vzácná: Fénixí hnízdo, Hnízdo na duhovém mostě. Tyto tři úrovně mají stejnou třpytivou živou vrstvu
    jako ostatní styly té úrovně (`live: 'glint'`).
  - Luxusní: Klenotnické hnízdo (zlatý filigrán s drahokamy na vínovém sametu), Sametové hnízdo (perly na půlnočním sametu),
    kovový odlesk `live: 'lux'`. Luxusní vaječné styly nejsou v Albu stylů mezi dosažitelnými a neplatí pro ně milník 50.

  Karta vejce losuje v 90 % z vaječných stylů (`EGG_POOL`), v 10 % z běžných stylů karet (pak se kreslí v kterémkoli běžném stylu
  s vejcem místo tvora). Vaječné styly nemají Základní, proto se v jejich sadě šance Základní přičte Obyčejné; každá vyšší vzácnost
  už má vlastní vaječné styly. Okno Šance karty vejce ukáže obě sady dohromady (`eggChances`). Karta tvora ani karta fáze vaječný styl
  nikdy nedostanou, ani leštěním (čištění stavu ho z nich vyhodí). V Albu stylů karet se vaječné styly ukazují jen objevené, jako ostatní.
- **Leštění karet vajec a fází (6. 12. 2026)**: Vyleštit je v okně karty vejce a fáze (řádek pod Stáhnout, Sdílet a Šance, vedle Karty
  tvora; na 360 × 640 bez posouvání) a v profilu tvora na záložce Karty u každé karty navíc. Pravidla jako u karty tvora (oddíl 24):
  o stupeň nad nejvyšší vzácnost karty, nejvýš na Legendární, peříčka, úkol 3 dny se správnou odpovědí a nejvýš jednou za 7 dní, výběr
  ze tří stylů s náhledy, Extrémně, Neuvěřitelně, Mega vzácné a Luxusní styly leštěním nejdou. **Každá karta má svůj úkol a odpočet**
  (`c.ke.<druh>.q` dny úkolu, `.l` leštění `[{ d, s, t }]`); správná odpověď se zapíše do všech karet tvora, takže se nečeká postupně.
  **Karta fáze se leští běžnými styly** (ukazuje tvora jako karta tvora), **karta vejce vaječnými styly** (karta vejce má ukazovat
  hnízdo; každá vzácnost Obyčejná až Legendární má teď 4 vaječné styly, takže je vždy z čeho vybrat tři). Karta vejce se leští
  v hnízdě i po vylíhnutí (i vychladlé ve Vzpomínkách); úkol u vejce zní „zatímco vejce leží v hnízdě“ a správná odpověď se zapíše,
  když vejce s kartou leží doma. Karta pak nosí nejvzácnější vyleštěný styl (`Cards.extraStyle`), všechny styly z losu i leštění
  se počítají v Albu stylů jako objevené (`Cards.extraStyles`, `albumOf`). Pojistka počítá dál jen losy. Sloučení zařízení
  leštění i dny úkolu sjednotí.
- **Kreslení**: pět původních stylů (36–40) a 14 nových (86–99) kreslí jen kód (pozadí, rám, hnízdo z tahů za vejcem a před ním, ozdoby: kapradí a rosa, kůra dubu, dubové
  listy a žaludy, vločky a rampouchy, duny, slunce a kaktusy, rákos, lekníny a světlušky; u nových květiny a motýli, střecha a okno,
  listí a houby, květináče, mapa a knihy, maják, hodiny a ozubená kola, sopka s lávou, krystaly, rajská brána, korály a rybky,
  polární záře, galaxie, Měsíc a Země; prompty k možným malovaným podkladům `docs/OBRAZKY.md` oddíl 67). **Malovaný podklad**
  `icons/karty/vejce-<id>.webp` z ElevenLabs má devět stylů: 41–45 (Vánoční krmítko, Skalní orlí hnízdo, Hnízdo v pralese, Hvězdné
  hnízdo, Zlaté legendární hnízdo; prompty oddíl 60) a od 6. 12. 2026 obě Mega vzácné a obě Luxusní (100 Fénixí hnízdo, 101 Hnízdo
  na duhovém mostě, 102 Klenotnické hnízdo, 103 Sametové hnízdo; prompty oddíl 67). Hnízdo je v obrázku, plátno do změřené misky
  (`nest: { x, y, rx, ry }`) usadí vejce, přední okraj misky přes spodek vejce znovu nakreslí z podkladu a přidá texty; Luxusní
  navíc kreslí vlasový rám, Mega vzácné a Luxusní mají dál živou vrstvu (glint, lux). Bez načteného podkladu (chyba sítě) kreslí
  41–45 přechod v barvách stylu a 100–103 své původní kreslené pozadí s hnízdem. Podklady se načtou líně, nejsou v `sw.js`.
  Vejce kreslených stylů sedí uprostřed se spodkem v 60 % výšky, dole tmavý či světlý panel s texty.
- **Album sbírky**: karty jednoho tvora leží v kapsách vedle sebe jako řada vývoje: karta vejce, karty fází od holátka, karta tvora.
  Vejce s kartou, které se ještě nevylíhlo, je za vylíhnutými tvory své skupiny (vejce doma V hnízdě, vychladlé ve Vzpomínkách).
  Vyjmutá karta vejce či fáze otevře své okno (náhled, Stáhnout, Sdílet, Šance, Vyleštit, Karta tvora). Album stylů pozná, na které kartě styl
  je (`albumOf` vrací `ck`).
- **Sloučení zařízení**: karta každého druhu jednou; kdyby se zařízení lišila, vyhraje dřívější. Viděná na kterémkoli zařízení =
  viděná. Jde s tvorem do účtu (`bonus-sync.js`, schéma beze změny), připravené pro budoucí výměnu.
- **Vývojář**: v panelu Vývojář sekce „Karty vejce a fází“: vybrat vejce nebo tvora, Karta vejce nebo Fáze 1–4 a styl (Los jako ve
  hře, kterýkoli vaječný nebo běžný styl), „Dát kartu“ ji hned odhalí (`devExtraCard`).
- **Tip Mudrlanta**: Karty vajec a věků (kdo má Hnízdo).

## 31. Profil tvora a nové okno Víc (2. 12. 2026)

Schválený návrh (mockupy ve vzhledu hry, porovnání „před a po“): místo devíti oken kolem tvora (Víc s blokem o tvorovi, O sově,
Schopnosti, Sběratelská karta, Karta vejce a fáze, Šance, Styly, Vyleštit, Parťák a strážce) je jeden **profil tvora** pro tvora
i vejce a okno **Víc** má jen věci hnízda. (HTML `nest-profile.js` bez stavu a DOMu; okno, události, kreslení karet a otáčení
`nest-ui.js` `openProfile`, `drawProfile`, `paintProfile`, `onProfile`, `showCard`; třídy `hn-pf-*` a `hn-vic-tile` v `src/input.css`;
testy `tests/e2e-nest-profil.test.js` a upravené e2e testy Hnízda.)

- **Kde se otevře** (žádné dvě cesty k témuž): v Hnízdě (i v lípě, skále a krmítku) klepnutí na **jméno tvora nad obrázkem**
  (tlačítko s nenápadnou šipkou; klepnutí na tvora dál hladí a přetahování věcí zůstává). V Sovím lese klepnutí na **sovu** (zároveň
  ji pohladí a vybere) i na její **kartičku** dole; kartička si nechá rychlá tlačítka Dárek a Do hnízda, podržení sovu jen hladí.
  Ve **Skladu vajec** (Tržnice) klepnutí na vejce. Tlačítko **Karta** v Albu sbírky, v Albu stylů karet (karta v tom stylu), ve
  foťáku a po odhalení karty otevře profil na záložce Karty s tou kartou. **Vzpomínky** profil nemají (rozhodnutí hráče): jejich karta
  z alba se otevře v samostatném okně karty jako dřív.
- **Hlavička**: obrázek tvora (šťastné oči, třpyt barvy) na výřezu scény, kde je (les, dub, lípa, skála, krmítko), druh (super tvor
  s „pohádkový tvor“), fáze a věk („Mladá sova · Dospívající za 21 dní“, dospělý „Dospělá · v Sovím lese“), ustálená barva s puntíkem
  („Rezavá · přirozená forma“), štítky Parťák v tréninku a Strážce hnízda. Nadpis okna je jméno, **tužka** v záhlaví ho přejmenuje
  (po uložení zpět do profilu). Vejce: název, vzácnost, vzhled a kde je; druh se neprozradí.
- **Záložky** (tři stejně velké): **O tvorovi** (u vejce **O vejci**): fakt o druhu a pravdivá věta o formě či nápověda, kam barva
  míří; řádky Povaha, Má nejradši (oblíbené jídlo a hračky s obrázky, „Ještě něco objevíš“), Vylíhl(a) se (datum, z jakého vejce,
  dospělost, číslo tvora, znamení). U vejce Vejce (vzhled, karta vejce), Kde je (sklad: kolik dní ještě vydrží), Líhnutí, Máš ho od.
  **Schopnosti** (u vejce zamčené): čtyři vlastnosti s pírky a větou, kdy rostou, věta, kdy tvor roste podle místa a role, co dnes
  poroste, talent, obory s kapkami (u mladého i věta, co je obor a kapka), naučená věta. **Karty**: vlevo náhled vybrané karty
  (otáčí se prstem, `nest-tilt.js`), vpravo řada Vejce → čtyři fáze → Dospělý se stavem (uložená se štítkem vzácnosti a miniaturou,
  Uložit teď, Jen doma, Neuložená, Později, Po vylíhnutí, V dospělosti, Jen vzácná vejce), pod tím nástroje: Stáhnout, Sdílet, Šance,
  u karty za dospělost Styly a Vyleštit, u karty, kterou jde uložit, Uložit kartu, u mladého tvora šance karty za dospělost. Na
  záložce Karty je počet karet a **tečka**, když jde uložit kartu fáze. Šance, Styly a Vyleštit zůstávají jako podokna a Zpět (i výběr
  stylu a Hotovo po leštění) vede do profilu na Karty.
- **Akce dole** (přilepené jako hlavička okna, ikona nad popiskem): v lese Za parťáka, Za strážce (zapnuté svítí), Přestěhovat
  (zavře okno a ukáže volné větve) a Další (Vzít do hnízda, jen když je hnízdo volné, jinak šedé s vysvětlením; Vypustit do divočiny
  s potvrzením). Mladý tvor doma: Další (Předat do dobrých rukou s potvrzením). Dospělý doma: Do lesa (s potvrzením). Vejce ve skladu
  (i mládě u babičky): Do hnízda (výběr hnízda, je-li jich víc) a Další (Předat). Potvrzení „Nechat si“, „Nechat tady“ a „Nechat
  v lese“ vracejí do profilu. Vyfotit v profilu není (foťák zůstává ve scéně, rozhodnutí hráče).
- **Zapamatování**: profil si pamatuje poslední záložku (`localStorage` `mudrlant.nestProfileTab`, v try/catch, jen v zařízení);
  vstup Karta otevře rovnou Karty.
- **Malý telefon**: na nízkém displeji (do 770 px výšky nebo okno s `.fit-short`) se hlavička zmenší (menší obrázek, popisek řádku
  na stejném řádku jako hodnota), na záložce Schopnosti se schová štítek role, barva a věta o oborech, ať se vše vejde bez posouvání
  na 360 × 640 i 390 × 780 ve světlém i tmavém režimu. Nic se nezkracuje třemi tečkami.
- **Okno Víc**: jen věci hnízda v mřížce 2 × 3 **stejně velkých dlaždic** s obrázky: Zásoba, Sklad vajec, Album sbírky, Výzdoba,
  Parťák a strážce (výběr ze všech sov zůstává), Hlídání; pod nimi věta „Jméno, schopnosti a karty tvora najdeš v jeho profilu.
  Klepni na jméno nad obrázkem.“ a ve vývojářském režimu Vývojář. Blok o tvorovi a Předat se přesunuly do profilu. Se zapnutými
  výměnami (`Nest.TRADE_ON`) je pod mřížkou jedna řada **Burza** (Nabídky, dražby, výměny a dárky; oddíl 34) místo tří dlaždic
  Dárky, Výměny a Burza.
- **Malované ikony**: profil a Víc berou ikony přes jediné místo `nest-profile.js` (`PAINTED`, `icon()`): ikona ze sady
  `icons/hnizdo/ikona-<id>.webp` (vlastnosti, talent, sklad, album, výzdoba, parťák a strážce, za parťáka, za strážce, přestěhovat,
  do lesa, do hnízda), dokud obrázek není, náhradní ikona.
- **Přestěhovat**: tlačítko se od 2. 12. 2026 jmenuje Přestěhovat (Přesadit znělo jako rostlina), stejně i tipy a texty.
- **Zvětšené prohlížení karty** (hlášení hráče 2. 12. 2026): ťuknutí bez tažení na náhled v záložce Karty navíc otevře stejně
  velké prohlížení jako vyjmutá karta v albu (`.hn-zoom*`, `nest-tilt.js` `Tilt.zoom`), se stejným obsahem (statický styl i
  třpytivý náhled nejvzácnějších stylů) a tlačítkem Zavřít; zavře se i klepnutím mimo kartu. Tažení přímo v náhledu kartu dál
  jen otáčí, jako dřív. Rozlišuje je `Tilt.wrap`'s `onTap` (zavolá se jen při prostém ťuknutí, ne při tažení ani dvojklepnutí),
  použité zatím jen tady.
- **Tip Mudrlanta**: Profil tvora; tipy, které zmiňovaly stará okna (Vypustit, Sovy na větvích, Schopnosti, Strážce, Foťák, Karta
  jako skutečná, Karty vajec a věků), vedou do profilu.
- **Tipy Mudrlanta**: Styly karet (kdo má v lese dospělého).

## 26. Úroveň moudrosti dospělých v Sovím lese (6. 12. 2026)

Rozhodnutí hráče: dospělí tvorové v Sovím lese se můžou dál učit. Mládě se učí doma jako potřeba navíc (oddíl 22, `EXTRA_NEEDS.uceni`),
dospělý v lese stejnou otázkou z kvízu (stejné okno, stejná záložní otázka `learnQuestion` bez sítě) a každá správná odpověď mu
přidá **bod moudrosti**.

- **Kde**: profil sovy v lese (klepnutí na kartičku vybrané sovy, `openOwlInfo`) má blok **Úroveň moudrosti N** s hvězdičkami 1–10,
  ukazatelem k další úrovni (`<progress>`, žádný inline styl), větou „Ještě X správných odpovědí do úrovně N+1, ta přinese …“
  a tlačítkem **Učit se: otázka z kvízu**. Kartička sovy v lese má u jména zlatý odznak **★N** (jen když se už učila) a čepičku,
  když se dnes ještě může učit. Sběratelská karta (`nest-card.js render`) nakreslí v pravém horním rohu malou zlatou pečeť
  s hvězdou a číslem úrovně, nad všemi 30 styly stejně (`cardData.wisdom`, 0 = neučil se, karta beze změny; `canvas.dataset.wisdom`).
- **Jednou denně a tvora** (`wisdomReady`: dospělý, `c.w === 'forest'`, dnes se ještě neučil). Špatná odpověď nic nebere, dá jinou
  otázku. Samotná správná odpověď peříčka nedává (proti farmení), jen bod, naučenou větu (`c.ln`/`c.lt` jako u mláděte, tvor ji
  pak má na kartě) a aktivitu Moudrost pro schopnosti (`addAct m`).
- **Úrovně** (`WISDOM_XP`, body od kterých úroveň platí): 1 = 0, 2 = 2, 3 = 5, 4 = 9, 5 = 14, 6 = 20, 7 = 27, 8 = 35, 9 = 44,
  10 = 54. Rozestupy rostou o jeden bod, úroveň 10 je asi za 54 dní učení. Úroveň 1 má každý dospělý.
- **Dárky za úroveň** (`WISDOM_REWARDS`, přes `grant` pod klíčem `moud|tvor|úroveň`, takže každý jen jednou, i po sloučení dvou
  zařízení): sudé úrovně peříčka (2: 3, 4: 5, 6: 8, 8: 10, 10: 20 a k tomu předmět), liché úrovně 3, 5, 7, 9 předmět z Tržnice
  (`GAME_ITEMS.basic`, losovaný ze semínka; nad stropem běžných předmětů se promění v peříčko) a 2 peříčka.
- **Dárky z lesa**: moudrý obyvatel nosí dárek častěji (`giftReady`): úroveň 5 a víc 30 %, úroveň 8 a víc 35 % (jinak 25 %).
  Vyzvednutí zůstává jednou za den a tvora (`dar|tvor|den`).
- **Uložení**: `c.mw` (body, strop 9999) a `c.mwd` (den posledního učení v lese); nepovinná pole, `parse` je zachová, `mergeCreature`
  bere maximum bodů i pozdější den. Verze uložení se nemění (nic se nepřepočítává).
- **Texty** podle rodu tvora (`Nest.isMasc`, sovy „ona“, raptor „on“): „Dnes už se učila/učil. Další otázka zítra.“
- **Testy**: `tests/nest-moudrost.test.js` (úrovně, jednou denně, dárky jednou, parse a sloučení, častější dárky, HTML profilu),
  `tests/e2e-nest-moudrost.test.js` (odznak a čepička v lese, profil na 360×640 i 390×780 světle i tmavě bez posouvání, učení
  v prohlížeči, pečeť na kartě).

## 32. Balíček karet (6. 12. 2026)

Odměna za velké úspěchy: balíček s pěti kartami tvorů, z nichž si hráč jednoho vybere a dostane jeho vejce. Logika `nest.js`
(oddíl „Balíček karet“), HTML `nest-pack.js`, průběh okna `nest-ui.js` (`openPack`), styly `src/input.css` (`.hn-pack*`).

- **Za co** (každý klíč jen jednou, i na více zařízeních):
  - ligová sezóna, ve které hráč došel až na Mistra (celá cesta lig), klíč `liga|RRRR-MM`; za každou takovou skončenou sezónu jeden;
    okno Ligové sezóny ukazuje ikonku balíčku u Mistra a v nadpisu „Mistr: balíček karet“ (`league-seasons.js` `packMonths`, `h.pack`);
  - plné mistrovství tématu (5 hvězdiček), klíč `mistr|<téma>`, navíc k odznaku; v okně Mistrovství tématu u 5 hvězdiček;
  - 365 dní série Kvízu dne (`serie|365`) a zvlášť Dnešních otázek (`dnes-serie|365`), navíc k super vzácnému vejci; v takovém
    balíčku je jistě aspoň jeden super vzácný tvor (`PACK_MIN`);
  - Zlatá truhla: když by jinak nedala nic, s šancí 10 % balíček (asi 5 % všech zlatých truhel, `CHEST_PACK`), klíč `zlata|n<truhla>`.
    Truhla Mudrlanta balíček nedává.
- **Udělení**: jen s rozehraným Hnízdem (jako ostatní odměny). Mistrovství a ligu kontroluje `app.js` `nestPacks()` po každé hře,
  po načtení ligových sezón a chvíli po spuštění; podmínka trvá, takže kdo Hnízdo začne později, balíček dostane potom. Nový
  balíček oslaví karta „Balíček karet“ s obrázkem obalu.
- **Karty**: pět různých druhů losovaných při udělení ze semínka hráče a klíče (`packCards`): vzácnost 60 % běžný, 32 % vzácný, 8 %
  super vzácný tvor (legendární jen s `LEGEND_CHANCE`), aspoň jeden vzácný; super tvor přednostně ten, kterého hráč ještě nemá.
  Sváteční tvorové a druhy bez obrázků nepadají. Karty se uloží, takže se nedají přelosovat.
- **Stav**: `state.bal` = klíč → `{ d: den udělení, c: [5 druhů], o: den otevření, p: vybraná karta 0–4 }`. Čištění (`cleanPacks`)
  bere jen známé klíče, platné druhy a nejvýš 200 balíčků; `bal` se nezkracuje jako odměny `g`. Sloučení zařízení: klíče z obou
  (nic se nezdvojí); otevřený vyhrává nad neotevřeným; když se tentýž balíček otevřel na dvou zařízeních různě, platí dřívější
  (pak menší volba) a vejce (stejné id `packId`) dostane druh podle ní, dokud se nevylíhne.
- **Otevření v Hnízdě**: neotevřené balíčky ukazuje cedulka s obalem vpravo nahoře ve scéně (pod cedulkami dalších míst, s počtem).
  Okno: obal balíčku se jemně kolébá a hráč ho roztrhne tahem prstem přes vršek (podrobnosti níž, **Obal a roztržení**); zatřese
  se, horní pruh se utrhne a odletí, tělo sjede dolů. Pak pět karet rubem nahoru vedle sebe:
  rub podle vzácnosti (`Cards.backOf`: běžný = Obyčejná, vzácný = Vzácná, super = Legendární), aktivní karta uprostřed, ostatní
  zešedlé (další vpravo vykukuje); přejetí prstem (řada s přichycením), šipky nebo klávesy. Klepnutí na aktivní kartu ji otočí
  stejnými fázemi jako nová karta tvora (`nest-reveal.js`: rub čeká a pulzuje, třes a záře, otočení, paprsky u vzácných); líc
  je hotová sběratelská karta ze Sbírky karet (podrobnosti níž, **Hotové karty v balíčku**). Vybrat jde jen otočenou kartu
  (vybírá se vejce, karty má hráč všechny); dokud nejsou otočené všechny, volba se potvrdí.
  Zavřené okno nic nevybere, balíček počká. Při „omezit pohyb“ se obal i karty jen prolnou.
- **Obal a roztržení** (6. 12. 2026): obal je obrázek od hráče, fóliový balíček se sovou Mudrlantem (`icons/hnizdo/balicek-obal.webp`,
  docs/OBRAZKY.md oddíl 65, `Pack.PACK_ART`), i v malých ikonkách (`packIcon`: cedulka v Hnízdě, oslava, okna Mistrovství tématu
  a Ligových sezón). Barvu má podle důvodu: celý obrázek včetně Mudrlanta přebarví CSS filtr třídy `.hn-pack-tint-<důvod>` (liga
  vínová = původní, mistrovství tématu smaragdové, série Kvízu dne ohnivá, série Dnešních otázek modrá, Zlatá truhla zlatá;
  `Pack.TINTS`). Nápis důvodu nad balíčkem zůstává. Obrázek je v obalu dvakrát (horní pruh a tělo, `clip-path` podél stejné
  klikaté čáry v 10 % výšky pod horním svárem, `Pack.TEAR_LINE`).
  - **Tah** (`nest-ui.js` `openPack` › `bindTear`, pointer events, prst i myš): tah musí začít v horním pásu obalu (do 30 % výšky,
    `TEAR_ZONE`), zleva doprava nebo zprava doleva (směr podle prvních 8 px, `data-pack-rip` r/l). Trhlina roste za prstem
    (`--hn-crack`), pruh se odchlipuje podle ujeté dráhy (`--hn-rip`, otáčí se kolem ještě přidržené strany), za prstem odletují
    malé cáry fólie (DOM, jen transform a opacity, nejvýš 19 naráz) a telefon krátce zabzučí (`navigator.vibrate`, je-li).
    Proměnné jen přes `style.setProperty` (přísná CSP). Po 65 % šířky (`TEAR_DONE`) se pruh utrhne a odletí ve směru tahu,
    balíček se zatřese a pokračují karty.
  - **Puštění dřív** (nebo tah přes tělo balíčku): pruh se vrátí, balíček se neotevře a nápověda „Táhni prstem přes vršek
    balíčku“ se znovu ukáže se zachvěním (`data-pack-hint="again"`). Klepnutí bez tahu, Enter a mezerník balíček otevřou rovnou
    (přístupnost). Dokud balíček nikdo netáhne, po čáře trhliny přejíždí světelná tečka (kudy táhnout).
  - **Omezit pohyb**: bez cárů, třesení, kolébání a tečky; tah funguje, po dotržení se obal jen prolne.
- **Co hráč dostane**: vejce vybraného tvora s druhem napevno (`openPack`; super tvor ze svého celoročního vejce). Do volného
  hnízda (s 2 dečkami na zahřátí), jinak do skladu, i nad limit skladu. Vejce z balíčku (`c.bal = 1`) ve skladu nikdy
  nevychladne a neroste, dokud mu hráč neuvolní místo a nevloží ho do hnízda.
- **Luxusní karta v balíčku** (6. 12. 2026): každá karta s šancí 1 % nese luxusní styl (`bal.x`, los ze semínka a klíče při
  udělení); vybraný tvor ji dostane v dospělosti. Podrobnosti v oddílu 24 (Luxusní, další cesty).
- **Sbírka karet** (6. 12. 2026, přání hráče): otevřený balíček dá hráči navíc **všech 5 karet** jako hotové sběratelské karty
  dospělé podoby druhu (bez živého tvora). Volba vejce zůstává beze změny. Logika `nest.js` (`packCollection`, `fillCollection`,
  `cleanCollection`, `mergeCollection`, `collectionList`, `sbCardData`), los stylu `nest-cards.js` (`packCardRoll`), album
  `nest-album.js` (`albumTabs`, `collectionHtml`) a `nest-ui.js` (`openAlbum(tab)`), testy `tests/nest-balicek.test.js`,
  `tests/nest-karty.test.js`, `tests/e2e-nest-balicek.test.js`.
  - **Los**: styl ze semínka hráče, klíče balíčku a pořadí karty (`<klíč>|sbirka|<k>`), stejné na všech zařízeních. Vzácnost stylu
    podle šancí tvora jako u běžných karet (`CLASSES`, `classOf` podle vzácnosti druhu; forma sovy vzácnost nemění), **bez pojistky**
    (karty sbírky se do ní nepočítají, pojistka zůstává jen pro karty tvorů). Vaječné styly ne. **Luxusní karta balíčku** (`bal.x`)
    je ve sbírce rovnou luxusní kartou v tom stylu **a k tomu** ji vybraný tvor dál dostane v dospělosti (rozhodnutí: hráč o nic
    nepřijde, sbírka ukáže luxusní kartu hned). **Forma**: sova s barevnými formami (puštík, výreček, sova pálená, puštík bělavý)
    dostane formu losem podle skutečné četnosti (`OWL_FORMS`, bez vymyšlené Měsíční), ostatní druhy (i super tvorové) jsou
    v původní barvě. Póza ze semínka a klíče karty.
  - **Stav**: `state.sb` = `<klíč balíčku>#<pořadí 0–4>` → `{ sp druh, s styl, c forma (jen když není Původní), d den otevření }`.
    Karty se uloží (pozdější změna tabulek je nezmění). Čištění: jen platné klíče, známé druhy, styly karet, formy, které druh má;
    nejvýš `SB_MAX` = 1000 (200 balíčků × 5), zůstanou nejnovější. Sloučení zařízení: klíče z obou, stejný klíč jednou (dřívější
    den, pak menší zápis), takže se nic nezdvojí. **Zpětně**: balíčky otevřené před sbírkou se doplní při usazení (`settleCards`,
    stejný los, den = den otevření), hráč o karty nepřijde.
  - **Karta**: kreslí ji `nest-card.js` jako dospělý druh (`ck: 'b'`): jméno druhu, latinsky, fakt, talent druhu; vlastnosti,
    povaha a obor nejsou (žádný tvor je nezažil). Místo „Vylíhl se“ „Z balíčku“ a den otevření, poznámka „Sběratelská karta
    z balíčku karet.“, v novinách titulek „Z balíčku karet: …“, v pasu Původ „Balíček karet“.
  - **Výsledek otevření**: pod větou o vejci „Všech 5 karet z balíčku přibylo do Sbírky karet v Albu.“ a tlačítko Sbírka karet
    (otevře Album na té záložce). Obal balíčku a roztržení se nemění.
  - **Album sbírky má dvě záložky**: **Mí tvorové** (dosavadní obsah, karty vychovaných tvorů) a **Sbírka karet** (karty z balíčků).
    Ve sbírce jen nasbírané karty od nejvzácnějšího stylu, pak od nejvzácnějšího druhu, pak podle druhu; **žádné „X z Y“** ani
    prázdná místa za chybějící druhy (tvorové budou přibývat), nad albem jen „Nasbírané karty: N · z balíčků karet“. Stejné
    sběratelské album (`nest-binder.js`, mezipaměť `balicky`), klepnutí kartu zvětší (bez tlačítka Karta, karta nemá tvora).
    Prázdná sbírka: „Zatím tu žádná karta není. Karty přibývají z balíčků karet: z každého otevřeného balíčku sem přijde všech 5 karet.“
  - **Hotové karty v balíčku** (6. 12. 2026, přání hráče: ať balíček působí jako opravdový balíček karet): líc každé z 5 karet
    je přesně ta karta, která přibude do Sbírky karet, kreslená `nest-card.js` v losovaném stylu (rám, pozadí, tvor ve formě a póze,
    jméno, sériové číslo, luxusní materiál). Data dává `nest-pack.js` `previewCards`: kopie stavu s dnešním dnem otevření,
    `fillCollection` a `sbCardData`, takže styl, forma, póza, číslo i LIST Č. jsou totožné s kartou ve sbírce po otevření (test
    `tests/nest-balicek.test.js`, v prohlížeči styl a číslo líce proti `state.sb`). Stav se tím nemění.
    - **Kreslení předem** (`nest-ui.js` `openPack` › `prepFaces`): hned po otevření okna, během čekání na roztržení, jedna karta po
      druhé s pauzou (`requestIdleCallback`), během tahu prstem se čeká; plátno 1080 × 1512 se zmenší na šířku karty podle hustoty
      pixelů a uloží jako WebP (`blob:` URL, uvolní se při dalším balíčku). Do nakreslení je na líci zástupce (dřívější líc: tvor na
      barevném přechodu se štítkem vzácnosti tvora a jménem); otočení počká na nakreslený líc nejdéle 4 s (`nest-reveal.js` `ready`).
    - **Štítky pod kartami** (aktivní karta, jeden řádek bez přetečení): vzácnost stylu karty (Obyčejná karta až Luxusní karta,
      barvy `.hn-tier` jako v okně karty) až po otočení, vzácnost tvora (Běžný, Vzácný, Super vzácný, Legendární tvor) i před ním
      (rub ji napoví). Karta v luxusním stylu má dál kovový odlesk (`.hn-reveal-sheen`), i když styl padl losem.
    - **Texty**: úvodní věta nad kartami „Všech 5 karet přibude do Sbírky karet. Jednoho tvora si vyber jako vejce.“ (2 řádky na
      360 px), po otočení „Klepnutím kartu zvětšíš. Přejeď prstem na další kartu.“, tlačítko „Vejce tohoto tvora: <druh>“; při
      potvrzení je otázka ve větě nad kartami a dole jen „Ještě ne“ a „Ano, toto vejce“ (okno se nezvětší). Pod obalem „Všech 5 karet
      přibude do Sbírky karet. Jednoho tvora si vybereš jako vejce.“
    - **Zvětšení**: klepnutí na otočenou aktivní kartu ji zvětší jako v albu (`nest-binder.js` `zoomHtml` s tlačítkem „Zpět ke
      kartám“, otáčení prstem `nest-tilt.js`, živé vrstvy nejvzácnějších stylů); Escape nebo Zpět ji vrátí. Přejíždění řadou se
      nemění (klepnutí na neaktivní kartu ji jen přisune doprostřed). Zvětšená karta bez druhého tlačítka má tlačítko zpět přes celou
      šířku (i ve Sbírce karet v albu).
    - **Velikost**: výšku řady (`--hn-pack-h`) dopočítá `fitRow` tak, aby se okno vešlo bez posouvání a karta byla co největší
      (nejvýš 78 % šířky řady, další karta vykukuje): na 360×640 asi 223 × 312 px, na 390×780 asi 247 × 346 px; přepočet při změně
      velikosti okna. Snímky `tests/e2e-nest-balicek.test.js` (skutečné obrázky tvorů, 360×640 světle, 390×780 tmavě).
  - **Album stylů**: styly ze sbírky jsou **objevené styly** (zapíšou se do `state.ka`, `cardAlbum` je ukáže), takže se počítají
    i do milníku 50 stylů (luxusní karta). Styl, který hráč má jen ve sbírce, ukáže v kapse kartu ze sbírky.

## 33. Výměny mezi hráči: dar kamarádovi (6. 12. 2026, za vypínačem)

Hráč může darovat příteli vejce ze skladu nebo dospělého tvora ze Sovího lesa. Všechno je **za vypínačem** `Nest.TRADE_ON = false`:
serverová část (blok 55 na konci `supabase/schema.sql`) zatím není nasazená. Ve vývojářském režimu jde výměny zapnout na zkoušku
v Nastavení, řádek **Výměny v Hnízdě** (`localStorage` `mudrlant.dev.vymeny`, `app.js` `tradeForced`); bez nasazeného bloku 55
okna jen ohlásí „Výměny zatím na serveru nejsou.“ Logika `nest.js` (oddíl „Výměny mezi hráči“), okna `nest-ui.js` (`openGift`,
`giftsPart` v okně Burza, oddíl 34), položka v Další `nest-profile.js` (`moreItems`, `opts.trade`), volání serveru `social.js` (`nestGift*`), napojení
`app.js` (`deps.trade`). Testy `tests/nest-vymena.test.js`, `tests/e2e-nest-vymena.test.js`.

- **Co jde darovat**: vejce ve skladu a dospělý tvor v Sovím lese (`giftKind`). Mladý tvor a tvor v hnízdě ne (potřebuje péči,
  hnízdo se nepředává); profil řekne proč (položka v Další je šedá s důvodem). Druhy bez obrázků (`ready: false`) ne.
- **Postup u dárce**: profil tvora › Další › **Darovat kamarádovi** › výběr přítele (jen přijatá přátelství z `friends_list`,
  po 4 na stránce, bez posouvání) › potvrzení („Petr dostane Hůhů. U tebe zůstane vzpomínka.“) › Darovat. Vzácný dar
  (`giftSpecial`: legendární, sváteční, super vzácný) má v potvrzení větu proč je vzácný a zaškrtávátko **Opravdu chci
  darovat**; bez něj tlačítko nejde stisknout. Bez přihlášení okno řekne, že výměny jdou jen s účtem.
- **Odebrání až po potvrzení serveru**: `prepareGift` jen připraví klíč a náhled, nic nemění. Teprve úspěšné `nest_gift_send`
  zavolá `giftOut`: tvor se stane vzpomínkou (`w: 'memory'`, `end: 'gift'`, `gk` = klíč daru, `kd` = komu), ve Vzpomínkách
  „Darováno: Petr“, v Albu sbírky zůstane. Chyba serveru (limit, ne přítel, výpadek) se ukáže v okně a tvor zůstane. Byl-li tvor
  parťákem nebo strážcem, role se uvolní.
- **Schránka Dárky** (okno Burza › Kamarádi › Dárky, oddíl 34; dřív samostatná dlaždice ve Víc): dárky na cestě ke mně (Přijmout / Odmítnout) a moje dary, které nikdo
  nepřijal (odmítnuté nebo po 30 dnech nevyzvednuté: Vzít zpět), po 2 na stránce. Přijetí: nejdřív `nest_gift_claim` na serveru,
  pak `giftIn`; vejce jde do skladu (i nad limit, nevychladne), dospělý do Sovího lesa. Tvor si nese `dr` (den, kdy přišel)
  a `od` (od koho). Odmítnutý dárek se vrátí dárci do jeho schránky, ten si ho vezme zpět (`giftBack`, vzpomínka ožije).
- **Proti zneužití** (hlídá server, aplikace to jen předem řekne):
  - jen přátelům (přijaté přátelství, ne blokovanému; blok přátelství zruší a dárky od blokovaného se ve schránce neukážou);
  - nejvýš **3 dary denně** (pražský den, `GIFT_DAY_MAX`), u příjemce nejvýš 20 nevyzvednutých dárků;
  - tvora z dárku **30 dní nejde darovat dál** (`GIFT_REGIFT_DAYS`, v aplikaci podle `c.dr`, na serveru podle přijatých darů
    i podle `dr` v Hnízdě v účtu), tentýž tvor nemůže být na cestě dvakrát;
  - obsah dárku bere server z Hnízda uloženého v účtu (`bonus_progress.data.hnizdo.c[id]`, blok 52), ne od aplikace: podvržený
    tvor, barva nebo moudrost neprojde. Tvor, který ještě není v účtu, se nepošle („Zkus to za chvíli.“);
  - vzácné dary s potvrzením zaškrtnutím (viz výše).
- **Idempotentní klíče, nic se nezdvojí**:
  - klíč daru `giftKey` = `<id tvora>-<otisk semínka, id a dne, kdy tvor přišel>`: stejný na všech zařízeních (semínko se slučuje),
    server má `unique (from_id, gift_key)`. Druhé zařízení, které chce tentýž tvor darovat (i jinému příteli), dostane zpět
    původní dar (`dup`) a tvora odebere s ním. Tvor, který se vrátil jako nový dárek, má nové `dr`, a tedy nový klíč;
  - přijetí má pevný klíč odměny `vym|<id dárku>` (prázdná odměna v `g`), vzetí zpět `vymz|<id dárku>`: podruhé nic nepřidají;
  - id přijatého tvora je původní id (volné, nebo vlastní darovaná vzpomínka, která se tím vrací), jinak odvozené z id dárku
    (`incomingId`), takže dvě zařízení dají tvorovi stejné id a sloučení ho spojí;
  - sloučení (`mergeCreature`): darovaný tvor (`end: 'gift'`) zůstane darovaný, i když druhé zařízení s ním mezitím pohnulo
    (novější `at`). Ožije jen tvor, který se vrátil jako dárek (`dr` a novější `at` než darování);
  - ztracená odpověď: schránka při každém otevření srovná stav se serverem (`reconcileGifts`): moje odeslané dary (`out`)
    tvora odeberou i na zařízení, kde se o daru neví; přijaté (`got`, 60 dní) se doplní, když přijetí prošlo, ale odpověď ne;
    vzaté zpět (`back` se stavem `returned`) se obnoví.
- **Data v zařízení** (nová nepovinná pole tvora, verze stavu se nemění): `dr`, `od`, `gk`, `kd`; konec `end: 'gift'`.
  Darované vejce (`dr`) ve skladu nevychladne. Dárek obsahuje celého tvora (jméno, barvu, karty, schopnosti, moudrost, objevy),
  bez péče, nemocí, místa a údajů o darech; dospělému se dny růstu sečtou do `gn`.
- **SQL** (blok 55, `if not exists` / `or replace`, jde spustit opakovaně): tabulka `nest_gifts` (`id`, `from_id`, `to_id`,
  `gift_key`, `creature_id`, `kind` egg | tvor, `payload` do 16 kB, `status` sent | claimed | declined | returned, `created_at`,
  `done_at`; RLS: čte jen dárce a příjemce, zapisují jen funkce). Funkce (security definer, jen `authenticated`):
  `nest_gift_send(p_to, p_key, p_creature)`, `nest_gift_inbox()` (in, got, out, back, today, limit), `nest_gift_claim(p_id)`
  (příjemce přijme, dárce vezme zpět; řádek se zamkne, takže obojí naráz nejde), `nest_gift_decline(p_id)`. Stav `expired`
  počítá `nest_gift_json` (na cestě déle než 30 dní). **Před zapnutím**: spustit blok 55, zvýšit `schema_version()` na 55 spolu
  s `REQUIRED_SCHEMA` v `app.js`, přidat dary do `export_my_data` a přepnout `TRADE_ON` na `true`.
- **Otevřené otázky pro majitele**: limity (3 dary denně, 30 dní zákaz dalšího darování, 30 dní na vyzvednutí, 20 dárků ve
  schránce) a zda smí darovat i mladší tvor.

### 33b. Výměna dvou tvorů (rozhodnutí majitele 6. 12. 2026, za stejným vypínačem)

Tvor za tvora (nebo vejce) mezi dvěma přáteli, stejný vypínač `Nest.TRADE_ON` i vývojářský přepínač `mudrlant.dev.vymeny`.
Logika `nest.js` (oddíl „Výměna dvou tvorů“), okna `nest-ui.js` (`openTrade`, `tradesPart` v okně Burza, oddíl 34), položka v Další `nest-profile.js`
(`moreItems`, id `trade`), volání serveru `social.js` (`nestTrade*`), napojení `app.js` (`deps.trade.items/offer/trades/accept/close`),
SQL blok 56 na konci `supabase/schema.sql`. Testy `tests/nest-vymena.test.js` a `tests/e2e-nest-vymena.test.js`.

- **Postup u A (nabízí)**: profil tvora › Další › **Vyměnit s kamarádem** › výběr přítele (jen přijatá přátelství, po 4) ›
  **Co chceš za to?**: tvorové přítele po 4 na stránce (mřížka 2 × 2) ze serverové kopie jeho Hnízda (`nest_trade_items` čte
  `bonus_progress.data.hnizdo.c` přítele stejně jako dar čte Hnízdo dárce), nebo **Ať vybere kamarád** › potvrzení Dáš ⇄ Dostaneš
  („Pro: Petr. Než odpoví, nejdéle 7 dní, bude Hůhů v úschově.“) › **Nabídnout**. Vzácný tvor (legendární, sváteční, super) má
  zaškrtávátko **Opravdu chci vyměnit**.
- **Úschova**: teprve úspěšné `nest_trade_offer` zavolá `tradeOut`: tvor se stane vzpomínkou `end: 'trade'` s klíčem nabídky
  (`gk`) a jménem přítele (`kd`), ve Vzpomínkách „Výměna: Petr“. Nejde ho tak mezitím darovat, vystavit na burze ani nabídnout podruhé. Chyba
  serveru tvora nechá.
- **Výměny** (okno Burza › Kamarádi › Výměny, oddíl 34; dřív samostatné okno z dlaždice ve Víc): nabídky pro mě
  („Od: Petr“, „Chce: Sýkorka“ s obrázkem, nebo „Vybereš, co dáš“; **Odmítnout** / **Vyměnit**) a moje čekající nabídky („Pro: Eva ·
  čeká na odpověď“, **Zrušit nabídku**), po 2 na stránce. Vyměnit: když A chce konkrétního tvora, rovnou potvrzení; jinak výběr
  vlastního vejce ze skladu nebo dospělého z lesa (`Nest.tradeable`, po 4) a potvrzení. Po přijetí `tradeOut` (můj tvor) a `tradeIn`
  (tvor od přítele do lesa či do skladu, `dr` a `od` jako u daru).
- **Server, jedna atomická funkce** `nest_trade_accept(p_id, p_key, p_creature)`: řádek výměny `for update`, zámek hráče
  (`pg_advisory_xact_lock`), kontrola stavu, platnosti (7 dní), přátelství, přání A (`want_id`), tvora B z jeho Hnízda v účtu, a obě
  strany zapíše naráz (`status = 'accepted'`, `back_key`, `back_creature`, `back_payload`). Unikátní `(to_id, back_key)` a kontrola
  „odešel dřív, než se Hnízdo uložilo“ (`created_at`/`done_at` > `bonus_progress.updated_at`) brání dát jednoho tvora do dvou výměn.
- **Idempotentní klíče**: klíč nabídky `tradeKey` = `<id>-t<otisk semínka, id, dne příchodu a dne návratu tz>` (jiný než u daru,
  stejný na všech zařízeních), server `unique (from_id, offer_key)`; tvor, který přijde z výměny, pevný klíč odměny
  **`vymt|<id výměny>`**; návrat nevyřízené nabídky **`vymtz|<id výměny>`**. Id přijatého tvora jako u daru (`incomingId`), jen
  vlastní vzpomínka z téže výměny se nepřepíše (kolize id obou tvorů).
- **Srovnání** při každém otevření okna (`reconcileTrades`): moje nabídky `out` (offered/accepted: tvor do úschovy i na zařízení,
  které o nabídce neví; accepted: tvor od přítele; declined/cancelled/expired: návrat `tradeBack`, tvor dostane `tz` = den návratu)
  a přijaté `acc` (můj tvor pryč, tvor od A u mě). Sloučení zařízení (`mergeCreature`): konce `gift`, `trade`, `sold` a `burza` jsou trvalé
  (`GONE_ENDS`), ožije jen tvor s novějším přesunem a `dr` (znovu přišel) nebo `tz` (vrátil se z nevyřízené výměny). Vrácení daru
  (`giftBack`) teď také zapíše `tz`, takže vrácený dar po sloučení se starou vzpomínkou zůstane doma.
- **Pravidla jako u daru**: jen přátelé, vejce ze skladu nebo dospělý z lesa, 30 dní od příchodu (dárek či výměna) nejde vyměnit,
  vzácné s potvrzením. Navíc: **3 nabídky denně** (`TRADE_DAY_MAX`, počítá se zvlášť od darů), najednou nejvýš **5 otevřených
  nabídek**, u příjemce nejvýš 20, nabídka platí **7 dní** (`TRADE_EXPIRE_DAYS`, pak se tvor vrátí).
- **SQL blok 56** (nenasazený, `if not exists` / `or replace`): tabulka `nest_trades` (`offer_key`, `creature_id`, `kind`, `payload`,
  `want_id`, `status` offered | accepted | declined | cancelled, `back_*`, RLS: čtou jen oba hráči, píší jen funkce); funkce
  (security definer, jen `authenticated`): `nest_trade_items(p_friend)`, `nest_trade_offer(p_to, p_key, p_creature, p_want)`,
  `nest_trade_accept(p_id, p_key, p_creature)`, `nest_trade_close(p_id)` (příjemce odmítne, nabízející zruší), `nest_trade_inbox()`
  (in, out, acc, today, open, limit); pomocné `nest_trade_item`, `nest_trade_friends`, `nest_trade_json` klient volat nemůže.
  Blok je vyzkoušený na PostgreSQL 16 s náhradními tabulkami (nabídka, dvakrát stejný klíč, mladý tvor, cizí hráč, přání, přijetí
  jiným tvorem, opakované přijetí, jeden tvor do dvou výměn, odmítnutí). **Před zapnutím**: spustit bloky 55 a 56, `schema_version()`
  na 56 spolu s `REQUIRED_SCHEMA`, přidat dary i výměny do `export_my_data`, `TRADE_ON = true`.

#### Výměna karet (6. 12. 2026, za stejným vypínačem)

Karta za kartu mezi dvěma přáteli. Karta je buď karta ze **Sbírky karet** (`state.sb`, oddíl 32), nebo **jeden styl karty tvora**
(`c.kr`, oddíl 24). Odkaz na kartu (`CARD_REF`): `sb:<klíč ve sbírce>` nebo `kr:<id tvora>:<styl>`. Logika `nest.js` (oddíl „Výměna
karet“), okna `nest-ui.js` (`openCardTrade`, řádky karet v `tradesPart`), volání serveru `social.js` (`nestCard*`), napojení `app.js`
(`deps.trade.cardItems/cardOffer/cardTrades/cardAccept/cardClose`), SQL blok **59** na konci `supabase/schema.sql`. Testy
`tests/nest-vymena-karet.test.js`, `tests/sql-nest-karty.test.js` a `tests/e2e-nest-vymena-karet.test.js`. Dárky, Výměny i Burza
jsou od 6. 12. 2026 jedno celoobrazovkové okno Burza (oddíl 34, „Jedno okno Burza“).

- **Odkud**: Album › Sbírka karet › karta ve zvětšení › **Vyměnit kartu**, nebo karta tvora › Styly karty › **Vyměnit kartu** ›
  která karta (styly tvora, které jde vyměnit, po 4). Pak výběr přítele (jen přijatá přátelství) › **Co chceš za to?** (karty
  přítele po 4, server je čte z jeho Hnízda v účtu: `nest_card_items`) nebo **Ať vybere kamarád** › potvrzení Dáš ⇄ Dostaneš ›
  **Nabídnout**. Legendární a vzácnější karta (`cardSpecial` = `rare`) i luxusní (`luxus`) má zaškrtávátko **Opravdu chci vyměnit**.
- **Výměny** (Burza › Kamarádi › Výměny): tvorové i karty v jednom seznamu (nejdřív nabídky pro mě, pak moje), karta má ikonu karet, tvor ikonu ptáka.
  U karty „Chce: Hůhů: Akvarel“ s malou kartou, nebo „Vybereš, kterou kartu dáš“ (výběr ze Sbírky karet i stylů tvorů, po 4).
  Přijetí: potvrzení, server zapíše obě strany naráz (`nest_card_accept`), pak `tradeCardOut` (moje karta odejde) a `cardIn`.
- **Přijatá karta jde vždy do Sbírky karet** pod klíčem `vymk|<id výměny>#0` s původem **„Z výměny“** (`z: 1`, `od` = přezdívka,
  `o` = póza), pevná odměna `vymk|<id>`, takže ji druhé zařízení nepřidá podruhé. Dál vyměnit ji jde až po 30 dnech.
- **Tvor si nechá aspoň jednu kartu**: poslední styl vyměnit nejde (klient i server). Když odejde nasazená karta, nasadí se
  nejvzácnější zbylá (`fixWorn`).
- **Úschova** až po potvrzení serveru (`tradeCardOut`; po sloučení s burzou se funkce výměny karet, které se jmenovaly stejně jako
  funkce burzy, jmenují `tradeCardOut`, `tradeCardKey`, `tradeCardCheck`, `tradeCardSpecial`): styl tvora dostane záznam v `kr.g` (`{ k: klíč, s, d }`, styl je skrytý, dokud
  ho nepřebije novější los nebo leštění), karta ze sbírky záznam v `state.kx` (záznam ve `sb` zůstane, ať ho `fillCollection`
  nevzkřísí, jen se nezobrazuje). Odmítnutí, zrušení a vypršení (7 dní) kartu vrátí (`cardBack`, odměna `vymkz|<id>`, záznam
  `b: 1`); při sloučení zařízení návrat vyhrává. Karta dávaná při přijetí má `a: 1` a do denního limitu se nepočítá.
- **Klíče**: klíč nabídky `tradeCardKey` je stejný na všech zařízeních a po návratu karty se změní; server `unique (from_id, offer_key)`
  a `unique (to_id, back_key)`. Srovnání se serverem při každém otevření Výměn (`reconcileCardTrades`).
- **Limity**: 3 nabídky karet denně (`CARD_TRADE_DAY_MAX`, zvlášť od tvorů), najednou nejvýš 5 otevřených, u příjemce nejvýš 20,
  platnost 7 dní.
- **SQL blok 59** (nenasazený, `if not exists` / `or replace`, jde spustit opakovaně): tabulka `nest_card_trades` (`offer_key`,
  `card`, `payload`, `want`, `status` offered | accepted | declined | cancelled, `back_*`; RLS: čtou jen oba hráči). Funkce pro
  `authenticated`: `nest_card_items(p_friend)`, `nest_card_offer(p_to, p_key, p_card, p_want)`, `nest_card_accept(p_id, p_key, p_card)`,
  `nest_card_close(p_id)`, `nest_card_inbox()`. Pomocná `nest_card_item` ověří kartu v Hnízdě v účtu (úschova `kx` a `kr.g`, poslední
  karta tvora, vzpomínka, 30 dní u karty z výměny, otevřená nabídka téže karty, „odešla dřív, než se Hnízdo uložilo“). Vyzkoušeno
  jen na místním PostgreSQL 16. **Před zapnutím**: spustit blok 59 (po 55 až 58), zvýšit `schema_version()` spolu
  s `REQUIRED_SCHEMA`, přidat výměny karet do `export_my_data`.
- **Výměna a burza karet se navzájem vylučují** (po sloučení s Burzou v2, oddíl 34). Klient: úschovy se navzájem vidí
  (`sbInTrade` = `state.kx`, `sbOnMarket` = `state.sbb`, `sbHidden` = kterákoli z nich; `styleInTrade` = `kr.g`, `styleOnMarket` =
  `kr.b`, styl v úschově navíc není v `kr.s`), takže karta na burze se nenabídne k výměně („Tahle karta je na burze. Vyměnit ji jde
  až po stažení z burzy.“) a karta ve výměně se nenabídne na burzu („Tahle karta je ve výměně s kamarádem. Na burzu ji teď dát
  nejde.“). Klíče karet sbírky jsou společné (`SB_KEY`, `CARD_REF`, klíč alba): karta koupená na burze (`burza|<id>`) jde vyměnit
  a karta z výměny (`vymk|<id>#0`) prodat. Server: `nest_card_item` (blok 59) odmítne kartu v živé či prodané nabídce `nest_market`
  i kartu tvora, který je na burze, a úschovu `sbb` z Hnízda v účtu; `nest_market_card` (blok 58) volá `nest_card_busy` (blok 59:
  otevřená nabídka v `nest_card_trades`, vyměněná karta, úschova `kx`/`kr.g`; vnořené `if` s `to_regprocedure`, ať blok 58 jde
  spustit i bez bloku 59). Výměna karet bere stejný zámek hráče jako dary, výměny tvorů a burza (`nest_trade:<hráč>`), takže souběh
  nabídky na burzu a do výměny téže karty projde jen jednou. Test `tests/sql-nest-karty.test.js` (poslední krok)
  a `tests/nest-vymena-karet.test.js`.

## 34. Burza: prodej tvorů jiným hráčům (6. 12. 2026, za vypínačem výměn)

Přání hráče: „Chtěl jsem, aby se dali tvorové prodat, ale jen ostatním hráčům za různé věci, co si hráč nakliká, taková burza.“
Rozhodnutí majitele: **prodej hře se ruší** (Prodat v Další i v Tržnici › Sklad zmizelo, ve skladu je zase **Předat do dobrých
rukou** jako dřív) a místo něj je **burza mezi hráči**. Stejný vypínač jako dary a výměny (`Nest.TRADE_ON`, vývojářský přepínač
„Výměny v Hnízdě“). Logika `nest.js` (oddíl „Burza“), okna `nest-ui.js` (`openBurza`, `openSell`) a `nest-burza-ui.js` (vzhled okna Burza), položka v Další `nest-profile.js`
(id `market`), volání serveru `social.js` (`nestMarket*`), napojení `app.js` (`deps.trade.marketList/marketMine/marketOffer/marketBuy/
marketCancel/marketBid/marketHistory`), SQL bloky 57 a 58 na konci `supabase/schema.sql`. Testy `tests/nest-burza.test.js`,
`tests/e2e-nest-burza.test.js`, `tests/nest-burza-ui.test.js`, `tests/e2e-nest-burza-okno.test.js` a `tests/sql-nest-burza.test.js`.

- **Zpětná kompatibilita prodeje hře**: kdo už prodal, má vzpomínku `end: 'sold'` („Prodáno“) a odměnu pod klíčem `prodat|<id>`;
  obojí dál projde `parse` i sloučením, nic se nevrací ani neodebírá. Konec `sold` se nově používá i pro prodej na burze (s `kd` =
  přezdívka kupujícího, „Prodáno: Petr“).
- **Vystavení**: profil tvora › Další › **Nabídnout na burze**, nebo Burza › Moje › **Vystavit tvora** (výběr vejce ze skladu
  nebo dospělého ze Sovího lesa, po 4). Okno **Za kolik?**: peříčka krokovačem po 10 (0 až 1000), k tomu nejvýš 3 druhy věcí ze
  zásoby (větvičky, mech, vlna po 5 do 50; lékárnička, zlatý pamlsek, vitamíny, teplý kámen, babička sova po 1 do 5). Cena nesmí
  být prázdná. Návrh: běžné 40, vzácné 120, super 250, sváteční 300, legendární 400 peříček, dospělý o 60 víc. Pak **Vystavit?**
  („bude na burze pro všechny hráče, nejdéle 14 dní; mezitím je v úschově“, jméno tvora kupující neuvidí), vzácný tvor (super,
  sváteční, legendární) se zaškrtávátkem **Opravdu chci prodat**.
- **Úschova**: teprve úspěšné `nest_market_offer` zavolá `marketOut`: vzpomínka `end: 'burza'` („Na burze“), `gk` = klíč nabídky,
  `mk` = den vystavení. Takový tvor nejde darovat, vyměnit ani vystavit podruhé (i na serveru). Chyba serveru tvora nechá.
- **Okno Burza** (Víc › Burza; podrobně „Jedno okno Burza“ níže): záložka **Nabídky** (ostatní hráči, po 2 na stránce, filtr Vše /
  Běžné / Vzácné / Super / Svátek / Legenda; obrázek, druh nebo název vejce, vzácnost, „Prodává: přezdívka“, cena, **Koupit**)
  a **Moje** (moje otevřené a nedávné nabídky, **Stáhnout z burzy**, **Vystavit tvora**). Koupit otevře potvrzení s cenou („Zbude ti
  80 peříček“); na co hráč nemá, napíše „Chybí: 700 peříček, Lékárnička 2×“ a tlačítko je vypnuté.
- **Platba bezpečně**: server je jediný rozhodčí. `nest_market_buy` zamkne kupujícího (`pg_advisory_xact_lock`) i řádek nabídky
  (`for update`), spočte peněženku kupujícího z `bonus_progress.data.hnizdo` (stejný vzorec jako `Nest.balance`: base + odměny `g`
  + vývojářské `dev` − etapy staveb `bd` − zaplacené nákupy `bz`) **minus nákupy, které ještě nejsou v `bz`** (takže zastaralý snímek,
  starý klient ani smazané `bz` nedovolí zaplatit dvakrát), ověří denní limit, že nejde o vlastní nabídku ani blokovaného hráče,
  a zapíše `status = 'sold'`, `buyer_id`, `done_at`. Teprve po odpovědi serveru klient zapíše platbu `state.bz[<id nabídky>] = { d, f, i }`
  (odečte se v `balance`) a tvora pod klíčem `burzak|<id>` (do lesa nebo do skladu, bez jména, `od` = prodávající, `dr` = dnes).
  Dvojí koupě: druhý kupující dostane „Tohle už koupil někdo jiný.“, opakovaná koupě téhož kupujícího vrátí stejný řádek (bez druhé
  platby). Koupě a stažení naráz: zámek řádku, vyhraje první.
- **Prodávající dostane zaplaceno** při otevření Burzy (`reconcileMarket` z `nest_market_mine`): prodaná nabídka = odměna pod klíčem
  `burza|<id nabídky>` (peříčka a věci z ceny) a vzpomínka „Prodáno: přezdívka“; stažená nebo prošlá (14 dní) = návrat tvora pod
  klíčem `burzaz|<id>` s `tz`; otevřená = úschova i na zařízení, které o nabídce neví. U kupujícího se z `bought` doplní tvor a `bz`,
  když koupě prošla, ale odpověď ne. Klíč nabídky `<id>-b<otisk semínka, id, dne příchodu, návratu a počtu návratů z burzy>`, server
  `unique (seller_id, offer_key)`, takže opakované odeslání nic nezdvojí.
- **Pravidla**: jen přihlášení, vejce ze skladu nebo dospělý z lesa, 30 dní od příchodu (dar, výměna, nákup) nejde dál prodat,
  **3 nové nabídky denně** (`MARKET_DAY_MAX`), najednou nejvýš **5 otevřených** (`MARKET_OPEN_MAX`), nejvýš **5 nákupů denně**
  (`MARKET_BUY_DAY_MAX`), nabídka platí **14 dní** (`MARKET_EXPIRE_DAYS`), vlastní nabídku koupit nejde.
- **Data v zařízení** (verze stavu se nemění): pole tvora `mk`, konec `burza` (v `GONE_ENDS` spolu s `gift`, `trade`, `sold`),
  `state.bz` (sloučení = sjednocení podle id). Dárek, výměna i burza posílají tvora bez `tz` a `mk`; burza navíc bez jména.
- **SQL blok 57** (nenasazený, `if not exists` / `or replace`, jde spustit opakovaně): tabulka `nest_market` (`seller_id`, `buyer_id`,
  `offer_key`, `creature_id`, `kind`, `cls`, `payload`, `price`, `price_f`, `status` open | sold | cancelled, `created_at`, `done_at`;
  RLS: čte jen prodávající a kupující, zapisují jen funkce). Funkce pro `authenticated`: `nest_market_offer(p_key, p_creature, p_price,
  p_cls)`, `nest_market_buy(p_id)`, `nest_market_cancel(p_id)`, `nest_market_list(p_cls, p_page)` (bez vlastních, blokovaných
  a prošlých), `nest_market_mine()` (mine, bought za 60 dní, today, open, buys). Pomocné `nest_market_num/obj/price/wallet/busy/json`
  klient volat nemůže. Blok 57 znovu definuje `nest_trade_item` a `nest_gift_send` (tvor na burze nejde darovat ani vyměnit, dar
  sdílí zámek s výměnou). Vyzkoušeno jen na místním PostgreSQL 16 (peněženka, cena, dvakrát stejný klíč, mladý tvor, dar mladší
  30 dní, vlastní nákup, málo peříček, dvojí koupě, souběh dvou kupujících, souběh koupě a stažení, limit 3 denně, prošlá nabídka,
  blokovaný prodávající, RLS).
- **Burza v2 (6. 12. 2026, SQL blok 58)**: nahrazuje meze a pravidla výše tam, kde se liší.
  - **Cena bez horního limitu**: jen technická mez 1 000 000 peříček (`MARKET_F_MAX`) a 9999 kusů věci (`MARKET_N_MAX`), nejvýš
    3 druhy věcí. V okně **Za kolik?** krokovač peříček s volbou kroku **po 10 / po 100 / po 1000** (`MARKET_F_STEPS`) a pole, do
    kterého jde číslo napsat.
  - **Každý tvor**: vejce (sklad i hnízdo), dospělý z lesa i **mladý tvor** z hnízda, krmítka nebo od babičky (`Nest.marketable`,
    druh `mlady`). Prodávajícímu se místo uvolní hned po vystavení (úschova). Mladý tvor si nese péči a stav (`done`, `sick`,
    `cured`, růst) a u kupujícího přijde do volného hnízda (Vánoční tvor do krmítka, `Nest.arrive`); bez volného místa koupit ani
    přihodit nejde („Mladý tvor potřebuje volné hnízdo. Teď jsou všechna obsazená.“), klient (`Nest.canBuy`, `Nest.canBid`)
    i server (`nest_market_house` z uloženého Hnízda kupujícího + nepřevzaté koupě mladých + dražby mladých, ve kterých vede).
    Když místo mezitím zmizí na jiném zařízení, tvor počká u babičky.
  - **Karty**: prodej tvora = se všemi jeho kartami. Navíc jde prodat **jednu kartu tvora** (styl z `kr.s`) nebo **kartu ze Sbírky
    karet** (`state.sb`). Tvor si musí nechat aspoň jednu kartu; prodaná nasazená karta → nasadí se nejvzácnější zbylá. Karta na burze
    je v úschově (`kr.b` u tvora, `state.sbb` u sbírky; záznam `{ k, d, sd, z | p }`, sloučení podle klíče), není vidět a vrátí se po
    stažení nebo propadnutí. Tvor s kartou na burze nejde prodat, darovat ani vyměnit. Luxusní a karty od Vzácné výš se potvrzují
    zaškrtnutím. Kupující dostane kartu do Sbírky karet pod klíčem `burza|<id nabídky>` s původem **„Z burzy“** (karta i album).
  - **Dražba**: v potvrzení **Pevná cena / Dražba**, délka **1, 3 nebo 7 dní**, vyvolávací cena (peříčka aspoň 10 a volitelně
    věci). Příhozy jen v peříčkách: aspoň vyvolávací cena, pak aspoň o 5 % a nejméně o 10 nad nejvyšší (`Nest.minBid`). Příhoz drží
    peříčka (server je odečte v `nest_market_wallet`, klient v `state.bh`, snímek ze serveru), přehození je hned uvolní. Do vlastní
    dražby přihodit nejde, vedoucí znovu nepřihazuje, příhoz v posledních 5 minutách posune konec na 5 minut od příhozu (nejvýš
    o 24 hodin po původním konci). Vítěz = nejvyšší příhoz, zaplatí příhoz + věci z vyvolávací ceny; dražba bez příhozu se vrátí;
    dražbu s příhozem stáhnout nejde. Denní limit 5 koupí platí jen pro pevnou cenu.
  - **Vyhodnocení bez cronu**: `nest_market_settle()` volá každá funkce burzy (`for update skip locked`, nejvýš 200 naráz); příhoz
    kontroluje konec až pod zámkem řádku (`clock_timestamp`), takže po konci neprojde a dražbu, kterou právě drží příhoz, vyhodnotí
    až další čtení.
  - **Peníze hned po otevření Hnízda nebo Sovího lesa** (`entryMarketSync`, nejvýš jednou za minutu, toast „Burza: prodáno 1. Vše je v Hnízdě.“)
    a **bez časového limitu**: `nest_market_mine` vrací vše, co uložené Hnízdo ještě nepřevzalo (klíče `burza|`, `burzaz|`,
    `burzak|` a `bz`), plus posledních 60 dní; nic dvakrát ani po sloučení (pevné klíče).
  - **Historie**: v okně Burza záložka **Historie** (prodáno, koupeno, vyhraná a prohraná dražba, vráceno; datum, tvor či karta,
    cena; po 4) ze serveru (`nest_market_history`), bez spojení z Hnízda (`Nest.marketHistoryLocal`).
  - **SQL blok 58** (nenasazený, opakovaně spustitelný i nad blokem 57): sloupce `mode`, `ends_at`, `ends_first`, `bid_f`, `bidder_id`,
    `bids`, `card`, druhy `mlady` a `karta`, stav `expired`, tabulka `nest_market_bids` (RLS: vlastní příhozy). Funkce pro hráče:
    `nest_market_offer(p_key, p_kind, p_creature, p_card, p_price, p_cls, p_mode, p_days)` (stará čtyřparametrová se zruší),
    `nest_market_buy`, `nest_market_bid(p_id, p_amount)`, `nest_market_cancel`, `nest_market_list`, `nest_market_mine` (+ `bids`),
    `nest_market_history(p_page)`. Pomocné (`live`, `price`, `settle`, `wallet`, `house`, `busy`, `item`, `card`, `json`) klient
    volat nemůže. Constraint `nest_market_shape` v bloku 57 je `not valid`, aby šel blok 57 spustit znovu i po bloku 58. Vyzkoušeno
    na místním PostgreSQL 16 (`tests/sql-nest-burza.test.js`: celé schéma dvakrát, meze ceny, mladý tvor a volné hnízdo, karty,
    dražba, krok, blokovaná peříčka, anti-sniping, konec bez cronu, souběh dvou koupí, dvou příhozů, příhozů jednoho hráče
    a příhozu s koncem, připsání po 100 dnech, historie, RLS, zakázané pomocné funkce).
- **Jedno okno Burza (přání hráče 6. 12. 2026)**: „Udělej tu burzu jako celé okno a ať je to hezké a přehledné“, ať to vizuálně
  zapadá do Hnízda, a „nebudou tři možnosti dar, výměna a burza, vše to bude schované v jednom okně burzy“. Ve Víc je místo tří dlaždic (Dárky, Výměny, Burza) jedna řada
  **Burza** (jen se zapnutým vypínačem; `data-menu="burza"`). Mění se jen okna a navigace, logika, server a data zůstávají.
  - **Okno přes celou obrazovku** (`hn-burza-panel`, celá výška `100dvh`): nahoře „Burza“ a **peněženka** s peříčky (místo věty
    „Máš X peříček“), pod ní **malovaný pruh lesního tržiště** (`icons/hnizdo/burza-trziste.webp`) s cedulkou, co záložka ukazuje,
    a **čtyři záložky s malovanými ikonami**: **Nabídky** (košík), **Moje** (brašna), **Kamarádi** (dárek se šipkami výměny),
    **Historie** (kniha). Na záložce červený **počet, co čeká**: u Moje přehozené dražby, u Kamarádi nabídky výměn a dárky pro mě.
    Vzhled lesního tržiště z Hnízda (dřevěný pult, pergamenové lístky, nádech mechu dole), světle i tmavě (ořechový pult).
  - **Nabídky**: nabídky ostatních hráčů po 2 (server stránkuje i filtruje jen podle vzácnosti, proto dražby nemají vlastní
    záložku), filtr Vše / Běžné / Vzác. / Super / Svátek / Leg. / Karty pod záložkami. Na rohu obrázku **odznak** kladívka (dražba)
    nebo cenovky (pevná cena), cena v drážce lístku („Příhoz od“ / „Cena“) a **Přihodit** / **Vedeš** / **Koupit**. Dole jen
    „V příhozech máš X peříček“, když nějaké drží příhoz.
  - **Moje**: moje nabídky (Stáhnout z burzy) a dražby, do kterých jsem přihodil (Vedeš, nebo Někdo tě přehodil s Přihodit), dole
    denní limit a **Vystavit tvora nebo kartu**.
  - **Kamarádi**: přepínač **Výměny | Dárky** s počty. Výměny = dřívější okno Výměny (tvorové i karty, Vyměnit / Odmítnout /
    Zrušit nabídku), dole **Nabídnout tvora** a **Nabídnout kartu**; Dárky = dřívější schránka (Přijmout / Odmítnout / Vzít zpět),
    dole **Darovat kamarádovi**. Tlačítka dole otevřou výběr přímo v okně (**Co nabídneš?**, **Kterou kartu nabídneš?**, **Co
    daruješ?**, `Nest.tradeable`, `Nest.cardTradeable`, po 4) a pak dosavadní kroky (přítel, co chci, potvrzení). Po odeslání se
    okno vrátí do Kamarádi › Výměny nebo Dárky. Z profilu tvora (Další) a z Alba se dar a výměny otevírají jako dřív.
  - **Historie**: přepínač **Burza | Kamarádi**. Burza = dosavadní historie burzy (po 4); Kamarádi = dárky a výměny za posledních
    60 dní ze stažených schránek (`nest-burza-ui.js` `friendHistory`: dárek od kamaráda, darováno, dárek na cestě, nepřijatý,
    vrácený; získáno výměnou, výměna odmítnutá, zrušená, vypršela), nejnovější nahoře, po 4. U hotového obchodu (prodáno,
    koupeno, vyhraná dražba, získáno výměnou, dárek, darováno) je přes roh obrázku **pečeť**.
  - **Kroky ve stejném okně**: Koupit?, Přihodit, výběry a potvrzení daru, výměny i vystavení jsou pergamenový list v okně
    (tlačítka dole). Křížek a Escape v kroku vedou o krok zpět (`data-x-back`), v hlavním pohledu okno zavřou.
  - **Načítání**: při otevření se naráz stáhne burza (moje a nabídky, `syncMarket`) a schránky výměn, výměn karet a dárků se
    srovnáním (`reconcileTrades`, `reconcileCardTrades`, `reconcileGifts`), jako dřív při otevření jednotlivých oken. Nabídky a
    Historie › Burza se při přepnutí záložky načtou znovu, ostatní jen překreslí.
  - **Vejde se bez posouvání** na 360 × 640 i 390 × 780 světle i tmavě (na nízkém displeji menší pruh a záložky); kdyby se obsah
    nevešel, posouvá se jen vnitřek záložky. Obrázky (8, Seedream 5.5) jsou v `docs/OBRAZKY.md` oddíl 68.
- **Zapnutí (6. 12. 2026)**: `schema_version()` je 59 spolu s `REQUIRED_SCHEMA` v `app.js`, `export_my_data` má `hnizdo_darky`,
  `hnizdo_vymeny`, `hnizdo_burza`, `hnizdo_burza_prihozy` a `hnizdo_vymeny_karet`. `TRADE_ON` zůstává `false`: dary, výměny i Burza
  se zapnou **samy**, jakmile databáze po přihlášení hlásí schéma aspoň 59 (`app.js` `tradeLive`, `TRADE_SCHEMA`). Stačí tedy spustit
  celé `supabase/schema.sql` (bloky 55 až 59 jsou v něm v tomto pořadí) a aplikace je při dalším spuštění zapne bez dalšího nasazení.
- **Otevřené otázky pro majitele**: limity (3 nabídky denně, 5 otevřených, 5 koupí denně, 14 dní pevné ceny), zda nechat druh
  dospělý / mladý u tvora v hnízdě na klientovi (server ho bere od aplikace, v lese je vždy dospělý).

## 35. Kožené album, přeskládání karet a vlastní alba (6. 12. 2026)

Přání hráče (snímek z telefonu: „Album vzhledově pořád nevypadá vůbec tak hezky, jak jsem chtěl, je to jenom načrtnuté“, „ať si
hráč může v albu karty přeskládávat přetažením, jak chce“, „ať je možné vytvořit ještě další vlastní album, které si hráč pojmenuje,
jak chce“). Logika `nest.js` (oddíl „Oddíl 35“: `cleanAlbums`, `mergeAlbums`, `arrange`, `albumOrder`, `setAlbumOrder`,
`autoAlbumOrder`, `createAlbum`, `editAlbum`, `deleteAlbum`, `albumCard`), HTML `nest-album.js` (`albumTabs`, `orderedCards`,
`albumHtml`, `menuHtml`, `formHtml`, `pickHtml`), kniha a přetahování `nest-binder.js`, okno `nest-ui.js` (`openAlbum`,
`openAlbumForm`, `openAlbumDelete`), styly `src/input.css` (`.hn-book*`, `.hn-binder*`, `.hn-pocket*`, `.hn-drag*`), obrázky
`docs/OBRAZKY.md` oddíl 66, testy `tests/nest-album-poradi.test.js` a `tests/e2e-nest-album.test.js`.

- **Vzhled** (místo „náčrtu“ s čárkovaným rámečkem): okno přes celou výšku na dřevěném stole (světle světlý dub, tmavě tmavý ořech
  a nad albem teplé světlo lampy). **Kožené desky** v barvě alba (textura kůže v jasu, barvu dává `--hn-leather`), tmavší hřbet,
  prošití po obvodu, čtyři **mosazné rohy** (`album-roh.webp`). **Kroužková vazba**: mosazná mechanika se třemi kroužky
  (`album-krouzky.webp`) prochází dírkami v levém okraji listu (poloha a velikost se dopočítá podle listu). **List** z krémového
  kartonu (`album-list.webp`) se stínem kroužků, pod ním hrany dalších listů, dole vytištěné **číslo strany** (~ 3 ~). **Kapsy**:
  průhledná fólie s leskem, horní okraj kapsy s výřezem na palec, svařené okraje, karta se stínem; u vzácných stylů dál třpyt.
  Tmavě je list pod lampou (teplejší, k okrajům šero) a kůže tmavší. Listování mosaznými knoflíky, mezi nimi **Strana N z M**
  a knoflík nabídky. Album stylů karet má stejnou knihu (bez záložek a titulního listu).
- **Titulní list**: před první stranou (šipka zpět, „Titulní list“) zlatý erb (`album-erb.webp`) s názvem alba, znak Mudrlanta,
  „Hnízdo · sběratelské album“ a počet karet. Při otevření Alba sbírky se kožené desky s erbem **otevřou** (přetočí se kolem kroužků,
  jen ozdoba, nic neblokuje; při „omezit pohyb“ ne). Prázdné album ukáže zavřené desky s erbem a papírovým štítkem s textem.
- **Otočení listu**: list se ve 3D přetočí kolem kroužků (`rotateY`, osa v dírkách), ve druhé polovině je vidět rub listu (holý
  karton), na listu pod ním stín, který zmizí; zpět se list přiletí zleva. Jen transform a opacity, při „omezit pohyb“ prolnutí.
- **Záložky** (místo přepínače): kožené záložky vyčnívající nad horní okraj desek, každá v barvě svého alba (Mí tvorové lahvově
  zelená, Sbírka karet vínová, vlastní alba svou barvou), vybraná je vytažená a podtržená zlatou nití; nakonec papírová záložka
  **+ Nové album** (do 10 alb). Když se záložky nevejdou, řada se posouvá do strany (stránka ne).
- **Přeskládání přetažením** (vestavěná i vlastní alba; Album stylů zůstává podle vzácnosti): kartu stačí **podržet ~300 ms**
  (prst i myš), zvedne se (lehce natočená, stín, telefon krátce zabzučí) a jde za prstem; ostatní karty se plynule **posunou**
  (vložit a posunout, prázdná kapsa svítí). U **okraje listu** chvíli podržet a list se otočí na další nebo předchozí stranu (okraj
  zazáří). Puštěním se pořadí uloží. **Klepnutí** dál kartu zvětší a **přejetí** dál listuje (pohyb do 300 ms podržení je přejetí);
  puštění karty ji nezvětší; Escape přetahování zruší. Volba **Seřadit automaticky** v nabídce alba vrátí dnešní řazení (Mí tvorové:
  hnízdo, les, vzpomínky a řada vývoje tvora; Sbírka karet od nejvzácnějšího stylu; vlastní album podle Mých tvorů, pak Sbírky karet).
- **Nové karty po přeskládání**: nová karta tvora, který už v albu je (třeba karta fáze nebo karta po vylíhnutí), přijde hned za
  jeho poslední kartu, ať řada vývoje zůstane pohromadě; jinak na konec.
- **Vlastní alba**: záložka + Nové album otevře formulář: název (nejvýš 24 znaků, mezery se ořežou a sloučí, povolená písmena, číslice
  a běžná interpunkce jako u jmen tvorů; filtr nevhodných slov repo nemá, alba vidí jen hráč) a barva kožených desek ze šesti
  (Lahvově zelená, Vínová, Půlnoční modrá, Oříšková, Medová, Švestková). Album je jen **výběr**: karta se nekopíruje, může být ve
  více albech. **Přidání**: přetažením karty na záložku vlastního alba (záložka svítí) nebo u vyjmuté karty **Přidat do alba**
  (seznam vlastních alb se zaškrtnutím, klepnutí přidá či vyjme, i Nové album, kam se karta hned přidá). Ve vlastním albu má vyjmutá
  karta i **Vyjmout z alba**. Nabídka vlastního alba: Seřadit automaticky, velikost karet, **Přejmenovat a barva desek**, **Smazat
  album** (potvrzení „Karty zůstanou v Mých tvorech a ve Sbírce karet, zmizí jen tohle album.“). Stropy: 10 alb, 300 karet v albu.
- **Velikost karet**: výchozí rozvržení jako dosud (3 × 3, když jsou karty skoro stejně velké jako při 2 × 3); v nabídce **Velké
  karty: 4 na stranu** (2 × 2) pro čitelnost, pamatuje si jen zařízení (`localStorage` `mudrlant.nestAlbumBig`, v try/catch).
- **Stav** `state.ab` (nepovinný, verze uložení se nemění): `o.tvorove` a `o.sbirka` = `{ k: [klíče karet], t: čas úpravy }`
  (prázdné `k` = automaticky), `v.<id>` = `{ n název, c barva, k: [klíče], t úprava, z založení }`, `x.<id>` = čas smazání.
  Klíč karty `t:<id tvora>`, `t:<id>:<e|f1–f4>` (karta vejce či fáze), `b:<klíč Sbírky karet>`. **Čištění**: jen platné klíče
  a id, bez opakování, pořadí nejvýš 3000 klíčů, alba nejvýš 10 (nejstarší zůstanou), karty v albu nejvýš 300, název přes stejný
  filtr, neznámá barva = zelená, náhrobků nejvýš 60. Karty, které už nejsou (předaný tvor, ořezaná sbírka), se nezobrazí a při další
  úpravě alba zmizí. **Sloučení zařízení**: pořadí každého vestavěného alba i každé vlastní album celé z **novější úpravy**; smazání
  vyhraje nad starší úpravou (album se po sloučení nevrátí), novější úprava na jiném zařízení nad smazáním. Pořadí se synchronizuje
  s Hnízdem do účtu (`bonus-sync.js`, schéma beze změny).
- **Co zůstává**: Album stylů karet (mosazný štítek „Album stylů N“ v záhlaví), řada vývoje tvora, zvětšení a otáčení karty,
  tlačítko Karta do profilu, prázdná sbírka s větou, odkud karty přibývají, a **žádný celkový počet druhů** („z kolika“).

## 36. Prodej v Tržnici (6. 12. 2026, pro všechny, bez serveru)

Věci ze zásoby jde prodat zpátky za peříčka. Tržnice má pátou záložku **Prodat** (Zboží, Pamlsky, Vejce, Sklad, Prodat). Logika
`nest.js` (oddíl „Prodej předmětů v Tržnici“: `itemSellPrice`, `sellList`, `sellItem`), okno `nest-ui.js` (`confirmSellItem`). Testy
`tests/nest-trznice-prodej.test.js` a `tests/e2e-nest-trznice-prodej.test.js`. Burzy (oddíl 34) se netýká.

- **Ceny** (`SELL_RATE = 0.7`): 70 % ceny z Tržnice, zaokrouhleně, aspoň 1 peříčko. Koupit a hned prodat se tak nikdy nevyplatí.
  Příklady: 6 → 4, 8 → 6, 12 → 8, 20 → 14, 25 → 18, 30 → 21. Věci, které se v Tržnici koupit nedají, mají hodnotu
  `SELL_VALUE`: lékárnička 25 (prodej 18), zlatý pamlsek, vitamíny a teplý kámen 20 (prodej 14), babička sova 40 (prodej 28).
  Materiál na stavbu (větvičky, mech, vlna) `MAT_SELL` = 2 peříčka za kus.
- **Záložka Prodat**: mřížka 3 × 5 (`SELL_PAGE = 15`, víc na dalších stránkách) s obrázkem, počtem v zásobě a cenou za kus, pořadí
  jídlo a péče, léky, lepší věci, výbava, výzdoba, materiál. Pod mřížkou věta o cenách. Prázdná zásoba: „Zásoba je prázdná.“
- **Okno prodeje**: kolik mám a cena za kus, krokovač − / + a **Vše (N)** (nejvýš 99 naráz), tlačítko **Prodat za X**. Prodej za
  20 a víc peříček nebo věc, která se v Tržnici nekoupí, se potvrzuje zaškrtnutím **Opravdu chci prodat**.
- **Ozdoba, která visí** v hnízdě nebo na jiném místě (`state.dz`): v mřížce má špendlík, okno řekne „Ozdoba teď visí v hnízdě.
  Prodejem ji sundáš.“ a prodej ji sundá (`takeDown`). Bez toho by `sellItem` prodej odmítl.
- **Bez zdvojení**: prodané kusy ubírá počítadlo spotřeby zařízení `dev.u` (jako použití), peříčka jsou odměna pod jedinečným klíčem
  `trhp|<zařízení>|<čas v base36>` (při shodě času `-1`, `-2`). Sloučení zařízení vezme každou odměnu i každý úbytek jednou.
- **Souběh na dvou zařízeních**: prodá-li (nebo spotřebuje) hráč tentýž poslední kus naráz na dvou zařízeních, po sloučení by
  zásoba klesla pod nulu a dluh by spotřeboval další odměny. Sloučení to vyrovná: co by bylo pod nulou, se zapíše do vyrovnání
  zásoby `state.sf` (`settleStock`; sloučení bere u každé věci větší vyrovnání, takže se nic nevyrovná dvakrát), zásoba se tak
  nezobrazí ani nepočítá pod nulou (`stockOf`, `balance`) a další odměny jsou celé. Peříčka za oba prodeje zůstanou (jde jen o pár
  peříček). Server (`nest_market_wallet`) o vyrovnání neví, počítá tedy přísněji.
