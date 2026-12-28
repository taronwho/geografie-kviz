## 83. Hnízdo: pravidla přebarvování tvorů (černé peří, Měsíční u bílých ptáků)

Přebarvené obrázky tvorů (`icons/hnizdo/barvy/hnizdo-<druh>-<fáze>[-<výraz>|-kridla]-<barva>.webp`) dělá skript
`scripts/hnizdo-barvy.py` z hotových obrázků v `icons/hnizdo/` (popis barev a nádechů v `docs/sovicka/19-barvy-a-album.md`).
Bez generování, bez kreditů. Tento oddíl je postup, jak přebarvení nastavit a zkontrolovat, aby vypadalo čistě.

**Stav (20. 12. 2026): opraveno.** Hráč poslal dospělého papuchalka v Levandulové: fialové fleky, nepřebarvené černé temeno a tmavé
skvrny na křídle. Příčina byla ve starém pravidle pro černé peří (`neutral` + `thick` + `main` + `rim`):

- `main` bral jen největší souvislou tmavou plochu, takže temeno hlavy oddělené obrysem zůstalo černé,
- odlesky na peří byly světlejší než horní mez `lmax` (0,42) a zůstaly šedé (skvrny na křídle),
- měkké okraje vah u mezí světlosti a sytosti přebarvily jen část bodů (fleky),
- světlost se jen posouvala o krok barvy, takže černá zůstala skoro černá a světlé barvy se o okraj rozsahu ořízly,
- zúžený okraj (`rim`) nechal mezi barvou a obrysem šedý lem.

Nově má černé a tmavě šedé peří vlastní pravidlo `dark`. Přegenerované druhy: papuchalk, tukan, kos, tučňák, albatros, pštros (všechny
fáze, vrstvy a barvy), pelikán (šmouhy na černých letkách), Měsíční u labutě, kakadu a čápa (stříbřitě bílá místo šedé) a mrkací vrstvy
(`-mrk`) kivi, páva, kolibříka, husy, labutě, kakadu a ary (zdroj se změnil 20. 12. 2026, přebarvení zůstalo staré). Měsíční kivi, páva,
kolibříka, husy a ary byla ještě ze starší, bělejší definice (před úpravou Měsíční na stříbřitější s obrysy) a nová mrkací vrstva
k ní neseděla (při mrknutí problikla šedá skvrna kolem oka), proto se přegenerovala celá dospělá Měsíční těchto pěti ptáků.

**Mytičtí tvorové (21. 12. 2026, `docs/obrazky/86-myticti-tvorove.md`):** přes `hue` se u salamandry (obsidiánově černá), wyverny
(tmavě safírová) a amfisbaeny (smaragdová) přebarvily jen světlé skvrny šupin a zbytek zůstal (fleky, nepřebarvený ocas). Všechny tři
mají pravidlo `dark`: zlatooranžové skvrny a krémové bříško salamandry, krémové bříško, zlaté rohy a blána křídel wyverny
(od 22. 12. 2026 složená křídla a `big` 400 místo `cut`, oddíl 104) a perlové bříško a hnědá pera amfisbaeny zůstanou. U kokatrice se přes `hue` přebarvil i hřebínek, laloky, nohy
a kus zeleného ocasu; nové volby `keep`, `feet`, `cut` a `iris` s dosahem (níž) je drží.

**Pestří ptáci a ještěrka (23. 12. 2026).** Staré pravidlo (`owl` s vysokým `cmax` a s vypnutou ochranou žluté, `yellow: (380, 381)`)
otočilo odstín celého obrázku, takže se s peřím přebarvil i zobák, oči, nohy, bílé peří a vínový obrys. Nová pravidla mají husa, kivi,
vrabec, sýkora, vlaštovka, kachna, plameňák, ledňáček a ještěrka, všechny fáze, vrstvy a barvy jsou přegenerované:

- **Peří všech odstínů** (husa, kivi, vrabec, sýkora, vlaštovka, kachna, plameňák): společný základ `BIRD` a mnohoúhelníky `BIRD_CUT`
  pro zobák a nohy. U plameňáka mají zobák a nohy stejnou barvu jako peří a u sýkory jsou žluté bříško i nohy mláděte, proto se
  oddělují polohou, ne odstínem. Sýkoře ve fázích 3 až 5 zůstane i celá černá hlava a bílá líc, vlaštovce rezavé čelo, hrdlo a krémové bříško.
- **Jen barevné peří nebo kůže** (`hue`): ledňáček (modrá), ještěrka (zelená). Oranžové břicho ledňáčka a hnědý pruh ještěrky zůstanou.
- **Páv, ara a kolibřík** (`hue`, spolu s novými křídly z oddílu 107): přebarví se jen modré a zelené peří. U páva i zlatý prstenec ok na ocasu,
  protože v původní barvě měl ve Slunečné a Měsíční potrhané okraje. Krémovou tvář dospělého páva a krémové krovky zvednutého křídla, které mají
  podobný odstín, drží `zone` a `cool`. Béžové křídlo a nohy páva, bílá tvář, žluté břicho a zobák ary, červené hrdlo a krémové břicho
  kolibříka zůstanou.

**Čtyři sovy (23. 12. 2026).** Puštík bradatý, puštík bělavý, sýc rousný a sovice krahujová měli v Měsíční modrý obrys, modrý zobák
i nohy, Tmavá forma bělavého měla navíc šedé odlesky v očích a hnědé nohy. Mají teď společný základ `OWL` (obrys `rim`, čisté rozhraní
`edge`, celé oko `eye`, nižší strop sytosti `sat`) a mnohoúhelníky `OWL_CUT` pro zobák (všechny fáze s barvou) a nohy dospělých, nádech
mladších k nohám nedosáhne. Sýc rousný je bez `eye`: černá maska kolem očí by nechala hnědé i tečky na čele, žlutou duhovku drží její sytost.
`lset` v `over` drží světlost Měsíční jako dřív (vynechaný obrys, zobák a nohy posunuly medián peří). Přegenerované jsou všechny vrstvy
a barvy těchto sov, soubory jsou dohromady o 13 kB menší (`q`).

**Kulíšek trpasličí a výr Blakistonův (23. 12. 2026)** mají totéž pravidlo `OWL` s pohádkovými barvami (`paint`). Kulíškovi svítily
ve Slunečné a Tyrkysové přepálené tváře: jsou o něco sytější než zbytek šedého peří, srovná je `even` 0,7. Výr má tmavé obočí
a pera na uších, která navazují na obrys oka, takže ochrana celého oka na nich nechala hnědé fleky. Volba `core` pustí ochranu jen
na oko s odleskem, do kterého se vejde kruh daného průměru (15 bodů). Zobák, nohy, obrys a oči jsou v rozdílu komprese shodné se
základem ve všech barvách. Víčka šťastného výra 4 byla žlutá už ve zdroji, sýci rousnému 5 zbyly kolem zavřených očí béžové skvrny,
obojí je opravené ve zdrojové vrstvě (oddíl 101).

**Dvanáct dalších sov (23. 12. 2026).** Pálená, puštík obecný, výreček malý a americký, výr velký a virginský, kalous ušatý, kulíšek
nejmenší, sýček obecný a králičí, pustovka a sovice sněžná mají společné pravidlo `OWL_EYE` (`OWL` + `core` 15) a mnohoúhelníky
`OWL_CUT` pro zobák a nohy. Obrys, oči, zobák i nohy zůstanou ve všech barvách, fázích a vrstvách původní, i u rezavé, šedé
a tmavoprsé formy. Sovice sněžná je v Měsíční světle stříbřitá (`lset` 0,92), pálená kvůli bílému obličeji také světlejší než dřív
(0,84), ostatní drží dosavadní světlost. Tmavoprsé formě pálené se strop sytosti
zvedl (`sat` 3 v `over`), jinak by zlatá křídla zešedla. Vínový obrys pustilo samotné `rim` napůl, protože komprese rozhází jeho odstín
bod od bodu: drží ho `ink` se shlazeným odstínem, a má ho proto všech osmnáct sov s pravidlem `OWL`. Zbytky žluté a oranžové duhovky u zavřených
a šťastných očí, posunuté zobáky a mrknutí přes půl oka byly chyby zdrojů, opravené jsou v oddílu 103.

**Noh, hýl, chameleon, fénix a drobnosti (23. 12. 2026).** Pravidlo `hue` (u robota, pelikána a hipogryfa `neutral`) bralo i to, co má zůstat. Všechny fáze, vrstvy a barvy jsou přegenerované:

- **Noh:** zlatý zobák, nohy a oči mají stejný odstín jako peří, proto je drží mnohoúhelníky `BIRD_CUT` (ve fázích 3 až 5 celý bílý
  obličej), stín bílé hlavy drží `white`. Tmavé letky a ocas ležely na hraně odstínu a byly flekaté, teď se přebarví celé: `lmin` leží
  v mezeře mezi obrysem (0,25) a letkami (od 0,3) a obrys hlídá navíc `rim`. Bouřková je samostatně kreslená a skript na ni nesahá.
- **Hýl:** obrys drží vyšší `lmin`, růžové nohy dospělého `cut`. Nižší `cmin` dospělého vezme i růžový přechod do bílého bříška, kde dřív
  zůstávaly růžové šmouhy. Hnědé mládě ve fázi 3 nemá co přebarvit, takže je ve všech barvách stejné. Perníková je samostatně kreslená.
- **Chameleon:** obrys, zorničky a kresbu drží vyšší `lmin` (kůže začíná až na světlosti 0,48), kroužky kolem oka jsou kůže a přebarví se.
  Stejná mez platí i pro těla podle nálady (`build_mood`), kde byly zorničky v limetkové náladě fialové.
- **Fénix:** zobák, nohy a oči drží `BIRD_CUT` a `eye`, obrys vyšší `lmin`. Přebarví se jen červené peří, zlatooranžové letky, ocas,
  chocholka a plamen na břiše zůstanou (hranice odstínu 58, u mláděte 2 až 74, jinak měla zavřená víčka oranžovou skvrnu). Plynulý přechod
  ze žluté do oranžové na plameni a složeném křídle má v `zone` hranici 43, dřív byl flekatý. Slunečná a Zlatá jsou samy zlaté, proto se
  v nich přes `byc` přebarví všechno peří.
- **Robot:** celý vnitřek oka drží `ball`, bílé odlesky plechu nižší `lmax`. Tmavý pás, klouby a boty se přebarví celé (`lmin` 0,3), vínový
  obrys stejné světlosti drží `rim`.
- **Pelikán:** `cut` drží zobák a nohy, takže se smí přebarvit i růžová skvrna na hrudi (`cmax` 0,1), na které zůstával lososový flek. Bělmo,
  odlesky a duhovku smutných a velkých očí drží `balls` (`PELIKAN_OCI`).
- **Hipogryf:** kopyto drží `cut`, tmavá zadní noha se přebarví celá (nižší `lmin`).
- **Želvička:** krunýř s čtyřlístkem, břišní pancíř, drápky a prskavka jsou v `cut`, kůže se bere celá i se světlými lemy a stínem (širší odstín).
  `sat` 0,95 odstraní drobné fleky ve Slunečné a Zlaté, kde sytost přesahovala barvy obrazovky.
- **Nága a raptor:** kůže se bere v širším odstínu (u nágy až do modré, u raptora i rezavá stehna a běháky), takže na těle nezůstanou fleky původní
  barvy. Obrys drží vyšší `lmin`, drápy raptora jejich šedá barva. Víčka smutného raptora se přebarví (`eye: 0.02`), tmavou část jantarové
  duhovky, která má barvu kůže, drží `balls`.

**Kontrola všech druhů (23. 12. 2026).** `scripts/hnizdo-ochrana.py` změřil oči, zobák, nohy a obrys všech druhů ve všech fázích
a barvách (popis níž u vizuální kontroly). Opravená pravidla a znovu přebarvené vrstvy, od nejhoršího nálezu (podíl posunutých bodů
v nejhorší barvě před opravou):

| Tvor | Co se přebarvilo | Oprava |
|---|---|---|
| puštík brýlatý 5 | nohy (59 %) a obrys (28 %) | `cut` pro krémové nohy (platí i pro `pale`), `hem` |
| slepice 2 až 5 | oranžová duhovka v barvě peří (až 57 %) | `balls` ve všech vrstvách |
| salamandra 4, 5 | obrys (54 %), v jasných barvách z něj zbyly útržky | `hem` |
| amfisbaena 3 až 5 | duhovka obou hlav (53 %), zelený stín u obrysu | `balls`, `hem`, přegenerování podle dnešního skriptu |
| čáp 2 až 5 | bělmo a odlesky (46 %), zobák mláďat (20 %) | `holes`, `cut` |
| wyverna 5 | obrys (38 %) | `hem` |
| kokatrice 2, 5 | skvrna v duhovce (24 %) | `holes`, `balls` |
| kos 3 | okraj oka (21 %) | `skip` |
| hipogryf 2 až 5 | bělmo a okraj modré duhovky (20 %) | `balls` ve všech vrstvách, dolní linka oka je na `holes` moc slabá |
| tučňák 4 | zubatý okraj očí (18 %) | `soft` |
| kakadu, labuť, ježura, ptakopysk | bělmo a odlesky, velké oči ježury celé tyrkysové (7 až 17 %) | `holes`, u ptakopyska i `balls` |
| užovka 3 až 5 | modrý srpek v duhovce (14 %) | `eye` a `balls` |
| papuchalk 2, 4, 5, tukan 4, pštros 3 | velké oči, černý kořen zobáku, napůl přebarvená holá hlava a krk | `skip`, u pštrosa `cut` |
| světluška 2, 4, 5 | celé oči ve Slunečné zežloutly (94 %), dospívající neměla v barvách obrys (43 %) | `maroon`, `balls` ve všech vrstvách |
| vážka 2, 3, 5 | složené oči (62 %) měnily barvu s tělem | `balls`, u 3 a 5 i zavřené oči, víčko je kus oka |
| roháč 2, 3 | odlesk oka v barvě larvy (50 %) | `balls` |
| sklípkan 2 až 5 | hnědé duhovky, i malé oči (45 %), děravý obrys v Měsíční (34 %) | `balls`, `band` |
| holub 2, 4, 5 | okraj a kroužek oka (20 %) | `eyes` |

### Jak přebarvení funguje

- Barví se jen uvnitř obrysu (maska `<obrázek>-scena.webp`) a jen tělo podle pravidla druhu v `SPECIES`. Barvy jsou v OKLab: odstín,
  sytost a světlost se mění zvlášť, stínování zůstane. Nikdy prosté otočení odstínu ani CSS filtr.
- **Pravidla druhů** (`SPECIES` ve skriptu):
  - `hue` (+ `cmin`): barevné tělo v rozsahu odstínu (drak, fénix). Zobák, oči a oheň jiného odstínu zůstanou. Když má něco, co
    zůstat musí, stejný odstín jako tělo (kokatrice: karmínový hřebínek a laloky, žlutý zobák a nohy u zlatohnědého peří):
    - `keep` = [(od, do, sytost, dosah, do2)]: syté plochy v odstínu zůstanou a do vzdálenosti `dosah` bodů od nich i jejich méně
      syté a oranžovější stíny (odstín do `do2`),
    - `feet` = (podíl výšky, odstíny), i seznam pásem a po fázích: nohy a ocas dole zůstanou (stejně jako u `owl`),
    - `cut` = mnohoúhelníky po fázích (obrázek 512 × 512): zobák,
    - `iris` = (sytost, světlost, dosah): duhovka zůstane jen do `dosah` bodů od bílých odlesků otevřeného oka (u velkého oka s víc
      odlesky celá plocha mezi nimi), šíří se jen přes světlé body, takže tmavý obrys oka ji zastaví. Bez dosahu by zlaté peří
      obličeje kokatrice (barva duhovky) zůstalo kolem zavřených očí jako oranžová skvrna.
      `iris` patří jen k světlé duhovce podobné kůži. Tvor s tmavýma očima ji mít nesmí, jinak kolem očí a na víčkách zůstanou fleky původní
      barvy (nága, ruměnice, beruška, oddíl 101). Tmavé oči v barvě těla vyřízne `cut` s pomocníkem `oval(x, y, rx, ry)`.
  - `owl` (+ `lmin`, `cmax`, `yellow`, `feet`): celé hnědé nebo pestré peří kromě tmavého obrysu, sytých očí a zobáku. Pro sovy a pestré ptáky.
  - `neutral` (+ `lmin`, `lmax`, `cmax`): šedá a bílá plocha v rozsahu světlosti (robot, labuť, pelikán, kakadu, čáp, hipogryf).
  - `dark`: černé a tmavě šedé peří (tučňák, pštros, albatros, tukan, papuchalk, kos), i tmavé šupiny (salamandra, wyverna,
    amfisbaena). Popis níž.
  - `over`: vlastní cíl barvy pro druh, kde by obecný splynul s původní barvou (u bílých ptáků Měsíční `MOON_WHITE`).
  - `solid: (tenké, mezery)` u `hue`: z masky zmizí linky tenčí než první číslo a zacelí se mezery do druhého čísla, malé světlé odlesky
    uvnitř plochy (do 600 bodů) se dobarví. Pro hladkou kůži s výraznými odlesky (užovka stromová, oddíl 97). `lmax` platí i u `hue`.
    Úzký světlý lem podél obrysu se bere k ploše a kolísání sytosti zdroje se srovná, jinak byly na Rubínové hlavě tmavé a světlé fleky.
  - `warm: (od, do)` u `dark`: kresbou (`line`), která zůstane původní, jsou jen čáry s teplou složkou a v OKLab. Studený tmavý stín
    patří k peří a přebarví se. Pro šupiny s tmavě modrým stínováním a vínovým obrysem (wyverna, oddíl 104).
  - `hem` u `dark`: šířka pásu u kraje postavy v bodech, ve kterém zůstane každá vínová čára. Pro tenký obrys, který má skoro barvu
    tmavé kůže a v jasných barvách z něj zbývaly útržky (salamandra, wyverna, amfisbaena, puštík brýlatý, všude 4).
    Mimo `dark` je to trojice (šířka, světlost od, do) a drží světlou obrysovou linku tam, kde vedle ní není žádná tmavá: růžový obrys
    ocasu axolotla (5, 0,62, 0,76) by jinak od 23. 12. 2026 s novou maskou scény dostal barvu těla.
  - `band` = (šířka, světlost od, do): v pásu u kraje postavy zůstane tmavý obrys, i když je barevný jako tělo. Má ho sklípkan v Měsíční
    (4, 0,3, 0,36, jinak z linky kolem nohou zbyly tečky), kareta (obrys má stejný hnědý odstín jako tmavé šupiny) a od 24. 12. 2026 i `dark`
    u havrana a krkavce, kde se pás měří od kraje vlastní vrstvy (křídla mají jiný obrys než tělo).
  - `hot: {fáze: (x0, y0, x1, y1)}` u `dark`: v obdélníku snímku křídel se teplé plochy nepřebarví, i když jsou tmavé a málo syté (hnědá
    blána vzdáleného křídla dospělé wyverny byla v barvách flekatá).
  - `take: {fáze: [mnohoúhelníky]}` u `hue`: místa uvnitř plochy, která se přebarví celá, i když je barva jinak vynechá (široký lem
    s odleskem na závitech užovky). Opak klíče `cut`.
  - `eyes: {fáze: (x, y, poloměr, xv, yv, poloměr velkého oka)}` u `owl` a `hue` (v obrázku 512 × 512): kruh otevřeného a velkého oka ptáka
    z profilu zůstane celý původní, i duhovka a kroužek kolem oka ve stejné barvě jako peří (červenka, stehlík, poštolka, oddíl 99).
    U smutného oka zůstane jen oko samo, víčko přes něj se přebarví. Zavřené a šťastné oko kruh nemá.
  - `cap` u `owl` a `hue`: nejvyšší sytost jako násobek cílové. Tvor se sytou i matnou částí (rezavá záda a pískové břicho poštolky)
    by jinak měl sytou část po přebarvení křiklavou.
  - `cut` u `hue` smí krýt i vzdálené křídlo, které z těla čouhá jen ve vrstvě `-kridla` (žlutý pruh stehlíka).
  - Volby pestrých ptáků (23. 12. 2026), většina i po fázích:
    - `rim` = (od, do[, odstín]): vínový obrys a kresba pod světlostí `od` až `do` zůstanou, i když je peří stejně tmavé,
    - `white` = (světlost od, do, sytost od, do): bílé peří (křídlo vrabce, límec kachny, ocas husy, líc sýkory) zůstane,
    - `eye: True`: celé otevřené oko zůstane i s duhovkou v barvě peří. Najde se podle bílých odlesků v tmavé zornici (`eye_ball`),
      protože rozdíl proti zavřeným očím duhovku podobnou víčku mine. Číslo místo `True` (raptor 0,02): uzavřená plocha, která se od kůže liší
      méně, je víčko a přebarví se,
    - `holes: True` (hlavně `neutral`): chrání každou menší plochu, kterou v místě oka celou uzavírá tmavá čára nebo zornička. Pro bílé
      ptáky, kterým peří, víčko i bělmo splývají (labuť, kakadu, čáp), a pro duhovku v barvě srsti (ježura, ptakopysk, kokatrice).
      Šedé víčko smutného oka mezi řasami a záhybem se přebarví s peřím. Když bělmo dole nic tmavého neuzavírá (slepice, hipogryf), patří tam `balls`,
    - `ball: True`: zůstane celý vnitřek otevřeného oka po linku kolem něj. Najde se podle černé zorničky (robot, víčka i bělmo má šedé jako plech),
    - `edge: True`: body na rozhraní přebarvené a zachované plochy se smíchají znovu z nové barvy peří a původní barvy druhé strany
      (`clean_edges`), jinak kolem zobáku, nohou a obrysu zůstane šedá nebo fialová linka. Přechod mezi bílým peřím nebo krémovým
      bříškem a obrysem, u kterého žádné přebarvené peří není, zůstane původní (dřív tam svítila tenká barevná nitka).
      `edge: 'thin'` hledá původní barvu i v tenkých linkách kresby (kroužky očí a vrásky chameleona), na jejichž okrajích zůstával nádech.
      Hodnota může být po fázích (`{5: True}`) a od 23. 12. 2026 platí i u `dark` (hřivnáč),
    - `spread`: podíl rozdílu odstínů, který po přebarvení zůstane (výchozí 0,55, u kachny 0,08, ať zelená hlava a hnědá hruď
      nedají dvě křiklavé barvy), `sat` = strop sytosti v násobku cíle (jde přepsat pro jednu barvu v `over`), `even` = srovnání sytosti a odstínu u skoro šedého peří,
    - `tone`: posun světlosti ke středu `DARK_COLORS` (tmavě modrá vlaštovka by ve Slunečné byla olivová),
    - `balls` = {vrstva: {fáze: [(střed x, y, poloosa x, y)]}}, místo elipsy i seznam bodů mnohoúhelníku, od 23. 12. 2026 u všech druhů pravidel i `dark`: bělmo stejně světlé jako obličej,
      které od něj dělí jen slabá čára (velké oči puštíka bělavého, pelikán), `stars: False` = výrazy bez bílých hvězdiček, u krémového obličeje pak kolem čar víček nezbude světlý proužek.
      U `eyes` drží smutné oko jen tmavé a bílé body, barevnou duhovku pod víčkem proto taky chrání `balls` (straka 2, poštolka 3 až 5, červenka 4),
    - `eyefit: True` (žáby a koník, 28. 12. 2026): tmavé části oka se v barvách s pevnou světlostí drží jen v kruhu z `eyes`. Víčko je širší než oko a tmavá kůže v koutcích by jinak zůstala hnědá.
      `oko_tma`: pod jakou světlostí je bod smutného oka tmavý, tedy oko (výchozí 0,44, u `dark` 0,29). U tmavé kůže níž (rohatka 0,3), oko samo pak drží `balls`,
    - `core`: průměr kruhu, který se musí vejít do chráněného oka (jen u `eye`). Ochrana pak platí jen pro oko s odleskem a nerozteče se
      po tmavém obočí a perech na uších (výr Blakistonův 15). Vínový lem oka se hledá do 15 bodů od zornice, a když tam není, do 25
      (velké oko mladého výrečka). Hnědé čáry obočí a oranžové lemy kolem očí, které v barvách s pevnou světlostí nechával `eye_dark`,
      se u `core` nepoužijí,
    - `ink` = (světlost od, do, odstín): vínový obrys podle odstínu a sytosti shlazených přes okolní tmavé body, doplňuje `rim`,
    - `lid`: jak daleko od barvy peří smí být víčko smutného oka, aby se ještě přebarvilo (výchozí 0,085, výreček americký má tmavě
      červená víčka, 0,17), `white_lids: True` = víčka stejně bílá jako obličej (sovice sněžná),
    - `q`: posun kvality WebP (složka barev má strop, zachovaný obrys a oči soubor zvětší o pár procent),
    - `ramp`: šířka přechodu u `lmin` (výchozí 0,04, od 23. 12. 2026 i u `hue`), `lmax` platí i u `owl`. Obrys roztřepený ve Slunečné a Měsíční znamená, že `lmin`
      leží uvnitř obrysu: změř světlost obrysu a nejtmavšího peří a dej `lmin` mezi ně (vlaštovka: obrys 0,28, peří od 0,34),
    - `layer: {fáze: {vrstva: {klíč: hodnota}}}`: jiné meze jen pro jednu vrstvu. Vzdálené křídlo dospělé sýkory je tmavší než zbytek
      peří a bylo flekaté, zavřené oko dospělého vrabce leží v černé pásce, která se nebarví. Platí i pro `free` a `eye` (velké oči dospělé
      slepice: ochrana podle zavřených očí nechávala vedle oka oranžový flek, celé oko tam drží `balls`),
    - `zone: {fáze: [(mnohoúhelník, rozsahy odstínu)]}`: místo, kde má odstín jinou hranici než zbytek těla (plamen na břiše fénixe),
    - `byc: {barva: {klíč: hodnota}}`: jiné hodnoty jen pro jednu barvu (Slunečný a Zlatý fénix), barva se počítá zvlášť s upraveným pravidlem,
    - `free: True` u `hue`: ochrana očí se vypne, když je od kůže nebo peří oddělí samotný odstín (ledňáček, ještěrka). S ochranou
      zůstávaly u Měsíční zelené a modré lemy kolem víček. Nejde použít, když má duhovka odstín těla,
    - `takel` = (od, do): světlost, od které platí `take` (výchozí 0,36 až 0,44, u šedé špičky křídla ledňáčka 0,26 až 0,31).
      U druhů s `edge` platí `take` jen na těle a výrazech, ne na snímku křídel.
  - `cut` se vyplňuje po jednom mnohoúhelníku, takže se smí překrývat (dřív se překryv z výjimky vyřízl).
    Na snímku křídel platí u druhů s `edge` jen uvnitř siluety těla: křídlo vykreslené za zobákem se přebarví celé, i když mnohoúhelník
    zobák přesahuje. Když se na novém snímku křídel pohne hlava nebo nohy, musí se mnohoúhelník té fáze upravit.
  - Hodnoty `lmin`, `lmax`, `lfloor`, `cmin`, `cmax`, `ref`, `feet`, `gloss`, `soft`, `line` a volby pestrých ptáků (`PHASED`) mohou být po fázích (`{2: 0.62, 3: 0.4, 4: 0.7, 5: 0.62}` u pelikána), když je mládě kreslené
    jinak než dospělý. `lmin` 0,22 u `owl` přebarví i vínový obrys, s 0,34 až 0,4 zůstane vínový.
- **Oči** u `hue`, `owl` a `neutral` chrání rozdíl proti zavřeným očím (duhovka a zornička se liší, víčka ne). U `dark` je chrání
  barva: zorničky jsou vínové jako obrys a čáry víček a obočí tmavší než peří (kritérium `line`), takže zůstanou původní.
- **Barvy s pevnou světlostí** (`lset`, Měsíční a tmavá forma sov) by tmavé zorničky zesvětlily do šedé (vybledlé oko). V místě
  očí (kde se vrstva liší od zavřených očí) proto tmavé body do světlosti asi 0,36 zůstanou původní (`eye_dark` v `build`), v těle,
  výrazech i mrkací vrstvě stejně.
- **Mladší fáze** (2–4) mají jen nádech (`TINT_PHASE`, `TINT_RARE`, od hlavy dolů odezní), holátko (fáze 1) zůstává původní.

### Pravidlo `dark` (černé peří)

1. **Barva peří** (`dark_ref`): nejčastější a, b mezi tmavými málo sytými body těla (histogram), světlost peří je medián, stíny a odlesky
   3. a 97. percentil. Když nejčastější tmavá barva vyjde jako obrys (bílé mládě albatrosa), fáze se nepřebarví. Vlastní střed
   barvy `ref` = (a, b) po fázích nahradí nejčastější: šupiny skoro bez sytosti s barevnými odlesky na jedné straně a teplým bříškem,
   rohy a oušky na druhé (wyverna, fáze 4) se pak dají oddělit užším `cmax`.
2. **Oblast peří** (`dark_region`): souvislé plochy barvy peří (do vzdálenosti `cmax`, výchozí 0,03, v rovině a, b) a světlosti
   (`lmin` 0,14 až `lmax` 0,64, u hnědého peří mláďat odliší obrys světlost do 0,3). Plocha se vezme celá, i oddělená obrysem (temeno,
   ocas, druhé křídlo), kromě:
   - malých kousků pod `amin` (150 bodů),
   - menších ploch (pod `big`, 4 000 bodů), kolem kterých je víc než `ring` (15 %) syté barvy: černá špička zobáku, zornička v barevné duhovce
     (u amfisbaeny a wyverny `big` 400: smaragdové krovky křídel obklopují zlatohnědá pera, kosti složeného křídla oranžová blána
     a musí se přebarvit),
   - ploch o víc než `ldiff` (0,12) světlejších než peří: šedý zobák a nohy mláďat,
   - tenkých tmavých nohou dole (`feet` = (podíl výšky, jen tenké)), u tučňáka všech ploch dole,
   - výjimek po fázích `skip` (obdélník pro střed plochy, zobák odrostlého kosa) a `cut` (mnohoúhelníky, černý zobák tučňáka bez
     obrysu u hlavy, vedené středem vínové čáry zobáku, ať kořen zobáku nezůstane jako šmouha),
   - fází mimo `phases` (pruhované mládě pštrosa).
   Oblast se rozšíří o 3 body a lehce rozmaže, aby se přebarvil i měkký přechod k obrysu a do bílé (o něm rozhodne barva do světlosti 0,9).
   Pravidlo funguje i na modrošedé peří (brhlík, holub hřivnáč, oddíl 99): `lmax` 0,82 vezme světlejší křídla, `lfloor` asi 0,36 nechá
   černé letky a pruh přes oko, `cmax` 0,02 až 0,03 oddělí šedé břicho a vínovou hruď.
   Černé peří s barevným leskem (straka, oddíl 99) má navíc `gloss: [(a, b, dosah)]`, středy lesku v rovině OKLab: modrá křídla a zelený ocas
   se přebarví celé. Široký `cmax` místo toho vzal i vínový obrys. Čtvrtý údaj
   `(x0, y0, x1, y1)` omezí lesk na obdélník: levandulový lem temene hřivnáče má skoro barvu jeho šedého břicha, které se nebarví.
   `soft` 0,8 a `line` (-0,1, -0,03) vyhladí zubatý okraj u obrysu.
   Zornici v barvě peří (velké oko strakapouda) chrání `eyes` stejně jako u `owl` a `hue`.
   Tmavé peří mezi okem a zobákem, které je na černé hlavě skoro neviditelné, by v barvě zůstalo jako černý ostrůvek (dospělá straka).
   Klíč `uzdicka` ho ještě před přebarvením vyplní barvou peří kolem a kořen zobáku obtáhne čistou linkou (`head_loader`), ve všech
   vrstvách stejně. Mnohoúhelník zobáku v `cut` má vést středem jeho linky: širší nechává kolem zobáku tmavý stín (strakapoud 3 a 4).
   Zavřené a šťastné oči straky řeší `lids` jako slovník (`line` = barva čáry, `eye` = střed a poloměr oka po fázích, funkce `clean_lids`):
   kolem oka doplní čisté přebarvené peří a nechá jedinou čáru, tmavou na světlé barvě a světlou na tmavé. Trojice čísel u puštíka brýlatého
   jde dál přes `dark_lids`. Havran a krkavec `lids` nepotřebují: jejich
   víčko (`vicko` v `scripts/hnizdo-vyrazy.py`) je v odstínu peří a barví se s ním.
   U barevných tmavých šupin (`cmax` 0,05–0,08 místo 0,03) pomáhají další volby: `line` = (od, do) posun světlosti vůči peří, ve kterém
   kresba (čáry šupin, víček a obočí) plynule přechází v peří (širší než výchozí (−0,07, −0,03), jinak zůstanou tmavé tečky), `soft` =
   σ rozmazání vrstvy před posouzením barvy (stínování k obrysu nezůstane zubaté) a `lfloor` = vlastní dolní mez světlosti místo 0,3
   u barevného peří (tmavě modré stíny a vzdálené nohy wyverny).
3. **Cíl** (`DARK_COLORS`): pevný odstín, sytost a světlost středu peří pro každou barvu (Slunečná světlá 0,83, Půlnoční tmavá 0,42).
   Stínování a kresba peří se zachovají jako odchylka od středu (`recolor_dark`), zúžená jen tolik, aby se odlesky neořízly a stíny
   nezčernaly. Body světlejší než odlesky peří (přechod do bílé) se berou jako směs s bílou, takže na okraji nevznikne jasný lem.
4. **Všechny vrstvy stejně:** barva peří se určí z těla a platí pro výrazy, křídla i mrkací vrstvu. Oblast se u vrstvy hledá na vrstvě
   složené přes tělo (pro `-mrk` přes zavřené oči), proto je tvor ve všech vrstvách stejně barevný a při mrkání nic neproblikne.

### Kovový lesk černých ptáků (`sheen`, 25. 12. 2026)

Hlášení hráče nad dospělým krkavcem v Půlnoční: „Přebarvení krkavce vypadá hrozně“, „To stejné třeba u havrana“. Pravidlo `dark`
zvedne celé peří na jednu světlost, u ptáka černého od hlavy k ocasu tak vznikla plochá barevná samolepka bez stínů. Havran a krkavec
mají proto navíc `'sheen': (světlost stínu, zakřivení, posun odstínu)` (`sheen_color`): stín peří zůstane skoro černý s nádechem barvy
posunutým k modrofialové, plnou barvu mají jen odlesky na hlavě, hrdle a krovkách. Zlatá a Měsíční (`shine`) a světlé barvy (Slunečná,
Ledová) mají světlejší střed, ať se poznají od Mandarinkové a Popelavé. Oblast peří, zobák, nohy, oči a obrys jsou beze změny, víčko
se barví s peřím. Všechny vrstvy, fáze 2 až 5 a barvy obou druhů zkontrolované v kontaktních arších 2×.

### Nový druh nebo nové obrázky

1. Zvol pravidlo podle těla: černé nebo tmavě šedé peří `dark`, bílé a šedé `neutral`, hnědé a pestré `owl`, jednobarevné tělo `hue`.
   Celková šance ani `nest.js` se nemění, jen `SPECIES` ve skriptu (komentář, co se přebarví a co zůstane).
2. Náhled bez zápisu: `build(druh, colors, write=False)` z Pythonu (nebo `--preview=soubor.png`) a kontaktní archy (níž). Ladí se po
   fázích: `--phases=5`, pak 2–4.
3. Co se nesmí přebarvit nikdy: oči (zornička, duhovka, odlesk), zobák, nohy a drápy, bílé peří a obličej, obrys a samolepkový lem,
   oheň a doplňky (prskavka, korunka, drahokamy). Tmavý zobák spojený s peřím bez obrysu odděl `cut`, nohy `feet`, jednotlivé kousky `skip`.
4. Zapiš do souborů: `python3 scripts/hnizdo-barvy.py <druh> --jobs=2` (všechny fáze, vrstvy a barvy). Bez názvu druhu skript jen vypíše
   použití a skončí chybou, všechny druhy přegeneruje výhradně s volbou `--vse`. Po změně jen některých
   zdrojových vrstev stačí `--layers=mrk` (nebo `telo,kridla,zavrene` a další výrazy), jen některé barvy `--colors=`, fáze `--phases=`.
   Vždy se přegenerují **všechny vrstvy, které se změnily, ve všech barvách**: tělo, všech pět výrazů (`zavrene`, `stastne`, `smutne`,
   `velke`, `mrk`) a `-kridla`. Stará přebarvená vrstva vedle nové vypadá jako probliknutí jiné barvy (mrkání, protřepání).
5. Místa nového druhu zapiš do `scripts/hnizdo-ochrana.json` (oči vždy, zobák a nohy, když je má) a pusť `python3 scripts/hnizdo-ochrana.py <druh> --vypis`.
6. Kontrola souborů: `node --test tests/nest-barvy.test.js` (všechny očekávané soubory, nic navíc, složka pod 200 MiB).

**Velikost složky:** strop `icons/hnizdo/barvy` je od 23. 12. 2026 200 MiB (dřív 180). Opravy přidávají detaily, které komprese neumí
ušetřit: vínový obrys, zobák, nohy a oči zůstávají v původní barvě vedle nové barvy peří a zvednutá křídla jsou celá, ne vykousnutá.
S osmi běžnými ptáky a opravenými křídly všech druhů má složka asi 176 MiB. Nižší kvalita WebP by
naopak vrátila fleky a zubaté okraje. Hráče se to netýká: stahuje jen barvu a fázi svého tvora (asi 75 kB), roste jen
nasazení. Strop zbytku složky `icons/hnizdo` (60 MiB bez barev) se nemění.

### Měsíční u devíti bezobratlých (22. 12. 2026)

Beruška, vážka, světluška, sklípkan, roháč, hlemýžď, ruměnice, tesařík a goliáš dostali Měsíční dospělého (`paint`, 56 souborů, asi 0,45 MiB).
Měsíční má pevnou světlost a zesvětlí i tmavé stíny lesklých krovek, proto mají druhy s odstínem vlastní úpravu pravidla jen pro Měsíční:

- `moon` = klíče, které v Měsíční přebijí běžné pravidlo (ostatní barvy se nemění). `False` = druh Měsíční barvu nemá (slepice). Navíc umí `soft` (váha z lehce rozmazané vrstvy, jen
  z bodů uvnitř samolepky, ať se do obrysu nepřimíchá krémový okraj) a `full` (mnohoúhelníky, ve kterých se přebarví celá plocha:
  tmavý spodek krovek roháče a goliáše se od vínového obrysu barvou skoro neliší a zůstával hranatě nepřebarvený).
- `maroon` = nejmenší sytost, od které zůstanou vínové obrysy, zorničky a čáry kresby (sklípkan má i malé oči, které se ve výrazech nemění).
- `MOON_BUG` = společná stříbrná, tesařík světlejší (je sám šedomodrý) a sklípkan s menším kontrastem (hlava by se vypálila do bílé).

Přitom se opravily starší chyby ve všech barvách: **světluška** dospělá (hnědý štít byl přebarvený jen zpola, nohy vedle svítícího zadečku
a zorničky ve výrazu velkých očí), dospívající (skvrnité krovky, vybledlé oči: krovky zůstávají hnědé, barvu má hlava a hruď) a **sklípkan**
(růžový flek na zadečku, rozsah odstínu je od -20). U světlušky zůstal ve fázích 2 až 5 za krémovým okrajem tmavě zelený zubatý půlměsíc
ze záře v pozadí a pod zadečkem stopa tahu, obojí odstraňuje `no_spill` v `scripts/hnizdo-art.py` (`GLOW_SPILL`, `SPECKS`).

### Povinná vizuální kontrola (kontaktní archy)

- **Nejdřív měření:** `python3 scripts/hnizdo-ochrana.py [druh]` (jen Pillow a numpy, všechny druhy asi za půl minuty, v testech
  `tests/hnizdo-ochrana.test.js`). Porovná hotové barvy s původním obrázkem a vypíše podíl bodů očí, zobáku, nohou a obrysu, kterým se
  barva posunula o víc než 0,03 v OKLab, v nejhorší barvě. U obrysu se počítá jen zesvětlení o víc než 0,12, tmavší odstín čáry není vidět.
  Chyba je nad 12 % u očí, 8 % u zobáku a nohou a 15 % u obrysu. `--layers=vse` měří i výrazy a křídla, `--vypis` ukáže celou tabulku,
  `--preview=soubor.png` archy s vyznačenými místy. Výjimky s důvodem jsou v `KNOWN` ve skriptu. Pár procent u malých očí dělá i komprese
  WebP, která barvu peří rozpije o bod přes hranu. Test měří jen těla. Na křídlech a při mrknutí bývá z části vidět jen pár desítek bodů,
  nález s `--layers=vse` proto ověř na archu (tak se našla žlutá čárka na zobáku čápa 4 při protřepání).
- Měření nevidí fleky na peří, víčka ani velké a smutné oči, archy proto zůstávají povinné.
- Python + Pillow, archy do pracovní složky (ne do repozitáře), zvětšení 2× (detaily očí a zobáku 3×), světlé pozadí.
- Dospělý (fáze 5) ve všech barvách a mladší fáze ve všech nádězích, u každé barvy tělo, křídla, výrazy a mrkání (tělo + `zavrene` + `mrk`).
- Porovnat před a po (kopie starých souborů z `icons/hnizdo/barvy` před přepsáním).
- Hledat: fleky a skvrny, nepřebarvené ostrůvky (temeno, ocas, druhé křídlo, odlesky), zasažené oči, zobák a nohy, světlé nebo tmavé
  halo na okrajích, šmouhy u obrysu, rozdíl barvy mezi tělem, výrazy, křídly a mrkací vrstvou.
- Měsíční u bílého ptáka musí zůstat stříbřitě bílá (ne šedá), Slunečná u černého ptáka čistě žlutá (ne olivová), Půlnoční modrá (ne černá).
- Všechny vrstvy jedné barvy musí být ze stejné verze skriptu: po změně definice barvy (`COLORS`, `OWL_COLORS`, `DARK_COLORS`) se ta
  barva přegeneruje u všech druhů a všech vrstev, jinak vrstva udělaná později (třeba nová mrkací) nesedí k tělu.
- Opravuje se, dokud to nevypadá čistě. Co nejde opravit pravidlem (chyba ve zdrojové kresbě), se zapíše sem a řeší novým zdrojovým obrázkem.

### Známé chyby a náměty na později

- **Světluška 5 a roháč 5, obrys:** měření hlásí 23 a 21 %, na archu je linka celá (tenké nohy a kusadla se do pásu obrysu počítají i s výplní),
  proto jsou v `KNOWN`. Světlušce 4 zůstala v barvách linka mezi štítem a hlavou místy kostrbatá, ve zdroji ji od tmavé hlavy dělí jen pár odstínů.
- **Sklípkan 5, Měsíční:** ústa a mrknuté víčko jsou šedé, ne vínové, protože jsou uprostřed hlavy, kde `band` neplatí.
- **Raptor 4, 5:** duhovka se na okraji posune o 4 až 7 %, pod mezí, na telefonu není vidět.
- **Pelikán:** holá kůže kolem oka se barví s peřím schválně, odlesk v malém oku fáze 4 pak kvůli kompresi WebP slabě zežloutne.
- **Puštík brýlatý 5, křídla:** v Měsíční je obrys mezi ramenem a hrudí místy přerušený (`hem` drží jen čáry u kraje postavy).
- **Vlaštovka, smutný výraz:** ve fázi 2 má víčko rezavé jako čelo a ve fázi 3 na něm světlé flíčky už ve zdroji, přebarvení je jen drží.
- **Vlaštovka 4, týl:** mezi modrým a hnědým peřím je v barvách (hlavně Tyrkysová a Slunečná) tenká šedá linka. Zdroj ji nemá, dělá ji menší
  barevné rozlišení WebP na rozhraní dvou barev, ubrat ji může jen pravidlo barev (`even`).
- **Ledňáček, `-mrk`:** dospělému z profilu maska oka řezala oko napůl, od 23. 12. 2026 je v `WINK_MAIN_EYE` (`scripts/hnizdo-art.py`).
- **Tučňák, fáze 5, zavřené oči:** vrstva `hnizdo-tucnak-5-zavrene.webp` zakrývá jen horní polovinu oka. Na černé hlavě to nebylo vidět,
  na přebarvené vypadá zavřené oko jako přivřené (spodní polovina zorničky zůstane). Platí i pro `stastne` a mrkání. Oprava chce nový
  zdrojový obrázek zavřených očí (`generate_image` s tělem fáze 5 jako předlohou) a pak `--layers=zavrene,mrk,stastne`.
- **Tučňák, fáze 4, zavřené oči:** kolem zavřeného oka je na světlých barvách slabě vidět kroužek otevřeného oka (zdroj ho zamaloval
  skoro černou, ne barvou peří). Drobnost, oprava stejně jako u fáze 5.
